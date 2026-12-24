// Pure helpers for the batch cover page (/batch): pairing books with cover
// images by file name, the free allowance, and reading the checkout return.

/** Finished books a browser can download in batch mode before it has to unlock. */
export const FREE_BATCH_BOOKS = 3;
/** Books handled in one run; keeps memory use sane on phones. */
export const MAX_BATCH_BOOKS = 200;

export const BATCH_USED_KEY = "ecc_batch_books_used";
export const BATCH_LICENSE_KEY = "ecc_batch_license";
export const BATCH_PURCHASE_KEY = "ecc_batch_purchase";

/**
 * Reduces a file name to the part that identifies the book, so that
 * "The Hobbit.epub" pairs with "the-hobbit_cover.JPG".
 */
export function pairingKey(fileName: string): string {
  return fileName
    .replace(/\.[^./\\]+$/, "")
    .toLowerCase()
    .replace(/(?:[\s._-]*\(|[\s._-]+)(?:front[\s._-]*)?cover\)?$/, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * Pairs each book with the image whose name matches it. Returns, per book,
 * the index of its image or null. Each image is used at most once. If there
 * is exactly one book and one image they are paired whatever their names.
 */
export function pairByFileName(bookNames: string[], imageNames: string[]): (number | null)[] {
  if (bookNames.length === 1 && imageNames.length === 1) return [0];

  const imagesByKey = new Map<string, number[]>();
  imageNames.forEach((name, index) => {
    const key = pairingKey(name);
    if (!key) return;
    imagesByKey.set(key, [...(imagesByKey.get(key) ?? []), index]);
  });

  const used = new Set<number>();
  return bookNames.map((name) => {
    const key = pairingKey(name);
    const candidates = key ? imagesByKey.get(key) ?? [] : [];
    const match = candidates.find((index) => !used.has(index));
    if (match === undefined) return null;
    used.add(match);
    return match;
  });
}

/** How many of `wanted` books this run may change. */
export function allowedBooks(wanted: number, usedFree: number, unlocked: boolean): number {
  if (unlocked) return Math.min(wanted, MAX_BATCH_BOOKS);
  return Math.max(0, Math.min(wanted, FREE_BATCH_BOOKS - Math.max(0, usedFree)));
}

/** The finished books this visitor may download now: all of them once unlocked, else the free ones left. */
export function downloadableBooks<T extends { downloaded: boolean }>(made: T[], usedFree: number, unlocked: boolean): T[] {
  if (unlocked) return made;
  const waiting = made.filter((book) => !book.downloaded);
  return waiting.slice(0, allowedBooks(waiting.length, usedFree, false));
}

/** Books kept in the browser during checkout are brought back for one day. */
export const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function isSessionFresh(savedAt: number, now: number): boolean {
  return Number.isFinite(savedAt) && savedAt <= now && now - savedAt < SESSION_MAX_AGE_MS;
}

/** Reads a stored counter, treating anything odd as zero. */
export function parseUsedCount(raw: string | null): number {
  const value = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** A license key as typed or pasted: trimmed, at most 200 characters, no spaces inside. */
export function cleanLicenseKey(raw: string): string {
  return raw.trim().replace(/\s+/g, "").slice(0, 200);
}

export type CheckoutReturn = { licenseKey: string } | null;

/**
 * Reads the parameters the payment page adds when it sends the buyer back:
 * ?payment_id=…&status=succeeded&license_key=… . Only a succeeded payment with
 * a key counts; with several keys the first one is used.
 */
export function readCheckoutReturn(search: string): CheckoutReturn {
  const params = new URLSearchParams(search);
  if (params.get("status") !== "succeeded") return null;
  const first = (params.get("license_key") ?? "").split(",")[0];
  const licenseKey = cleanLicenseKey(first);
  return licenseKey ? { licenseKey } : null;
}

/**
 * What to tell someone back from checkout without a key. "pending": the money is on its
 * way (a bank transfer takes days) or the key only comes by email, so they must not be
 * asked to pay again. "failed": no payment was made.
 */
export function checkoutOutcome(search: string): "key" | "pending" | "failed" | null {
  if (readCheckoutReturn(search)) return "key";
  const params = new URLSearchParams(search);
  const status = params.get("status");
  if (!status || !params.has("payment_id")) return null;
  return status === "succeeded" || status === "processing" ? "pending" : "failed";
}

/** Gives every file in the zip a different name: "Book.epub", "Book (2).epub", … */
export function uniqueName(name: string, taken: Set<string>): string {
  let candidate = name;
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : "";
  for (let i = 2; taken.has(candidate.toLowerCase()); i += 1) {
    candidate = `${base} (${i})${extension}`;
  }
  taken.add(candidate.toLowerCase());
  return candidate;
}

/** Page the payment provider sends the buyer back to; it reads the key from the address. */
export const BATCH_RETURN_URL = "https://epubcoverchanger.com/batch";

/**
 * The checkout link for one batch-mode license, or "" while no checkout
 * address is configured (the buy buttons then stay disabled). `returnUrl`
 * overrides the return page for local testing (NEXT_PUBLIC_BATCH_RETURN_URL);
 * left empty, buyers come back to the live /batch page.
 */
export function checkoutHref(base: string | undefined, returnUrl?: string): string {
  const clean = (base ?? "").trim();
  if (!/^https:\/\//.test(clean)) return "";
  const url = new URL(clean);
  url.searchParams.set("quantity", "1");
  url.searchParams.set("redirect_url", returnUrl?.trim() || BATCH_RETURN_URL);
  return url.toString();
}

/**
 * What a buyer agrees to before the checkout opens. In the EU and the UK the
 * right to withdraw from a purchase of digital content only ends if the buyer
 * asked for it at once and knew this ends that right, so the box is never
 * pre-ticked. Any change to the wording needs a new version: the version is
 * stored with the order and has to lead back to the exact words the buyer saw.
 */
export const PURCHASE_CONSENT = {
  version: "v1",
  text: "Unlock my books as soon as my payment goes through. I understand that once my books are unlocked I lose any right to withdraw from the purchase, so there is no refund if I change my mind. If a file does not open or its new cover is missing, I still get my money back.",
} as const;

/** The checkout link once the box is ticked; Dodo keeps `metadata_*` values with the order. */
export function consentedCheckoutHref(href: string, agreedAt: number | null): string {
  if (!href || agreedAt === null) return "";
  const url = new URL(href);
  url.searchParams.set("metadata_consent", PURCHASE_CONSENT.version);
  url.searchParams.set("metadata_consent_at", new Date(agreedAt).toISOString());
  return url.toString();
}

/** What this browser remembers about a purchase, for the confirmation the buyer can keep. */
export type PurchaseRecord = { agreedAt: number | null; paymentId: string; unlockedAt: number | null };

export function parsePurchase(raw: string | null): PurchaseRecord {
  const time = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);
  try {
    const data = JSON.parse(raw ?? "") as Record<string, unknown> | null;
    return {
      agreedAt: time(data?.agreedAt),
      paymentId: typeof data?.paymentId === "string" ? cleanPaymentId(data.paymentId) : "",
      unlockedAt: time(data?.unlockedAt),
    };
  } catch {
    return { agreedAt: null, paymentId: "", unlockedAt: null };
  }
}

export function cleanPaymentId(raw: string | null): string {
  const id = (raw ?? "").trim();
  return /^[\w-]{1,80}$/.test(id) ? id : "";
}

/** The confirmation of the purchase and of what the buyer agreed to, as a text file to keep. */
export function purchaseConfirmation(record: PurchaseRecord, contactEmail: string): string {
  const when = (ms: number) => `${new Date(ms).toISOString().slice(0, 16).replace("T", " ")} UTC`;
  return [
    "Purchase confirmation: Batch EPUB covers, epubcoverchanger.com",
    "",
    `Payment ID: ${record.paymentId}`,
    "Price: $2.99, one-time payment (the receipt from Dodo Payments shows the amount in your currency and any tax)",
    "Seller: Dodo Payments, merchant of record. Made and supported by Epub Cover Changer.",
    ...(record.unlockedAt ? [`Books unlocked: ${when(record.unlockedAt)}`] : []),
    "",
    record.agreedAt
      ? `Before paying, on ${when(record.agreedAt)}, you ticked this box (wording ${PURCHASE_CONSENT.version}):`
      : `Before paying, you ticked this box (wording ${PURCHASE_CONSENT.version}):`,
    `"${PURCHASE_CONSENT.text}"`,
    "",
    "What you bought: changing the covers of many EPUB books at once, with no time limit. It runs in a current web browser. Books with DRM cannot be changed.",
    `If something is wrong with a file, write to ${contactEmail}.`,
    "Terms and refund policy: https://epubcoverchanger.com/terms",
    "",
  ].join("\r\n");
}

export type LicenseVerdict = "valid" | "invalid" | "unavailable";

/**
 * What an answer from Dodo's license check means. Only a clear "no" counts as
 * invalid: a rate limit (429), a timeout or a server error says nothing about the
 * key, and treating it as invalid would lock out someone who has paid.
 */
export function licenseVerdict(status: number, body: unknown): LicenseVerdict {
  if (status >= 200 && status < 300) {
    const valid = (body as { valid?: unknown } | null)?.valid;
    if (valid === true) return "valid";
    return valid === false ? "invalid" : "unavailable";
  }
  // 422 is Dodo's answer to a malformed key.
  return status === 422 ? "invalid" : "unavailable";
}

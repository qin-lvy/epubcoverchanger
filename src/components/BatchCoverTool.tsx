"use client";

import JSZip from "jszip";
import { AlertTriangle, BookOpen, CheckCircle2, Download, ImagePlus, Loader2, Lock, Plus, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { captureEvent } from "@/lib/analytics";
import {
  BATCH_LICENSE_KEY,
  BATCH_PURCHASE_KEY,
  BATCH_USED_KEY,
  checkoutHref,
  checkoutOutcome,
  cleanLicenseKey,
  cleanPaymentId,
  consentedCheckoutHref,
  downloadableBooks,
  FREE_BATCH_BOOKS,
  licenseVerdict,
  type LicenseVerdict,
  MAX_BATCH_BOOKS,
  pairByFileName,
  parsePurchase,
  parseUsedCount,
  PURCHASE_CONSENT,
  purchaseConfirmation,
  type PurchaseRecord,
  readCheckoutReturn,
  uniqueName,
} from "@/lib/batch";
import { finishedBookProblem } from "@/lib/batch-check";
import { clearSession, loadSession, saveSession } from "@/lib/batch-session";
import { setBatchUnlocked } from "@/lib/batch-unlock";
import { contactEmail } from "@/lib/localized-routes";
import { loadCoverImage } from "@/lib/cover-image-load";
import {
  centerTransform,
  COVER_EDITOR_DISPLAY_WIDTH,
  exportPositionedCover,
  FREE_SIZES,
  getBlobDimensions,
  getImageDimensions,
  type CoverBackground,
  type CoverFitMode,
} from "@/lib/cover-sizes";
import {
  checkDRM,
  extractCover,
  generateUpdatedEpub,
  isCoverTooLarge,
  isValidCoverImage,
  isValidEpub,
} from "@/lib/epub";

const MAX_EPUB_FILE_SIZE = 100 * 1024 * 1024;
// Start a new zip part past this much output, so a big library does not exhaust a phone's memory.
const ZIP_PART_BYTES = 300 * 1024 * 1024;
// Finished books kept in memory for the download; past this they are made again when downloaded.
const KEEP_BYTES = 300 * 1024 * 1024;

/** A reason that can be shown next to the book as it is. */
class BookProblem extends Error {}

type BookStatus = "checking" | "ready" | "error" | "working" | "done" | "failed";

interface BatchBook {
  id: string;
  file: File;
  status: BookStatus;
  message?: string;
  /** The cover the book came with. */
  oldCover?: Blob | null;
  coverUrl?: string;
  /** The cover read back out of the finished book. */
  newCover?: Blob | null;
  newCoverUrl?: string;
  downloaded: boolean;
  imageId: string | null;
}

interface BatchImage {
  id: string;
  file: File;
  url: string;
}

/** A finished or failed book whose cover choice changed has to be made again. */
function remake(book: BatchBook): BatchBook {
  if (book.status !== "done" && book.status !== "failed") return book;
  return { ...book, status: "ready", message: undefined, newCover: null, newCoverUrl: undefined, downloaded: false };
}

type LicenseState = "none" | "checking" | "unlocked";

const primaryButton =
  "inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-900 hover:border-gray-400 disabled:cursor-not-allowed disabled:opacity-50";

let nextId = 0;
const newId = () => `b${Date.now().toString(36)}${(nextId += 1)}`;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private mode: the unlock simply lasts for this visit.
  }
}

function updatePurchase(change: Partial<PurchaseRecord>): PurchaseRecord {
  const record = { ...parsePurchase(readStorage(BATCH_PURCHASE_KEY)), ...change };
  writeStorage(BATCH_PURCHASE_KEY, JSON.stringify(record));
  return record;
}

const DODO_API_BASE = process.env.NEXT_PUBLIC_DODO_LICENSE_API_BASE || "https://live.dodopayments.com";

async function askLicense(url: string, body: object, timeoutMs: number): Promise<LicenseVerdict> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    return licenseVerdict(response.status, await response.json().catch(() => null));
  } catch {
    return "unavailable";
  }
}

/**
 * Asks Dodo from this browser first: Dodo limits checks per IP address, and our server
 * shares its addresses with other sites. If that gets no clear answer (busy, or blocked
 * by an extension), our own server asks instead.
 */
async function checkLicense(licenseKey: string): Promise<LicenseVerdict> {
  const direct = await askLicense(`${DODO_API_BASE}/licenses/validate`, { license_key: licenseKey }, 8000);
  if (direct !== "unavailable") return direct;
  const viaServer = await askLicense("/api/batch/license", { licenseKey }, 20000);
  // Many of these would mean Dodo limits or blocks checks from browsers.
  captureEvent("batch_license_fallback", { result: viaServer });
  return viaServer;
}

async function saveBlob(blob: Blob, name: string) {
  const fileSaver = await import("file-saver");
  fileSaver.saveAs(blob, name);
}

export default function BatchCoverTool() {
  const [books, setBooks] = useState<BatchBook[]>([]);
  const [images, setImages] = useState<BatchImage[]>([]);
  const [sizeId, setSizeId] = useState(FREE_SIZES[0].id);
  const [fitMode, setFitMode] = useState<Exclude<CoverFitMode, "original">>("fit");
  const [background, setBackground] = useState<CoverBackground>("white");
  // Read from this browser's storage on first render; nothing that depends on them
  // is shown before books are added, so the prerendered HTML is the same.
  const [usedFree, setUsedFree] = useState(() =>
    typeof window === "undefined" ? 0 : parseUsedCount(readStorage(BATCH_USED_KEY)),
  );
  const [license, setLicense] = useState<LicenseState>(() =>
    typeof window !== "undefined" && readStorage(BATCH_LICENSE_KEY) ? "unlocked" : "none",
  );
  const [licenseInput, setLicenseInput] = useState("");
  const [licenseMessage, setLicenseMessage] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  // Set when this browser cannot keep the books during checkout.
  const [cannotKeep, setCannotKeep] = useState(false);
  // Paid, but not unlocked yet: the key could not be checked, or the payment is still on its way.
  // While this is set the page never offers to pay again.
  const [paid, setPaid] = useState<"no" | "unchecked" | "pending">("no");
  const [restored, setRestored] = useState(false);
  const finishedPanel = useRef<HTMLElement>(null);
  // Finished files by book id; a book missing here is made again when downloaded.
  const finished = useRef(new Map<string, File>());
  const rowPickerTarget = useRef<string | null>(null);
  const rowPicker = useRef<HTMLInputElement>(null);
  const bookInputId = useId();
  const imageInputId = useId();
  const licenseInputId = useId();
  const consentId = useId();
  const consentBox = useRef<HTMLInputElement>(null);
  const [agreedAt, setAgreedAt] = useState<number | null>(null);
  const [consentMissing, setConsentMissing] = useState(false);
  // Set once a purchase made in this browser is unlocked: the buyer can keep a copy of the confirmation.
  const [purchase, setPurchase] = useState<PurchaseRecord | null>(null);

  const checkoutBase = process.env.NEXT_PUBLIC_DODO_CHECKOUT_URL;
  const portalUrl = process.env.NEXT_PUBLIC_DODO_PORTAL_URL ?? "";

  const licenseDetails = useRef<HTMLDetailsElement>(null);
  const urls = useRef<string[]>([]);

  const unlock = useCallback(async (rawKey: string, via: "return" | "manual") => {
    const key = cleanLicenseKey(rawKey);
    if (!key) return;
    setLicense("checking");
    setLicenseMessage("");
    const result = await checkLicense(key);
    if (result === "valid") {
      writeStorage(BATCH_LICENSE_KEY, key);
      setBatchUnlocked(true);
      setLicense("unlocked");
      setPaid("no");
      const record = parsePurchase(readStorage(BATCH_PURCHASE_KEY));
      if (record.paymentId) setPurchase(record.unlockedAt ? record : updatePurchase({ unlockedAt: Date.now() }));
      setLicenseMessage("Batch mode is unlocked in this browser. Thank you!");
      captureEvent("batch_unlocked", { via });
      return;
    }
    setLicense("none");
    if (via === "return") setPaid(result === "unavailable" ? "unchecked" : "no");
    // Keep the key on screen so a buyer back from checkout can simply try again.
    setLicenseInput(key);
    if (licenseDetails.current) licenseDetails.current.open = true;
    setLicenseMessage(
      result === "invalid"
        ? "That key was not accepted. Check it against the email from Dodo Payments."
        : "We could not check the key just now. Please try again in a minute.",
    );
    captureEvent("batch_unlock_failed", { via, reason: result });
  }, []);

  // Pick up a key handed back by the checkout page.
  useEffect(() => {
    const returned = readCheckoutReturn(window.location.search);
    const outcome = checkoutOutcome(window.location.search);
    const params = new URLSearchParams(window.location.search);
    const paymentId = cleanPaymentId(params.get("payment_id"));
    if (paymentId && outcome !== "failed") updatePurchase({ paymentId, unlockedAt: null });
    if (params.has("license_key") || params.has("payment_id") || params.has("email")) {
      // Never leave the key or the buyer's email in the address bar or history.
      window.history.replaceState(null, "", window.location.pathname);
    }
    // Checked after this render, not inside it.
    void Promise.resolve().then(() => {
      if (returned) return unlock(returned.licenseKey, "return");
      if (outcome === "pending") {
        setPaid("pending");
        setLicenseMessage(
          "Your payment is still on its way, so there is no need to pay again. Dodo Payments emails you a key when it arrives; enter it above.",
        );
        if (licenseDetails.current) licenseDetails.current.open = true;
      } else if (outcome === "failed") {
        setLicenseMessage("The payment did not go through.");
      }
    });
  }, [unlock]);

  // Bring back the books kept while the visitor was on the payment page.
  useEffect(() => {
    let gone = false;
    void loadSession().then((saved) => {
      if (gone || !saved || saved.books.length === 0) return;
      const url = (blob: Blob | null) => {
        if (!blob) return undefined;
        const made = URL.createObjectURL(blob);
        urls.current.push(made);
        return made;
      };
      setSizeId(saved.sizeId);
      setFitMode(saved.fitMode);
      setBackground(saved.background);
      const savedImages = saved.images.map((image) => ({ ...image, url: url(image.file) as string }));
      const savedBooks = saved.books.map(
        ({ made, ...book }): BatchBook => ({
          ...book,
          status: made ? "done" : "ready",
          coverUrl: url(book.oldCover),
          newCoverUrl: url(book.newCover),
        }),
      );
      setImages((current) => [...savedImages, ...current]);
      setBooks((current) => [...savedBooks, ...current]);
      setRestored(true);
      setNotice(`Your ${saved.books.length} book${saved.books.length === 1 ? " is" : "s are"} back.`);
      captureEvent("batch_books_restored", { count: saved.books.length });
    });
    return () => {
      gone = true;
    };
  }, []);

  // Someone back from checkout wants the download, not the top of the page.
  useEffect(() => {
    if (restored) finishedPanel.current?.scrollIntoView({ block: "center" });
  }, [restored]);

  // Paid in another tab: this one unlocks as well, with its books still in place.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== BATCH_LICENSE_KEY || !event.newValue) return;
      setBatchUnlocked(true);
      setLicense("unlocked");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // "Already paid?" links elsewhere on the page point at #license: open the key form.
  useEffect(() => {
    const showKeyForm = () => {
      const details = licenseDetails.current;
      if (!details) return;
      details.open = true;
      // Centre it so the fixed header never covers the key box.
      details.scrollIntoView({ block: "center" });
    };
    if (window.location.hash === "#license") showKeyForm();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href="#license"]');
      if (!link) return;
      event.preventDefault();
      showKeyForm();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Free object URLs when the page goes away.
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  const track = (url: string) => {
    urls.current.push(url);
    return url;
  };

  /** Pairs every book that has no image yet with a same-named image nobody uses. */
  const autoPair = useCallback((bookList: BatchBook[], imageList: BatchImage[]): BatchBook[] => {
    const usedImages = new Set(bookList.map((b) => b.imageId).filter(Boolean));
    const freeImages = imageList.filter((image) => !usedImages.has(image.id));
    const open = bookList.filter((b) => !b.imageId && b.status !== "error");
    const pairs = pairByFileName(
      open.map((b) => b.file.name),
      freeImages.map((image) => image.file.name),
    );
    const assigned = new Map(open.map((b, i) => [b.id, pairs[i] === null ? null : freeImages[pairs[i] as number].id]));
    return bookList.map((b) => (assigned.get(b.id) ? { ...b, imageId: assigned.get(b.id) ?? null } : b));
  }, []);

  const addBooks = useCallback(
    async (fileList: FileList | File[]) => {
      const room = MAX_BATCH_BOOKS - books.length;
      const files = Array.from(fileList).filter(isValidEpub);
      if (files.length === 0) {
        setNotice("Those files are not EPUBs. Choose files that end in .epub.");
        return;
      }
      if (files.length > room) setNotice(`One run handles up to ${MAX_BATCH_BOOKS} books; the rest were left out.`);
      const added: BatchBook[] = files.slice(0, Math.max(0, room)).map((file) => ({
        id: newId(),
        file,
        status: "checking",
        downloaded: false,
        imageId: null,
      }));
      if (added.length === 0) return;
      setBooks((current) => [...current, ...added]);
      captureEvent("batch_books_added", { count: added.length });

      for (const book of added) {
        let update: Partial<BatchBook>;
        if (book.file.size > MAX_EPUB_FILE_SIZE) {
          update = { status: "error", message: "Larger than 100 MB" };
        } else {
          try {
            const result = await extractCover(book.file);
            update = checkDRM(result.zip)
              ? { status: "error", message: "DRM-protected, cannot be changed" }
              : {
                  status: "ready",
                  oldCover: result.coverBlob,
                  coverUrl: result.coverBlob ? track(URL.createObjectURL(result.coverBlob)) : undefined,
                };
          } catch {
            update = { status: "error", message: "Not a readable EPUB" };
          }
        }
        setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, ...update } : b)));
      }
      setBooks((current) => autoPair(current, images));
    },
    [autoPair, books.length, images],
  );

  const addImages = useCallback(
    (fileList: FileList | File[], forBookId: string | null = null) => {
      const files = Array.from(fileList);
      const accepted = files.filter((f) => isValidCoverImage(f) && !isCoverTooLarge(f));
      if (accepted.length < files.length) {
        setNotice("Some images were skipped: use JPG, PNG or WebP files under 10 MB.");
      }
      if (accepted.length === 0) return;
      const added = accepted.map((file) => ({ id: newId(), file, url: track(URL.createObjectURL(file)) }));
      const nextImages = [...images, ...added];
      setImages(nextImages);
      setBooks((current) => {
        const withTarget = forBookId
          ? current.map((b) => (b.id === forBookId ? remake({ ...b, imageId: added[0].id }) : b))
          : current;
        return autoPair(withTarget, nextImages);
      });
    },
    [autoPair, images],
  );

  const setBookImage = (bookId: string, imageId: string | null) =>
    setBooks((current) => current.map((b) => (b.id === bookId ? remake({ ...b, imageId }) : b)));

  const removeBook = (bookId: string) => {
    finished.current.delete(bookId);
    setBooks((current) => current.filter((b) => b.id !== bookId));
  };

  /** A new size, fit or border applies to every book, so finished ones are made again. */
  const changeSetting = (apply: () => void) => {
    apply();
    finished.current.clear();
    setBooks((current) => current.map(remake));
    setNotice("");
  };

  const fillUnpaired = (imageId: string) =>
    setBooks((current) =>
      current.map((b) => (!b.imageId && b.status !== "error" ? { ...b, imageId } : b)),
    );

  const clearAll = () => {
    finished.current.clear();
    void clearSession();
    setBooks([]);
    setImages([]);
    setNotice("");
    setCannotKeep(false);
    setProgress({ done: 0, total: 0 });
  };

  const unlocked = license === "unlocked";
  const toMake = books.filter((b) => b.imageId && b.status === "ready");
  const failedBooks = books.filter((b) => b.imageId && b.status === "failed");
  const made = books.filter((b) => b.status === "done");
  const downloadable = downloadableBooks(made, usedFree, unlocked);

  /** Makes one book with its new cover, then opens the finished file again to check it. */
  const buildBook = useCallback(
    async (book: BatchBook): Promise<{ file: File; cover: Blob }> => {
      const image = images.find((i) => i.id === book.imageId);
      if (!image) throw new BookProblem("No cover image chosen");
      const size = FREE_SIZES.find((s) => s.id === sizeId) ?? FREE_SIZES[0];
      const filesIn = (zip: JSZip) => Object.keys(zip.files).filter((name) => !zip.files[name].dir);

      const { zip, coverPath, coverBlob } = await extractCover(book.file);
      const original = { names: filesIn(zip), cover: coverBlob };
      const { file: coverImage, dimensions } = await loadCoverImage(image.file, getImageDimensions);
      let coverFile: File = coverImage;
      if (size.width > 0 && size.height > 0) {
        const display = {
          width: COVER_EDITOR_DISPLAY_WIDTH,
          height: Math.round((COVER_EDITOR_DISPLAY_WIDTH * size.height) / size.width),
        };
        coverFile = await exportPositionedCover({
          file: coverImage,
          targetWidth: size.width,
          targetHeight: size.height,
          transform: centerTransform(fitMode, dimensions, display, background),
          displayWidth: COVER_EDITOR_DISPLAY_WIDTH,
          mimeType: "image/jpeg",
        });
      }
      const result = await generateUpdatedEpub(zip, coverPath, coverFile, book.file.name);
      if (!result.success || !result.file) throw new Error(result.error ?? "Could not build the EPUB");

      const after = await extractCover(result.file);
      const problem = await finishedBookProblem(original, { names: filesIn(after.zip), cover: after.coverBlob }, coverFile);
      if (problem || !after.coverBlob) throw new BookProblem(problem ?? "The new cover could not be added");
      await getBlobDimensions(after.coverBlob);
      return { file: result.file, cover: after.coverBlob };
    },
    [background, fitMode, images, sizeId],
  );

  const failure = (error: unknown) =>
    error instanceof BookProblem
      ? error.message
      : error instanceof Error && /image/i.test(error.message)
        ? "The cover image could not be read"
        : "Could not change this book";

  /** Makes every book that has an image. Free for any number; paying is only for the download. */
  const make = async (queue: BatchBook[]) => {
    if (queue.length === 0) return;
    setRunning(true);
    setNotice("");
    setProgress({ done: 0, total: queue.length });
    let kept = [...finished.current.values()].reduce((sum, file) => sum + file.size, 0);
    let succeeded = 0;
    for (const book of queue) {
      setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, status: "working", message: undefined } : b)));
      let update: Partial<BatchBook>;
      try {
        const { file, cover } = await buildBook(book);
        if (kept + file.size <= KEEP_BYTES) {
          finished.current.set(book.id, file);
          kept += file.size;
        }
        succeeded += 1;
        update = { status: "done", newCover: cover, newCoverUrl: track(URL.createObjectURL(cover)), downloaded: false };
      } catch (error) {
        update = { status: "failed", message: failure(error) };
      }
      setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, ...update } : b)));
      setProgress((p) => ({ ...p, done: p.done + 1 }));
    }
    setRunning(false);
    const failed = queue.length - succeeded;
    captureEvent("batch_run_completed", { books: succeeded, failed, unlocked, size: sizeId, fit: fitMode });
    const total = made.length + succeeded;
    if (!unlocked && total > Math.max(0, FREE_BATCH_BOOKS - usedFree)) {
      captureEvent("batch_limit_reached", { wanted: total, allowed: Math.max(0, FREE_BATCH_BOOKS - usedFree) });
    }
    if (succeeded === 0) setNotice("No book could be changed. Check the messages next to each book.");
  };

  const download = async () => {
    if (downloadable.length === 0) return;
    setRunning(true);
    setNotice("");
    setProgress({ done: 0, total: downloadable.length });
    if (unlocked && downloadable.length > Math.max(0, FREE_BATCH_BOOKS - usedFree)) {
      // A refunded purchase disables its key; check again before a paid-size download.
      const stored = readStorage(BATCH_LICENSE_KEY);
      if (stored && (await checkLicense(stored)) === "invalid") {
        writeStorage(BATCH_LICENSE_KEY, null);
        writeStorage(BATCH_PURCHASE_KEY, null);
        setPurchase(null);
        setBatchUnlocked(false);
        setLicense("none");
        setLicenseMessage("The key in this browser no longer works, for example because the purchase was refunded.");
        setRunning(false);
        return;
      }
    }

    let zip = new JSZip();
    let zipBytes = 0;
    let part = 1;
    let inPart: string[] = [];
    let saved = 0;
    let failed = 0;
    const taken = new Set<string>();

    const flush = async (last: boolean) => {
      if (inPart.length === 0) return;
      const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
      await saveBlob(blob, last && part === 1 ? "epub-new-covers.zip" : `epub-new-covers-part-${part}.zip`);
      const ids = new Set(inPart);
      saved += ids.size;
      if (!unlocked) {
        writeStorage(BATCH_USED_KEY, String(usedFree + saved));
        setUsedFree(usedFree + saved);
      }
      setBooks((current) => current.map((b) => (ids.has(b.id) ? { ...b, downloaded: true } : b)));
      zip = new JSZip();
      zipBytes = 0;
      inPart = [];
      part += 1;
    };

    try {
      for (const book of downloadable) {
        try {
          const file = finished.current.get(book.id) ?? (await buildBook(book)).file;
          zip.file(uniqueName(book.file.name, taken), file);
          zipBytes += file.size;
          inPart.push(book.id);
        } catch (error) {
          failed += 1;
          setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, status: "failed", message: failure(error) } : b)));
        }
        setProgress((p) => ({ ...p, done: p.done + 1 }));
        if (zipBytes > ZIP_PART_BYTES) await flush(false);
      }
      await flush(true);
      captureEvent("batch_downloaded", { books: saved, failed, unlocked });
      setNotice(
        `${saved} book${saved === 1 ? "" : "s"} downloaded in ${part > 2 ? `${part - 1} zips` : "one zip"}${failed ? `; ${failed} could not be changed` : ""}.`,
      );
    } catch {
      setNotice("The zip could not be made, most likely because this device ran out of memory. Remove some books and try again.");
    }
    setRunning(false);
  };

  // Every link to the checkout goes through here: the books are kept in this browser first,
  // so they are still there when the buyer comes back.
  const leaveForCheckout = useRef<(href: string) => void>(() => {});
  useEffect(() => {
    leaveForCheckout.current = async (href) => {
      const keep = books.filter((b) => b.status === "ready" || b.status === "done" || b.status === "failed");
      if (saving || running) return;
      if (keep.length > 0) {
        setSaving(true);
        try {
          await saveSession({
            savedAt: Date.now(),
            sizeId,
            fitMode,
            background,
            books: keep.map((b) => ({
              id: b.id,
              file: b.file,
              imageId: b.imageId,
              made: b.status === "done",
              downloaded: b.downloaded,
              oldCover: b.oldCover ?? null,
              newCover: b.newCover ?? null,
            })),
            images: images.map(({ id, file }) => ({ id, file })),
          });
        } catch {
          void clearSession();
          setSaving(false);
          setCannotKeep(true);
          captureEvent("batch_keep_failed", { count: keep.length });
          return;
        }
        setSaving(false);
      }
      captureEvent("batch_checkout_clicked", { count: keep.length });
      window.location.assign(href);
    };
  });
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-batch-checkout]");
      // A click that opens a new tab leaves this page, and its books, alone.
      if (!link || link.target === "_blank" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      leaveForCheckout.current(link.href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const checkoutUrl = checkoutHref(checkoutBase, process.env.NEXT_PUBLIC_BATCH_RETURN_URL);
  // Empty until the box is ticked, so there is no link to the checkout that skips it.
  const agreedCheckoutUrl = consentedCheckoutHref(checkoutUrl, agreedAt);
  const needsPayment = !unlocked && made.some((b) => !b.downloaded && !downloadable.includes(b));
  const canBuy = needsPayment && license !== "checking" && paid === "no";
  const payLabel = `Pay $2.99 once, download ${made.length === 1 ? "this book" : `all ${made.length} books`}`;
  const unpairedCount = books.filter((b) => !b.imageId && b.status !== "error").length;

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm md:p-8">
      <div className="grid gap-4 md:grid-cols-2">
        <label
          htmlFor={bookInputId}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 px-4 py-8 text-center hover:border-primary"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const files = Array.from(e.dataTransfer.files);
            const epubs = files.filter(isValidEpub);
            const pics = files.filter((f) => f.type.startsWith("image/"));
            if (epubs.length) void addBooks(epubs);
            if (pics.length) addImages(pics);
          }}
        >
          <BookOpen className="h-8 w-8 text-primary" aria-hidden />
          <span className="font-semibold text-gray-950">1. Add your EPUB books</span>
          <span className="text-sm text-gray-600">Choose several at once, or drop them here</span>
          <input
            id={bookInputId}
            type="file"
            accept=".epub,application/epub+zip"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) void addBooks(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <label
          htmlFor={imageInputId}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 px-4 py-8 text-center hover:border-primary"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addImages(e.dataTransfer.files);
          }}
        >
          <ImagePlus className="h-8 w-8 text-primary" aria-hidden />
          <span className="font-semibold text-gray-950">2. Add the cover images</span>
          <span className="text-sm text-gray-600">JPG, PNG or WebP. Same name as the book? They pair up by themselves.</span>
          <input
            id={imageInputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addImages(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <input
        ref={rowPicker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          if (e.target.files) addImages(e.target.files, rowPickerTarget.current);
          e.target.value = "";
        }}
      />

      {books.length > 0 && (
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-950">
              {books.length} book{books.length === 1 ? "" : "s"}
              {unpairedCount > 0 && <span className="font-normal text-gray-600"> · {unpairedCount} still need a cover</span>}
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              {unpairedCount > 0 && images.length > 0 && (
                <label className="text-sm text-gray-700">
                  Give all of them{" "}
                  <select
                    className="rounded-lg border border-gray-300 px-2 py-1"
                    value=""
                    onChange={(e) => e.target.value && fillUnpaired(e.target.value)}
                  >
                    <option value="">one image…</option>
                    {images.map((image) => (
                      <option key={image.id} value={image.id}>
                        {image.file.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button type="button" onClick={clearAll} disabled={running} className="text-sm text-gray-600 underline">
                Start over
              </button>
            </div>
          </div>

          <ul className="mt-4 divide-y divide-gray-100 rounded-2xl border border-gray-200">
            {books.map((book) => {
              const image = images.find((i) => i.id === book.imageId);
              return (
                <li key={book.id} className="flex items-start gap-2 p-3 sm:items-center sm:gap-3">
                  <div className="h-12 w-8 shrink-0 overflow-hidden rounded bg-gray-100 sm:h-16 sm:w-11">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {book.coverUrl && <img src={book.coverUrl} alt="Current cover" className="h-full w-full object-cover" />}
                  </div>
                  <span className="hidden self-center text-gray-400 sm:inline" aria-hidden>→</span>
                  <div className="h-12 w-8 shrink-0 sm:h-16 sm:w-11 overflow-hidden rounded bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {image && <img src={book.newCoverUrl ?? image.url} alt="New cover" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-950">{book.file.name}</p>
                    {book.status === "error" ? (
                      <p className="flex items-center gap-1 text-xs text-red-600">
                        <AlertTriangle className="h-3 w-3" aria-hidden /> {book.message}
                      </p>
                    ) : book.status === "checking" ? (
                      <p className="text-xs text-gray-500">Reading the book…</p>
                    ) : book.status === "working" ? (
                      <p className="flex items-center gap-1 text-xs text-primary">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Changing the cover…
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        {book.status === "failed" && (
                          <p className="flex w-full items-center gap-1 text-xs text-red-600">
                            <AlertTriangle className="h-3 w-3" aria-hidden /> {book.message}
                          </p>
                        )}
                        {book.status === "done" && (
                          <p className="flex w-full items-center gap-1 text-xs text-green-700">
                            <CheckCircle2 className="h-3 w-3" aria-hidden />
                            {book.downloaded ? "Downloaded" : "New cover is in the book"}
                          </p>
                        )}
                        <select
                          aria-label={`Cover image for ${book.file.name}`}
                          className="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-1 text-xs sm:w-auto sm:max-w-[14rem]"
                          value={book.imageId ?? ""}
                          disabled={running}
                          onChange={(e) => setBookImage(book.id, e.target.value || null)}
                        >
                          <option value="">No cover image yet</option>
                          {images.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.file.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={running}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary disabled:opacity-50"
                          onClick={() => {
                            rowPickerTarget.current = book.id;
                            rowPicker.current?.click();
                          }}
                        >
                          <Plus className="h-3 w-3" aria-hidden /> Choose image
                        </button>
                      </div>
                    )}
                  </div>
                  {!running && (
                    <button
                      type="button"
                      onClick={() => removeBook(book.id)}
                      className="shrink-0 rounded p-1 text-gray-400 hover:text-gray-700"
                      aria-label={`Remove ${book.file.name}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm text-gray-700">
              Screen size for every book
              <select
                className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-2"
                value={sizeId}
                disabled={running}
                onChange={(e) => changeSetting(() => setSizeId(e.target.value))}
              >
                {FREE_SIZES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                    {s.width > 0 ? ` (${s.width} × ${s.height})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-gray-700">
              If the image is a different shape
              <select
                className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-2"
                value={fitMode}
                onChange={(e) => changeSetting(() => setFitMode(e.target.value as "fit" | "fill"))}
                disabled={running || sizeId === "original"}
              >
                <option value="fit">Fit: whole image, with a border</option>
                <option value="fill">Fill: crop the edges</option>
              </select>
            </label>
            <label className="text-sm text-gray-700">
              Border colour
              <select
                className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-2"
                value={background}
                onChange={(e) => changeSetting(() => setBackground(e.target.value as CoverBackground))}
                disabled={running || fitMode !== "fit" || sizeId === "original"}
              >
                <option value="white">White</option>
                <option value="black">Black</option>
                <option value="light-gray">Light grey</option>
              </select>
            </label>
          </div>

          {(toMake.length > 0 || made.length === 0 || running) && (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => void make(toMake)}
                disabled={running || toMake.length === 0}
                className={primaryButton}
              >
                {running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <BookOpen className="h-4 w-4" aria-hidden />}
                {running
                  ? `Working on ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
                  : `Make ${toMake.length} new cover${toMake.length === 1 ? "" : "s"}`}
              </button>
              <span className="text-sm text-gray-600">
                {unlocked ? "Batch mode unlocked." : "Free. You see every finished cover before you decide to pay."}
                {unpairedCount > 0 && " Books without an image are left out."}
              </span>
            </div>
          )}

          {made.length > 0 && !running && (
            <section ref={finishedPanel} aria-label="Finished books" className="mt-6 rounded-2xl border border-primary bg-blue-50 p-5">
              <p className="flex items-center gap-2 font-semibold text-gray-950">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" aria-hidden />
                {made.length} of {books.length} book{books.length === 1 ? "" : "s"} ready
              </p>
              <p className="mt-2 text-sm leading-6 text-gray-700">
                We opened each finished file again and checked that the new cover is in it. The list above shows those
                covers.
                {made.length < books.length && " Books that are not ready are not part of the download."}
              </p>
              {canBuy && checkoutUrl && (
                <div className="mt-4">
                  <label htmlFor={consentId} className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-gray-900">
                    <input
                      id={consentId}
                      ref={consentBox}
                      type="checkbox"
                      checked={agreedAt !== null}
                      onChange={(e) => {
                        const at = e.target.checked ? Date.now() : null;
                        setAgreedAt(at);
                        // Kept in this browser for the confirmation shown after the payment.
                        writeStorage(
                          BATCH_PURCHASE_KEY,
                          at === null ? null : JSON.stringify({ agreedAt: at, paymentId: "", unlockedAt: null }),
                        );
                        setConsentMissing(false);
                      }}
                      aria-invalid={consentMissing}
                      aria-describedby={consentMissing ? `${consentId}-missing` : undefined}
                      className="mt-1 h-4 w-4 shrink-0 accent-primary"
                    />
                    <span>{PURCHASE_CONSENT.text}</span>
                  </label>
                  {consentMissing && (
                    <p id={`${consentId}-missing`} className="mt-2 text-sm font-medium text-red-700" role="alert">
                      Tick the box above to go to the payment page.
                    </p>
                  )}
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {needsPayment && license === "checking" && (
                  <span className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking your payment…
                  </span>
                )}
                {needsPayment && license !== "checking" && paid === "unchecked" && (
                  <button type="button" onClick={() => void unlock(licenseInput, "return")} className={primaryButton}>
                    You have paid. Check the key again
                  </button>
                )}
                {needsPayment && license !== "checking" && paid === "pending" && (
                  <span className="text-sm text-gray-700">
                    Your payment is still on its way. Enter the key below when the email arrives.
                  </span>
                )}
                {canBuy &&
                  (agreedCheckoutUrl ? (
                    <a href={agreedCheckoutUrl} data-batch-checkout className={primaryButton} aria-disabled={saving}>
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
                      {saving ? "Keeping your books…" : payLabel}
                    </a>
                  ) : checkoutUrl ? (
                    <button
                      type="button"
                      className={primaryButton}
                      onClick={() => {
                        setConsentMissing(true);
                        consentBox.current?.focus();
                      }}
                    >
                      <Lock className="h-4 w-4" aria-hidden />
                      {payLabel}
                    </button>
                  ) : (
                    <span className="text-sm text-gray-700">Checkout is not available yet.</span>
                  ))}
                {downloadable.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void download()}
                    disabled={saving}
                    className={canBuy ? secondaryButton : primaryButton}
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    {unlocked
                      ? `Download ${made.length} book${made.length === 1 ? "" : "s"}`
                      : `Download ${downloadable.length} book${downloadable.length === 1 ? "" : "s"} free`}
                  </button>
                )}
              </div>
              {canBuy && (
                <>
                  {cannotKeep && agreedCheckoutUrl && (
                    <p className="mt-4 text-sm leading-6 text-gray-900" role="alert">
                      This browser cannot keep your books while you pay (a private window, or not enough free space).{" "}
                      <a href={agreedCheckoutUrl} target="_blank" rel="noopener" className="text-primary underline">
                        Pay in a new tab
                      </a>{" "}
                      and leave this one open. It unlocks by itself; if not, enter the key from the email below.
                    </p>
                  )}
                  <p className="mt-4 text-sm leading-6 text-gray-700">
                    One payment covers every batch, now and later; it is not a price per book. Without it, each browser
                    can download {FREE_BATCH_BOOKS} books. Your books wait in this browser while you pay. Changing one book at a time stays free in the{" "}
                    <Link href="/" className="text-primary underline">
                      cover changer
                    </Link>
                    .
                  </p>
                  <p className="mt-2 text-xs leading-5 text-gray-600">
                    Read the{" "}
                    <Link href="/terms" className="underline" target="_blank" rel="noopener">
                      refund policy
                    </Link>
                    . Paid through Dodo Payments; your card statement shows a name starting with DODOPAY. The key is emailed to you and
                    works in any browser.
                  </p>
                </>
              )}
            </section>
          )}

          {failedBooks.length > 0 && !running && (
            <button type="button" onClick={() => void make(failedBooks)} className="mt-4 text-sm text-gray-700 underline">
              Try the {failedBooks.length === 1 ? "book" : `${failedBooks.length} books`} that failed again
            </button>
          )}
        </div>
      )}

      {notice && <p className="mt-4 text-sm text-gray-700" role="status">{notice}</p>}

      <details id="license" ref={licenseDetails} className="mt-6 scroll-mt-24 text-sm text-gray-700">
        <summary className="cursor-pointer font-medium">Already paid? Enter your key</summary>
        <form
          className="mt-3 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void unlock(licenseInput, "manual");
          }}
        >
          <label htmlFor={licenseInputId} className="sr-only">
            License key
          </label>
          <input
            id={licenseInputId}
            value={licenseInput}
            onChange={(e) => setLicenseInput(e.target.value)}
            placeholder="License key from your email"
            autoComplete="off"
            className="min-w-[16rem] flex-1 rounded-lg border border-gray-300 px-3 py-2"
          />
          <button
            type="submit"
            disabled={license === "checking" || !licenseInput.trim()}
            className="rounded-lg border border-primary px-4 py-2 font-medium text-primary disabled:opacity-50"
          >
            {license === "checking" ? "Checking…" : "Unlock"}
          </button>
        </form>
        {portalUrl && (
          <p className="mt-2">
            Lost the key?{" "}
            <a href={portalUrl} className="text-primary underline" target="_blank" rel="noopener noreferrer">
              Find it with your purchase email
            </a>
            .
          </p>
        )}
      </details>
      {licenseMessage && <p className="mt-3 text-sm text-gray-800" role="status">{licenseMessage}</p>}
      {purchase && (
        <section aria-label="Purchase confirmation" className="mt-4 rounded-xl border border-gray-300 p-4 text-sm leading-6 text-gray-800">
          <p className="font-semibold text-gray-950">Your purchase is confirmed</p>
          <p className="mt-1">
            Payment ID <span className="break-all">{purchase.paymentId}</span>. Before paying, you asked for your books to
            be unlocked at once and confirmed that you then lose any right to withdraw from the purchase. If a file does
            not open or its new cover is missing, you still get your money back.
          </p>
          <button
            type="button"
            onClick={() =>
              void saveBlob(
                new Blob([purchaseConfirmation(purchase, contactEmail)], { type: "text/plain;charset=utf-8" }),
                "epub-cover-changer-purchase.txt",
              )
            }
            className="mt-2 font-medium text-primary underline"
          >
            Save this confirmation
          </button>
        </section>
      )}
    </div>
  );
}

import assert from "node:assert/strict";
import test from "node:test";

import { checkoutOutcome, downloadableBooks, isSessionFresh, SESSION_MAX_AGE_MS } from "../src/lib/batch.ts";
import { finishedBookProblem } from "../src/lib/batch-check.ts";

const book = (id, downloaded = false) => ({ id, downloaded });
const ids = (list) => list.map((b) => b.id);

test("without paying, only the free books left can be downloaded, each once", () => {
  const made = ["a", "b", "c", "d", "e"].map((id) => book(id));
  assert.deepEqual(ids(downloadableBooks(made, 0, false)), ["a", "b", "c"]);
  assert.deepEqual(ids(downloadableBooks(made, 2, false)), ["a"]);
  assert.deepEqual(downloadableBooks(made, 3, false), []);
  assert.deepEqual(ids(downloadableBooks([book("a", true), book("b")], 1, false)), ["b"]);
});

test("a buyer can download everything, including books taken for free before", () => {
  const made = [book("a", true), book("b", true), book("c")];
  assert.deepEqual(ids(downloadableBooks(made, 3, true)), ["a", "b", "c"]);
});

test("books kept for checkout come back for a day, then expire", () => {
  const now = 1_800_000_000_000;
  assert.equal(isSessionFresh(now - 1000, now), true);
  assert.equal(isSessionFresh(now - SESSION_MAX_AGE_MS, now), false);
  assert.equal(isSessionFresh(now + 5000, now), false);
  assert.equal(isSessionFresh(Number.NaN, now), false);
});

test("nobody back from checkout is asked to pay twice", () => {
  assert.equal(checkoutOutcome("?payment_id=p&status=succeeded&license_key=K"), "key");
  assert.equal(checkoutOutcome("?payment_id=p&status=succeeded"), "pending");
  assert.equal(checkoutOutcome("?payment_id=p&status=processing"), "pending");
  assert.equal(checkoutOutcome("?payment_id=p&status=failed"), "failed");
  assert.equal(checkoutOutcome(""), null);
  assert.equal(checkoutOutcome("?utm_source=x"), null);
});

const blob = (text) => new Blob([text]);
const original = { names: ["mimetype", "a.xhtml", "cover.jpg"], cover: blob("old") };

test("a finished book with the new cover and every file passes", async () => {
  assert.equal(await finishedBookProblem(original, { names: original.names, cover: blob("new") }, blob("new")), null);
  // Converted on the way in (for example to PNG): different bytes from the image chosen.
  assert.equal(await finishedBookProblem(original, { names: original.names, cover: blob("new-png") }, blob("new")), null);
  // The book had no cover and gained one.
  const bare = { names: ["mimetype", "a.xhtml"], cover: null };
  assert.equal(await finishedBookProblem(bare, { names: original.names, cover: blob("new") }, blob("new")), null);
});

test("choosing the image the book already had is not an error", async () => {
  assert.equal(await finishedBookProblem(original, original, blob("old")), null);
});

test("a finished book without the new cover, or with a file missing, is reported", async () => {
  const chosen = blob("new");
  assert.match(await finishedBookProblem(original, { names: original.names, cover: null }, chosen), /could not be added/);
  assert.match(await finishedBookProblem(original, original, chosen), /old cover/);
  assert.match(
    await finishedBookProblem(original, { names: ["mimetype", "cover.jpg"], cover: chosen }, chosen),
    /incomplete/,
  );
});

test("there is no checkout link until the buyer agrees, and the order records it", async () => {
  const { checkoutHref, consentedCheckoutHref, PURCHASE_CONSENT } = await import("../src/lib/batch.ts");
  const base = checkoutHref("https://checkout.dodopayments.com/buy/pdt_123");
  assert.equal(consentedCheckoutHref(base, null), "");
  assert.equal(consentedCheckoutHref("", Date.now()), "");
  const href = new URL(consentedCheckoutHref(base, Date.UTC(2026, 11, 27, 9, 30)));
  assert.equal(href.searchParams.get("metadata_consent"), PURCHASE_CONSENT.version);
  assert.equal(href.searchParams.get("metadata_consent_at"), "2026-12-27T09:30:00.000Z");
  assert.equal(href.searchParams.get("redirect_url"), "https://epubcoverchanger.com/batch");
});

test("the agreed wording cannot change without a new version", async () => {
  const { PURCHASE_CONSENT } = await import("../src/lib/batch.ts");
  const { createHash } = await import("node:crypto");
  const known = { v1: "a95e4421bd5917be" };
  assert.equal(createHash("sha256").update(PURCHASE_CONSENT.text).digest("hex").slice(0, 16), known[PURCHASE_CONSENT.version]);
});

test("the confirmation to keep names the payment, the time and the exact wording agreed to", async () => {
  const { parsePurchase, purchaseConfirmation, PURCHASE_CONSENT } = await import("../src/lib/batch.ts");
  const record = parsePurchase(
    JSON.stringify({ agreedAt: Date.UTC(2026, 11, 27, 9, 30), paymentId: "pay_0NulTdD", unlockedAt: Date.UTC(2026, 11, 27, 9, 33) }),
  );
  const text = purchaseConfirmation(record, "hello@example.com");
  for (const part of ["pay_0NulTdD", "2026-12-27 09:30 UTC", "2026-12-27 09:33 UTC", PURCHASE_CONSENT.text, "Dodo Payments", "hello@example.com"]) {
    assert.ok(text.includes(part), part);
  }
  const empty = { agreedAt: null, paymentId: "", unlockedAt: null };
  assert.deepEqual(parsePurchase(null), empty);
  assert.deepEqual(parsePurchase("not json"), empty);
  assert.deepEqual(parsePurchase('{"paymentId":"<script>","agreedAt":"x"}'), empty);
});

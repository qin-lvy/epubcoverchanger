import assert from "node:assert/strict";
import test from "node:test";

import {
  allowedBooks,
  cleanLicenseKey,
  FREE_BATCH_BOOKS,
  MAX_BATCH_BOOKS,
  pairByFileName,
  pairingKey,
  parseUsedCount,
  readCheckoutReturn,
  uniqueName,
} from "../src/lib/batch.ts";

test("pairing key ignores extension, case, punctuation and a trailing 'cover'", () => {
  assert.equal(pairingKey("The Hobbit.epub"), "thehobbit");
  assert.equal(pairingKey("the-hobbit_cover.JPG"), "thehobbit");
  assert.equal(pairingKey("The Hobbit - Cover.png"), "thehobbit");
  assert.equal(pairingKey("The Hobbit (cover).webp"), "thehobbit");
  assert.equal(pairingKey("the_hobbit front cover.jpg"), "thehobbit");
  assert.equal(pairingKey("Café Society.epub"), "cafésociety");
  assert.equal(pairingKey("Discovery.epub"), "discovery");
});

test("pairs books with same-named images and leaves the rest unpaired", () => {
  const books = ["Dune.epub", "Emma.epub", "Ulysses.epub"];
  const images = ["emma.jpg", "dune-cover.png", "random.jpg"];
  assert.deepEqual(pairByFileName(books, images), [1, 0, null]);
});

test("one book and one image are paired whatever their names", () => {
  assert.deepEqual(pairByFileName(["book.epub"], ["IMG_2041.jpg"]), [0]);
});

test("an image is used once, and generic names do not pair", () => {
  assert.deepEqual(pairByFileName(["Dune.epub", "Dune.epub"], ["dune.jpg"]), [0, null]);
  assert.deepEqual(pairByFileName(["Dune.epub", "Emma.epub"], ["1.jpg", "2.jpg"]), [null, null]);
});

test("free allowance counts down and an unlock lifts it", () => {
  assert.equal(allowedBooks(10, 0, false), FREE_BATCH_BOOKS);
  assert.equal(allowedBooks(2, 0, false), 2);
  assert.equal(allowedBooks(10, 2, false), 1);
  assert.equal(allowedBooks(10, 3, false), 0);
  assert.equal(allowedBooks(10, 9, false), 0);
  assert.equal(allowedBooks(10, 3, true), 10);
  assert.equal(allowedBooks(500, 0, true), MAX_BATCH_BOOKS);
});

test("stored counter is read defensively", () => {
  assert.equal(parseUsedCount(null), 0);
  assert.equal(parseUsedCount("abc"), 0);
  assert.equal(parseUsedCount("-4"), 0);
  assert.equal(parseUsedCount("2"), 2);
});

test("checkout return needs a succeeded payment and a key", () => {
  assert.deepEqual(readCheckoutReturn("?payment_id=pay_1&status=succeeded&license_key=LK-001&email=a%40b.c"), { licenseKey: "LK-001" });
  assert.deepEqual(readCheckoutReturn("?status=succeeded&license_key=LK-1%2CLK-2"), { licenseKey: "LK-1" });
  assert.equal(readCheckoutReturn("?status=failed&license_key=LK-001"), null);
  assert.equal(readCheckoutReturn("?status=succeeded"), null);
  assert.equal(readCheckoutReturn(""), null);
});

test("license keys are trimmed and capped", () => {
  assert.equal(cleanLicenseKey("  AB-CD \n"), "AB-CD");
  assert.equal(cleanLicenseKey("x".repeat(300)).length, 200);
});

test("zip entry names never collide", () => {
  const taken = new Set();
  assert.equal(uniqueName("Book.epub", taken), "Book.epub");
  assert.equal(uniqueName("book.epub", taken), "book (2).epub");
  assert.equal(uniqueName("Book.epub", taken), "Book (3).epub");
});

test("checkout link carries quantity and the return page", async () => {
  const { checkoutHref } = await import("../src/lib/batch.ts");
  assert.equal(checkoutHref(undefined), "");
  assert.equal(checkoutHref("  "), "");
  assert.equal(checkoutHref("http://insecure.example/buy"), "");
  const href = new URL(checkoutHref("https://checkout.dodopayments.com/buy/pdt_123"));
  assert.equal(href.pathname, "/buy/pdt_123");
  assert.equal(href.searchParams.get("quantity"), "1");
  assert.equal(href.searchParams.get("redirect_url"), "https://epubcoverchanger.com/batch");
  const kept = new URL(checkoutHref("https://checkout.dodopayments.com/buy/pdt_123?showDiscounts=false"));
  assert.equal(kept.searchParams.get("showDiscounts"), "false");
  const local = new URL(checkoutHref("https://checkout.dodopayments.com/buy/pdt_123", "http://localhost:3123/batch"));
  assert.equal(local.searchParams.get("redirect_url"), "http://localhost:3123/batch");
  const blank = new URL(checkoutHref("https://checkout.dodopayments.com/buy/pdt_123", "  "));
  assert.equal(blank.searchParams.get("redirect_url"), "https://epubcoverchanger.com/batch");
});

test("a busy or broken license service never makes a paid key invalid", async () => {
  const { licenseVerdict } = await import("../src/lib/batch.ts");
  assert.equal(licenseVerdict(200, { valid: true }), "valid");
  assert.equal(licenseVerdict(200, { valid: false }), "invalid");
  assert.equal(licenseVerdict(422, null), "invalid");
  for (const status of [400, 401, 403, 404, 405, 408, 429, 500, 502, 503]) {
    assert.equal(licenseVerdict(status, { code: "TOO_MANY_REQUESTS" }), "unavailable", String(status));
  }
  assert.equal(licenseVerdict(200, null), "unavailable");
  assert.equal(licenseVerdict(200, {}), "unavailable");
});

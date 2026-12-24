"use client";

import JSZip from "jszip";
import { AlertTriangle, BookOpen, CheckCircle2, Download, ImagePlus, Loader2, Lock, Plus, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { captureEvent } from "@/lib/analytics";
import {
  allowedBooks,
  BATCH_LICENSE_KEY,
  BATCH_USED_KEY,
  checkoutHref,
  cleanLicenseKey,
  FREE_BATCH_BOOKS,
  MAX_BATCH_BOOKS,
  pairByFileName,
  parseUsedCount,
  readCheckoutReturn,
  uniqueName,
  licenseVerdict,
  type LicenseVerdict,
} from "@/lib/batch";
import { setBatchUnlocked } from "@/lib/batch-unlock";
import { loadCoverImage } from "@/lib/cover-image-load";
import {
  centerTransform,
  COVER_EDITOR_DISPLAY_WIDTH,
  exportPositionedCover,
  FREE_SIZES,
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

type BookStatus = "checking" | "ready" | "error" | "working" | "done" | "failed";

interface BatchBook {
  id: string;
  file: File;
  status: BookStatus;
  message?: string;
  coverUrl?: string;
  imageId: string | null;
}

interface BatchImage {
  id: string;
  file: File;
  url: string;
}

type LicenseState = "none" | "checking" | "unlocked";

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
  const [showUnlock, setShowUnlock] = useState(false);
  const rowPickerTarget = useRef<string | null>(null);
  const rowPicker = useRef<HTMLInputElement>(null);
  const bookInputId = useId();
  const imageInputId = useId();
  const licenseInputId = useId();

  const checkoutBase = process.env.NEXT_PUBLIC_DODO_CHECKOUT_URL;
  const portalUrl = process.env.NEXT_PUBLIC_DODO_PORTAL_URL ?? "";

  const licenseDetails = useRef<HTMLDetailsElement>(null);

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
      setShowUnlock(false);
      setLicenseMessage("Batch mode is unlocked in this browser. Thank you!");
      captureEvent("batch_unlocked", { via });
      return;
    }
    setLicense("none");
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
    const params = new URLSearchParams(window.location.search);
    if (params.has("license_key") || params.has("payment_id") || params.has("email")) {
      // Never leave the key or the buyer's email in the address bar or history.
      window.history.replaceState(null, "", window.location.pathname);
    }
    // Checked after this render, not inside it.
    if (returned) void Promise.resolve().then(() => unlock(returned.licenseKey, "return"));
  }, [unlock]);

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
  const urls = useRef<string[]>([]);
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
          ? current.map((b) => (b.id === forBookId ? { ...b, imageId: added[0].id } : b))
          : current;
        return autoPair(withTarget, nextImages);
      });
    },
    [autoPair, images],
  );

  const setBookImage = (bookId: string, imageId: string | null) =>
    setBooks((current) => current.map((b) => (b.id === bookId ? { ...b, imageId } : b)));

  const removeBook = (bookId: string) => setBooks((current) => current.filter((b) => b.id !== bookId));

  const fillUnpaired = (imageId: string) =>
    setBooks((current) =>
      current.map((b) => (!b.imageId && b.status !== "error" ? { ...b, imageId } : b)),
    );

  const clearAll = () => {
    setBooks([]);
    setImages([]);
    setNotice("");
    setProgress({ done: 0, total: 0 });
  };

  const readyBooks = books.filter((b) => b.imageId && (b.status === "ready" || b.status === "failed"));
  const unlocked = license === "unlocked";
  const canRunNow = allowedBooks(readyBooks.length, usedFree, unlocked);

  const run = useCallback(async () => {
    const queue = books.filter((b) => b.imageId && (b.status === "ready" || b.status === "failed"));
    if (queue.length === 0) return;

    let isUnlocked = license === "unlocked";
    if (isUnlocked && queue.length > FREE_BATCH_BOOKS - usedFree) {
      // A refunded purchase disables its key; check again before a paid-size run.
      const stored = readStorage(BATCH_LICENSE_KEY);
      if (stored && (await checkLicense(stored)) === "invalid") {
        writeStorage(BATCH_LICENSE_KEY, null);
        setBatchUnlocked(false);
        setLicense("none");
        isUnlocked = false;
      }
    }

    const allowed = allowedBooks(queue.length, usedFree, isUnlocked);
    if (allowed < queue.length) {
      captureEvent("batch_limit_reached", { wanted: queue.length, allowed });
      setShowUnlock(true);
      if (allowed === 0) return;
    }
    const work = queue.slice(0, allowed);
    const size = FREE_SIZES.find((s) => s.id === sizeId) ?? FREE_SIZES[0];

    setRunning(true);
    setNotice("");
    setProgress({ done: 0, total: work.length });

    let zip = new JSZip();
    let zipBytes = 0;
    let part = 1;
    let succeeded = 0;
    let failed = 0;
    let used = usedFree;
    const taken = new Set<string>();

    const flush = async (last: boolean) => {
      if (zipBytes === 0) return;
      const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
      const name = last && part === 1 ? "epub-new-covers.zip" : `epub-new-covers-part-${part}.zip`;
      await saveBlob(blob, name);
      zip = new JSZip();
      zipBytes = 0;
      part += 1;
    };

    for (const book of work) {
      setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, status: "working", message: undefined } : b)));
      const image = images.find((i) => i.id === book.imageId);
      try {
        if (!image) throw new Error("No cover image chosen");
        const { zip: epubZip, coverPath } = await extractCover(book.file);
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
        const result = await generateUpdatedEpub(epubZip, coverPath, coverFile, book.file.name);
        if (!result.success || !result.file) throw new Error(result.error ?? "Could not build the EPUB");

        zip.file(uniqueName(book.file.name, taken), result.file);
        zipBytes += result.file.size;
        succeeded += 1;
        if (!isUnlocked) {
          used += 1;
          writeStorage(BATCH_USED_KEY, String(used));
          setUsedFree(used);
        }
        setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, status: "done" } : b)));
        if (zipBytes > ZIP_PART_BYTES) await flush(false);
      } catch (error) {
        failed += 1;
        const message = error instanceof Error && /image/i.test(error.message) ? "The cover image could not be read" : "Could not change this book";
        setBooks((current) => current.map((b) => (b.id === book.id ? { ...b, status: "failed", message } : b)));
      }
      setProgress((p) => ({ ...p, done: p.done + 1 }));
    }

    await flush(true);
    setRunning(false);
    captureEvent("batch_run_completed", { books: succeeded, failed, unlocked: isUnlocked, size: size.id, fit: fitMode });
    setNotice(
      succeeded === 0
        ? "No book could be changed. Check the messages next to each book."
        : `${succeeded} book${succeeded === 1 ? "" : "s"} changed and downloaded${failed ? `; ${failed} could not be changed` : ""}.`,
    );
  }, [background, books, fitMode, images, license, sizeId, usedFree]);

  const checkoutUrl = checkoutHref(checkoutBase, process.env.NEXT_PUBLIC_BATCH_RETURN_URL);
  const freeLeft = Math.max(0, FREE_BATCH_BOOKS - usedFree);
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
                    {image && <img src={image.url} alt="New cover" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-950">{book.file.name}</p>
                    {book.status === "error" || book.status === "failed" ? (
                      <p className="flex items-center gap-1 text-xs text-red-600">
                        <AlertTriangle className="h-3 w-3" aria-hidden /> {book.message}
                      </p>
                    ) : book.status === "checking" ? (
                      <p className="text-xs text-gray-500">Reading the book…</p>
                    ) : book.status === "working" ? (
                      <p className="flex items-center gap-1 text-xs text-primary">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Changing the cover…
                      </p>
                    ) : book.status === "done" ? (
                      <p className="flex items-center gap-1 text-xs text-green-700">
                        <CheckCircle2 className="h-3 w-3" aria-hidden /> New cover added
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <select
                          aria-label={`Cover image for ${book.file.name}`}
                          className="w-full min-w-0 rounded-lg border border-gray-300 px-2 py-1 text-xs sm:w-auto sm:max-w-[14rem]"
                          value={book.imageId ?? ""}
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
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary"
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
                onChange={(e) => setSizeId(e.target.value)}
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
                onChange={(e) => setFitMode(e.target.value as "fit" | "fill")}
                disabled={sizeId === "original"}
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
                onChange={(e) => setBackground(e.target.value as CoverBackground)}
                disabled={fitMode !== "fit" || sizeId === "original"}
              >
                <option value="white">White</option>
                <option value="black">Black</option>
                <option value="light-gray">Light grey</option>
              </select>
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void run()}
              disabled={running || readyBooks.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
              {running
                ? `Changing ${progress.done + 1} of ${progress.total}…`
                : `Change ${readyBooks.length} cover${readyBooks.length === 1 ? "" : "s"} and download one zip`}
            </button>
            <span className="text-sm text-gray-600">
              {unlocked
                ? "Batch mode unlocked."
                : canRunNow < readyBooks.length
                  ? `${freeLeft} free book${freeLeft === 1 ? "" : "s"} left in this browser; unlock to do them all.`
                  : `${freeLeft} of ${FREE_BATCH_BOOKS} free books left in this browser.`}
              {unpairedCount > 0 && " Books without an image are left out of the zip."}
            </span>
          </div>
        </div>
      )}

      {notice && <p className="mt-4 text-sm text-gray-700" role="status">{notice}</p>}

      {(showUnlock || license === "checking") && !unlocked && (
        <div className="mt-6 rounded-2xl border border-primary bg-blue-50 p-5">
          <p className="flex items-center gap-2 font-semibold text-gray-950">
            <Lock className="h-4 w-4 text-primary" aria-hidden /> Unlock batch mode for $2.99, once
          </p>
          <p className="mt-2 text-sm text-gray-700">
            The first {FREE_BATCH_BOOKS} books in batch mode are free. One payment unlocks it in this browser for good:
            no subscription, no account. Changing one book at a time on the home page stays free.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {checkoutUrl ? (
              <a
                href={checkoutUrl}
                onClick={() => captureEvent("batch_checkout_clicked", {})}
                className="inline-flex items-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Pay $2.99 and unlock
              </a>
            ) : (
              <span className="text-sm text-gray-600">Checkout is not available yet.</span>
            )}
          </div>
          <p className="mt-3 text-xs leading-5 text-gray-600">
            7-day refund if it does not work for your books. Paid through Dodo Payments; your card statement shows a
            name starting with DODOPAY. The key is emailed to you and works in any browser.
          </p>
        </div>
      )}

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
    </div>
  );
}

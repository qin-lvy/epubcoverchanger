import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { CoverLoadError, loadCoverImage } from "../src/lib/cover-image-load.ts";
import { extractCover } from "../src/lib/epub.ts";
import {
  FILES_PICKER_ACCEPT,
  FileReadError,
  filesPickerAccept,
  getBrowser,
  readPickedFile,
} from "../src/lib/file-read.ts";
import { TOOL_FAILURE_REASONS, sanitizeToolProperties } from "../src/lib/tool-analytics.ts";

const noWait = async () => {};
const notReadable = () => new DOMException("The requested file could not be read", "NotReadableError");

/** A picked file whose first `failures` reads are rejected, as Chrome on Android does. */
const flakyFile = (failures, bytes = new Uint8Array([0xff, 0xd8, 0xff, 1])) => {
  let reads = 0;
  return {
    name: "1000207002.jpg", type: "image/jpeg", lastModified: 5, size: bytes.length,
    get reads() { return reads; },
    arrayBuffer: async () => {
      reads += 1;
      if (reads <= failures) throw notReadable();
      return bytes.slice().buffer;
    },
  };
};

test("a readable file is read once, without waiting", async () => {
  const file = flakyFile(0);
  let waits = 0;
  const { buffer, delayed } = await readPickedFile(file, async () => { waits += 1; });
  assert.equal(buffer.byteLength, 4);
  assert.equal(delayed, false);
  assert.equal(file.reads, 1);
  assert.equal(waits, 0);
});

test("an unreadable file is tried once more after a pause, then given up", async () => {
  const recovered = flakyFile(1);
  assert.equal((await readPickedFile(recovered, noWait)).delayed, true);
  assert.equal(recovered.reads, 2);

  // Without a wait (the batch page) nothing is read twice, so long lists do not slow down.
  const once = flakyFile(1);
  await assert.rejects(readPickedFile(once), (e) => e.reason === "NotReadableError");
  assert.equal(once.reads, 1);

  const broken = flakyFile(99);
  await assert.rejects(readPickedFile(broken, noWait), (e) => e instanceof FileReadError && e.reason === "NotReadableError");
  assert.equal(broken.reads, 2);
});

test("an empty file counts as unreadable", async () => {
  await assert.rejects(
    readPickedFile(new File([], "a.epub"), noWait),
    (e) => e instanceof FileReadError && e.reason === "empty",
  );
});

test("only a plain error name is reported, never a message", async () => {
  const odd = { arrayBuffer: async () => { const e = new Error("content://media/picker/0/my photo.jpg"); e.name = "content://media/1"; throw e; } };
  await assert.rejects(readPickedFile(odd, noWait), (e) => e.reason === "other");
});

test("cover loading reports why the file could not be read, and marks a delayed rescue", async () => {
  await assert.rejects(
    loadCoverImage(flakyFile(99), async () => { throw new Error("decode failed"); }, noWait),
    (e) => e instanceof CoverLoadError && e.fileReadable === false && e.readError === "NotReadableError",
  );
  const file = flakyFile(1);
  const result = await loadCoverImage(file, async (f) => {
    if (f === file) throw new Error("not ready");
    return { width: 1, height: 2 };
  }, noWait);
  assert.equal(result.retried, true);
  assert.equal(result.delayed, true);
});

test("an unreadable EPUB is told apart from a damaged one", async () => {
  await assert.rejects(extractCover(flakyFile(99), noWait), (e) => e instanceof FileReadError);
  await assert.rejects(
    extractCover(new File(["not a zip"], "a.epub")),
    (e) => !(e instanceof FileReadError),
  );
  assert.ok(TOOL_FAILURE_REASONS.includes("file_unreadable"));
});

test("recognises the browsers that matter, with the major version only", () => {
  const android = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
  assert.deepEqual(getBrowser(`${android} Chrome/157.0.0.0 Mobile Safari/537.36`), { name: "chrome", version: 157 });
  assert.deepEqual(getBrowser(`${android} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`), { name: "samsung", version: 29 });
  assert.deepEqual(getBrowser(`${android} Chrome/157.0.0.0 Mobile Safari/537.36 EdgA/157.0.0.0`), { name: "edge", version: 157 });
  assert.deepEqual(getBrowser(`${android} Chrome/157.0.0.0 Mobile Safari/537.36 OPR/90.0.0.0`), { name: "opera", version: 90 });
  assert.deepEqual(getBrowser("Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/X; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/157.0.0.0 Mobile Safari/537.36"), { name: "webview", version: 157 });
  assert.deepEqual(getBrowser("Mozilla/5.0 (Android 14; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0"), { name: "firefox", version: 140 });
  assert.deepEqual(getBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"), { name: "safari", version: 18 });
  assert.deepEqual(getBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/157.0.0.0 Mobile/15E148 Safari/604.1"), { name: "chrome", version: 157 });
  assert.deepEqual(getBrowser("curl/8"), { name: "other", version: 0 });
});

test("the files picker avoids the photo picker on Android and changes nothing elsewhere", () => {
  // Any image/ type would bring the photo picker or a camera permission prompt back.
  assert.equal(FILES_PICKER_ACCEPT, "application/octet-stream");
  assert.equal(filesPickerAccept("Mozilla/5.0 (Linux; Android 10; K) Chrome/157.0.0.0 Mobile", 5), FILES_PICKER_ACCEPT);
  // Android asking for the desktop site.
  assert.equal(filesPickerAccept("Mozilla/5.0 (X11; Linux x86_64) Chrome/157.0.0.0", 5), FILES_PICKER_ACCEPT);
  assert.equal(filesPickerAccept("Mozilla/5.0 (X11; Linux x86_64) Chrome/157.0.0.0", 0), undefined);
  assert.equal(filesPickerAccept("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5), undefined);
  assert.equal(filesPickerAccept("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5), undefined);
  assert.equal(filesPickerAccept("Mozilla/5.0 (Android 14; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0", 5), undefined);
  assert.equal(filesPickerAccept("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 10), undefined);
});

test("the everyday pickers keep their accept values", async () => {
  const cover = await readFile(new URL("../src/components/CoverUploader.tsx", import.meta.url), "utf8");
  const epub = await readFile(new URL("../src/components/EpubUploader.tsx", import.meta.url), "utf8");
  assert.match(cover, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(epub, /accept="\.epub"/);
});

test("analytics keep the read diagnostics and drop anything about the file", () => {
  const kept = { workflow_id: "w", read_error: "NotReadableError", read_delayed: true, picker: "files", browser: "chrome", browser_version: 157 };
  assert.deepEqual(sanitizeToolProperties({ ...kept, file_name: "a.jpg", uri: "content://media/picker/1" }), kept);
});

// Keeps the books of a batch in this browser (IndexedDB) while the buyer is on the
// payment page, so nothing has to be added twice. Nothing here leaves the device.
import type { CoverBackground, CoverFitMode } from "@/lib/cover-sizes";
import { isSessionFresh } from "@/lib/batch";

const DB_NAME = "ecc_batch";
const STORE = "session";
const KEY = "current";

export interface SavedBook {
  id: string;
  file: File;
  imageId: string | null;
  made: boolean;
  downloaded: boolean;
  oldCover: Blob | null;
  newCover: Blob | null;
}

export interface BatchSession {
  savedAt: number;
  sizeId: string;
  fitMode: Exclude<CoverFitMode, "original">;
  background: CoverBackground;
  books: SavedBook[];
  images: { id: string; file: File }[];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("blocked"));
  });
}

async function inStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("aborted"));
    });
  } finally {
    db.close();
  }
}

/** Saves the batch and reads it back; throws if any file did not make it. */
export async function saveSession(session: BatchSession): Promise<void> {
  await inStore("readwrite", (store) => store.put(session, KEY));
  const saved = await inStore<BatchSession | undefined>("readonly", (store) => store.get(KEY));
  if (!saved || saved.books.length !== session.books.length) throw new Error("not saved");
  for (const [i, book] of saved.books.entries()) {
    if (book.file.size !== session.books[i].file.size) throw new Error("not saved");
    await book.file.slice(0, 4).arrayBuffer();
  }
}

/** The batch saved in the last day, or null. An older one is deleted. */
export async function loadSession(): Promise<BatchSession | null> {
  try {
    const saved = await inStore<BatchSession | undefined>("readonly", (store) => store.get(KEY));
    if (!saved) return null;
    if (isSessionFresh(saved.savedAt, Date.now())) return saved;
    await clearSession();
  } catch {
    // No storage in this browser: there is nothing to bring back.
  }
  return null;
}

export async function clearSession(): Promise<void> {
  try {
    await inStore("readwrite", (store) => store.delete(KEY));
  } catch {
    // Nothing was saved.
  }
}

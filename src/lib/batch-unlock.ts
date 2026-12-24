import { BATCH_LICENSE_KEY } from "./batch";

// Whether batch mode is unlocked in this browser, shared by the tool and the price
// card. The stored key decides, unless this visit has already changed it (storage can
// be unavailable in private windows).
let thisVisit: boolean | null = null;
const listeners = new Set<() => void>();

export function setBatchUnlocked(unlocked: boolean) {
  thisVisit = unlocked;
  listeners.forEach((listener) => listener());
}

export function isBatchUnlocked(): boolean {
  if (thisVisit !== null) return thisVisit;
  try {
    return Boolean(window.localStorage.getItem(BATCH_LICENSE_KEY));
  } catch {
    return false;
  }
}

export function onBatchUnlockChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

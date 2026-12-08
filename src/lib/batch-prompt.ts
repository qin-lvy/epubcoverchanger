/**
 * Batch-mode interest test (fake door) on the main cover tool.
 * After a browser's Nth successful EPUB generation we show a small, dismissible
 * card asking whether the visitor would use a batch mode. Nothing is sold;
 * interested visitors can leave an email on the existing Pro waitlist.
 */

export const BATCH_PROMPT_EVENTS = {
  shown: "batch_prompt_shown",
  interest: "batch_interest_clicked",
  joined: "batch_waitlist_joined",
  dismissed: "batch_prompt_dismissed",
} as const;

export const BATCH_PROMPT_MIN_GENERATIONS = 5;
/** After this many dismissals (each in a separate visit) the card never returns. */
export const BATCH_PROMPT_MAX_DISMISSALS = 2;

export const BATCH_STORAGE_KEYS = {
  count: "ecc_generated_count",
  dismissCount: "ecc_batch_prompt_dismissals",
  dismissedThisVisit: "ecc_batch_prompt_dismissed_visit",
  joined: "ecc_batch_joined",
  internal: "ecc_batch_internal",
} as const;

type StorageLike = Pick<Storage, "getItem" | "setItem">;

function safeGet(storage: StorageLike, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: StorageLike, key: string, value: string) {
  try {
    storage.setItem(key, value);
  } catch {
    // Private mode or full storage: the prompt just won't persist state.
  }
}

/** Adds one successful generation and returns the new total for this browser. */
export function recordGeneration(storage: StorageLike): number {
  const next = readInt(storage, BATCH_STORAGE_KEYS.count) + 1;
  safeSet(storage, BATCH_STORAGE_KEYS.count, String(next));
  return next;
}

function readInt(storage: StorageLike, key: string): number {
  const value = Number.parseInt(safeGet(storage, key) ?? "0", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * `local` persists across visits (localStorage); `visit` lasts for this tab
 * session (sessionStorage). Dismissing hides the card for the rest of the visit;
 * after BATCH_PROMPT_MAX_DISMISSALS dismissals, or once an email is left, it never returns.
 */
export function shouldShowBatchPrompt(local: StorageLike, visit: StorageLike, generationCount: number): boolean {
  if (generationCount < BATCH_PROMPT_MIN_GENERATIONS) return false;
  if (safeGet(local, BATCH_STORAGE_KEYS.joined) === "1") return false;
  if (safeGet(local, BATCH_STORAGE_KEYS.internal) === "1") return false;
  if (readInt(local, BATCH_STORAGE_KEYS.dismissCount) >= BATCH_PROMPT_MAX_DISMISSALS) return false;
  if (safeGet(visit, BATCH_STORAGE_KEYS.dismissedThisVisit) === "1") return false;
  return true;
}

export function markBatchPromptDismissed(local: StorageLike, visit: StorageLike) {
  safeSet(local, BATCH_STORAGE_KEYS.dismissCount, String(readInt(local, BATCH_STORAGE_KEYS.dismissCount) + 1));
  safeSet(visit, BATCH_STORAGE_KEYS.dismissedThisVisit, "1");
}

export function markBatchJoined(storage: StorageLike) {
  safeSet(storage, BATCH_STORAGE_KEYS.joined, "1");
}

/**
 * Internal / test browsers: open any page once with ?batch=off and this
 * browser never sees the card (so it never enters the test's numbers).
 */
export function applyInternalOptOut(search: string, local: StorageLike) {
  try {
    if (new URLSearchParams(search).get("batch") === "off") {
      safeSet(local, BATCH_STORAGE_KEYS.internal, "1");
    }
  } catch {
    // Ignore malformed query strings.
  }
}

import assert from "node:assert/strict";
import test from "node:test";

import {
  applyInternalOptOut,
  BATCH_PROMPT_EVENTS,
  BATCH_STORAGE_KEYS,
  markBatchJoined,
  markBatchPromptDismissed,
  recordGeneration,
  shouldShowBatchPrompt,
} from "../src/lib/batch-prompt.ts";

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
}

test("counts generations per browser", () => {
  const s = memoryStorage();
  assert.equal(recordGeneration(s), 1);
  assert.equal(recordGeneration(s), 2);
  assert.equal(s.getItem(BATCH_STORAGE_KEYS.count), "2");
});

test("recovers from a corrupt counter", () => {
  const s = memoryStorage();
  s.setItem(BATCH_STORAGE_KEYS.count, "abc");
  assert.equal(recordGeneration(s), 1);
});

test("shows the prompt only from the fifth generation", () => {
  const local = memoryStorage();
  const visit = memoryStorage();
  assert.equal(shouldShowBatchPrompt(local, visit, 3), false);
  assert.equal(shouldShowBatchPrompt(local, visit, 4), false);
  assert.equal(shouldShowBatchPrompt(local, visit, 5), true);
  assert.equal(shouldShowBatchPrompt(local, visit, 40), true);
});

test("a dismissal hides the card for the rest of the visit only", () => {
  const local = memoryStorage();
  markBatchPromptDismissed(local, memoryStorage());
  assert.equal(shouldShowBatchPrompt(local, memoryStorage(), 6), true, "next visit shows it once more");
  const visit = memoryStorage();
  markBatchPromptDismissed(local, visit);
  assert.equal(shouldShowBatchPrompt(local, memoryStorage(), 7), false, "two dismissals: never again");
});

test("hides within the same visit after dismissal", () => {
  const local = memoryStorage();
  const visit = memoryStorage();
  markBatchPromptDismissed(local, visit);
  assert.equal(shouldShowBatchPrompt(local, visit, 6), false);
});

test("never shows again after leaving an email", () => {
  const local = memoryStorage();
  markBatchJoined(local);
  assert.equal(shouldShowBatchPrompt(local, memoryStorage(), 9), false);
});

test("survives storage that throws", () => {
  const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(recordGeneration(broken), 1);
  assert.equal(shouldShowBatchPrompt(broken, broken, 1), false);
  assert.equal(shouldShowBatchPrompt(broken, broken, 5), true);
});

test("uses four distinct batch events", () => {
  assert.deepEqual(Object.values(BATCH_PROMPT_EVENTS), [
    "batch_prompt_shown",
    "batch_interest_clicked",
    "batch_waitlist_joined",
    "batch_prompt_dismissed",
  ]);
});

test("?batch=off opts an internal browser out for good", () => {
  const local = memoryStorage();
  applyInternalOptOut("?foo=1", local);
  assert.equal(shouldShowBatchPrompt(local, memoryStorage(), 6), true);
  applyInternalOptOut("?batch=off", local);
  assert.equal(shouldShowBatchPrompt(local, memoryStorage(), 6), false);
  applyInternalOptOut("", local);
  assert.equal(shouldShowBatchPrompt(local, memoryStorage(), 6), false);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

const englishPrelaunch =
  /\bPro\b|\$9|early access|in development|coming soon|planned price|not available yet|waitlist/;

test("the English home page carries no pre-launch wording", async () => {
  for (const path of ["lib/faq-data.ts", "components/FeedbackSection.tsx", "components/FAQ.tsx", "app/(en)/page.tsx"]) {
    assert.doesNotMatch(await read(path), englishPrelaunch, path);
  }
});

test("the Portuguese and Spanish home pages carry no pre-launch wording", async () => {
  for (const path of ["lib/localized-faq.ts", "lib/i18n.tsx"]) {
    assert.doesNotMatch(await read(path), /em desenvolvimento|desarrollando/, path);
  }
});

test("FAQ answers are in the HTML while collapsed", async () => {
  assert.match(await read("components/FAQ.tsx"), /<div hidden=\{!isOpen\}/);
});

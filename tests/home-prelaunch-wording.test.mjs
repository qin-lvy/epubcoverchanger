import assert from "node:assert/strict";
import { existsSync } from "node:fs";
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

// Runs after `npm run cf:build`; scripts are dropped because only the page itself is read by crawlers.
const builtPages = {
  "index.html": englishPrelaunch,
  "pt.html": /\bPro\b|\$9|em desenvolvimento|em breve/,
  "es.html": /\bPro\b|\$9|desarrollando|próximamente/,
};

for (const [page, pattern] of Object.entries(builtPages)) {
  const url = new URL(`../out/${page}`, import.meta.url);
  test(`built ${page} carries no pre-launch wording`, { skip: !existsSync(url) && "run cf:build first" }, async () => {
    const html = (await readFile(url, "utf8")).replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, "");
    assert.doesNotMatch(html, pattern);
  });
}

test("only the English home page links to batch mode, once", { skip: !existsSync(new URL("../out/index.html", import.meta.url)) && "run cf:build first" }, async () => {
  const links = async (page) =>
    ((await readFile(new URL(`../out/${page}`, import.meta.url), "utf8")).match(/<a [^>]*href="\/batch"/g) ?? []).length;
  assert.equal(await links("index.html"), 1);
  assert.equal(await links("pt.html"), 0);
  assert.equal(await links("es.html"), 0);
});

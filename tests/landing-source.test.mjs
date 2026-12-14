import assert from "node:assert/strict";
import test from "node:test";

import { getLandingSource } from "../src/lib/tool-analytics.ts";

const own = "epubcoverchanger.com";

test("records only the domain of an outside referrer", () => {
  assert.deepEqual(getLandingSource("https://chatgpt.com/c/abc123?x=1", "", own), { referringDomain: "chatgpt.com" });
  assert.deepEqual(getLandingSource("https://www.Google.com/", "", own), { referringDomain: "www.google.com" });
});

test("ignores our own pages, with or without www", () => {
  assert.deepEqual(getLandingSource("https://epubcoverchanger.com/blog/add-cover-to-epub", "", own), {});
  assert.deepEqual(getLandingSource("https://www.epubcoverchanger.com/", "", own), {});
  assert.deepEqual(getLandingSource("https://epubcoverchanger.com/", "", "www.epubcoverchanger.com"), {});
});

test("handles a missing or broken referrer", () => {
  assert.deepEqual(getLandingSource("", "", own), {});
  assert.deepEqual(getLandingSource("not a url", "", own), {});
});

test("keeps a cleaned utm_source and drops every other parameter", () => {
  assert.deepEqual(getLandingSource("", "?utm_source=ChatGPT.com&utm_medium=x&email=a@b.c", own), { utmSource: "chatgpt.com" });
  assert.deepEqual(getLandingSource("", "?utm_source=%3Cscript%3E", own), { utmSource: "script" });
  assert.deepEqual(getLandingSource("", "?utm_source=", own), {});
  assert.equal(getLandingSource("", `?utm_source=${"a".repeat(200)}`, own).utmSource.length, 64);
});

test("combines referrer and utm_source", () => {
  assert.deepEqual(
    getLandingSource("https://chatgpt.com/", "?utm_source=chatgpt.com", own),
    { referringDomain: "chatgpt.com", utmSource: "chatgpt.com" },
  );
});

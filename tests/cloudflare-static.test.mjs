import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every API route has a Cloudflare handler and is hidden from the static build", () => {
  const worker = read("cf-worker.ts");
  const api = new URL("../src/app/api/", import.meta.url);
  const files = readdirSync(api, { recursive: true }).map(String).filter((f) => /route\.[a-z.]*tsx?$/.test(f));
  assert.ok(files.length >= 3);
  for (const file of files) {
    assert.match(file, /route\.api\.ts$/, `${file} must be named route.api.ts`);
    assert.ok(worker.includes(`"/api/${file.replace(/[\\/]route\.api\.ts$/, "").replaceAll("\\", "/")}"`), file);
    assert.doesNotMatch(read(`src/app/api/${file}`), /next\/server/, `${file} must use the standard Response`);
  }
});

test("only /api runs code on Cloudflare", () => {
  const config = read("wrangler.jsonc");
  assert.match(config, /"run_worker_first": \["\/api\/\*"\]/);
  assert.doesNotMatch(config, /"nodejs_compat"/);
});

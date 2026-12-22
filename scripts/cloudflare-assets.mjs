// Finishes the static export in out/ for Cloudflare: redirects and headers that
// Vercel and next.config.ts provide on the other build. Run by `npm run cf:build`.
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";

const pages = readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => "/" + relative(OUT, join(entry.parentPath, entry.name)).split(sep).join("/").slice(0, -".html".length))
  .filter((path) => path !== "/404" && path !== "/_not-found")
  .map((path) => (path === "/index" ? "/" : path))
  .sort();

if (!pages.includes("/") || pages.length < 20) {
  throw new Error(`The static export looks incomplete: only ${pages.length} pages in ${OUT}/`);
}

// Same content as 404.html, but would answer with status 200.
for (const extra of ["_not-found.html", "_not-found.txt"]) rmSync(join(OUT, extra), { force: true });

// Cloudflare's own trailing-slash redirect is a temporary 307; search engines need the
// permanent 308 that Vercel sends.
const redirects = ["/login / 308", ...pages.filter((path) => path !== "/").map((path) => `${path}/ ${path} 308`)];

const headers = [
  "/*",
  "  Strict-Transport-Security: max-age=63072000",
  // Only the real domain may appear in search results.
  "https://:worker.:account.workers.dev/*",
  "  X-Robots-Tag: noindex, nofollow",
  "/_next/static/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  ...pages.flatMap((path) => [path, "  Content-Type: text/html; charset=utf-8"]),
];

// Cloudflare ignores rules past these limits without failing the deploy.
if (redirects.length > 2000 || pages.length + 3 > 100) {
  throw new Error("Too many rules for _redirects or _headers");
}

writeFileSync(join(OUT, "_redirects"), redirects.join("\n") + "\n");
writeFileSync(join(OUT, "_headers"), headers.join("\n") + "\n");
console.log(`Cloudflare assets: ${pages.length} pages, ${redirects.length} redirects`);

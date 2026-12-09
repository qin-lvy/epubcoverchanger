import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Every page on this site is prerendered at build time and never revalidated, so the
// prerendered HTML is served straight from Workers static assets. Cache interception
// answers those requests without starting the Next.js server, which keeps CPU time per
// request well inside the Workers Free plan limit.
// Before adding anything rendered per request (revalidate, dynamic pages, cookie-based
// content), switch to an R2 or KV incremental cache, or it will silently not update.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});

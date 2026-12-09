import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page is prerendered at build time and the API routes are dynamic,
// so no incremental cache (R2/KV) is needed.
export default defineCloudflareConfig({});

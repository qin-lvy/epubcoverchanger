import type { NextConfig } from "next";

// Two builds from the same source:
// - `next build` (Vercel): pages plus the API routes.
// - `STATIC_EXPORT=1 next build` (Cloudflare, see `npm run cf:build`): every page as a
//   plain HTML file. Cloudflare serves those without running any code, so they use no
//   CPU time; cf-worker.ts answers /api/* and scripts/cloudflare-assets.mjs adds the
//   redirects and headers.
// API routes are named route.api.ts so that the static build, which cannot contain
// them, simply does not see them.
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  experimental: {
    // Needed because each language has its own root layout.
    globalNotFound: true,
  },
  ...(staticExport
    ? { output: "export" as const, pageExtensions: ["tsx", "ts"] }
    : {
        pageExtensions: ["api.ts", "tsx", "ts"],
        async redirects() {
          // Accounts were never launched; the old placeholder page now points to the free tool.
          // scripts/cloudflare-assets.mjs has the same redirect for Cloudflare.
          return [{ source: "/login", destination: "/", permanent: true }];
        },
      }),
};

export default nextConfig;

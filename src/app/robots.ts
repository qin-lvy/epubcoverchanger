import type { MetadataRoute } from "next";

const baseUrl = "https://epubcoverchanger.com";

// Needed for the static export that Cloudflare serves; it was already static.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
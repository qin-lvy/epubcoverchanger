import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Needed because each language has its own root layout.
    globalNotFound: true,
  },
  async redirects() {
    // Accounts were never launched; the old placeholder page now points to the free tool.
    return [{ source: "/login", destination: "/", permanent: true }];
  },
};

export default nextConfig;

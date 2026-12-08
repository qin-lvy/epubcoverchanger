import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Needed because each language has its own root layout.
    globalNotFound: true,
  },
  async redirects() {
    // Accounts were never launched; the old placeholder page now points to pricing (Pro waitlist).
    return [{ source: "/login", destination: "/pricing", permanent: true }];
  },
};

export default nextConfig;

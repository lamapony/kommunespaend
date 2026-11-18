import type { NextConfig } from "next";

// Fully static site: `next build` writes plain files to out/ for Cloudflare Pages. No server code, no API routes.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: { inlineCss: true },
};

export default nextConfig;

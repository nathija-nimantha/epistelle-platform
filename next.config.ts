import type { NextConfig } from "next";

/**
 * Epistelle is exported as a fully static site so it can be served from
 * GitHub Pages. All data access happens in the browser through Supabase,
 * protected by Row Level Security in the database.
 *
 * NEXT_PUBLIC_BASE_PATH is "/<repo-name>" when deployed to a GitHub Pages
 * project site and empty for local development or a custom domain.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;

import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { env } from "./src/env";

const root = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  // Runs as a long-lived Node server in Docker, not serverless.
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  transpilePackages: ["@jakamarinko/api", "@jakamarinko/types"],
  // AVIF first (about 20 % smaller than WebP for the photos), WebP for the rest. Optimised photos are kept for 30 days.
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 2592000 },
  // Files from public/ (photos, logo, icons) keep their names when replaced, so a day in browsers and a week at
  // Cloudflare, revalidated in the background. /_next/static is already immutable for a year (Next.js).
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" }];
    return [
      { source: "/brand/:path*", headers: cache },
      { source: "/:file(favicon.ico|apple-touch-icon.png)", headers: cache },
    ];
  },
  // Local dev only: on the server Traefik sends /api/* to the api container before it reaches Next.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${env.API_URL}/api/:path*` }];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);

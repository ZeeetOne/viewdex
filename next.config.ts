import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development",
  workboxOptions: {
    disableDevLogs: true,
  },
});

const nextConfig: NextConfig = {
  // No remotePatterns: remote covers render with `unoptimized`, so allowing
  // any host would only turn /_next/image into an open image proxy.
  // Empty turbopack config to allow PWA webpack config to work
  turbopack: {},
};

export default withPWA(nextConfig);

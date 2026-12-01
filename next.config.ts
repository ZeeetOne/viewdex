import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  // Off: pages like /dashboard are rendered per user, and caching them on
  // client navigation could serve one account's page to the next account
  // signed in on the same device.
  cacheOnFrontEndNav: false,
  aggressiveFrontEndNavCaching: false,
  // Off: the reload ran whenever a phone's connection came back, often just
  // from switching apps, and threw away a half-filled form. React Query
  // refetches on reconnect by itself.
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development",
  workboxOptions: {
    disableDevLogs: true,
  },
});

const isDev = process.env.NODE_ENV === "development";

// The browser talks to Supabase directly (OAuth, password reset), over
// HTTPS and, for realtime, WebSockets
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseOrigins = supabaseUrl
  ? [new URL(supabaseUrl).origin, `wss://${new URL(supabaseUrl).host}`]
  : ["https://*.supabase.co", "wss://*.supabase.co"];

// Vercel injects its feedback toolbar into preview deployments only
const isPreview = process.env.VERCEL_ENV === "preview";
const vercelLive = isPreview ? " https://vercel.live" : "";

// 'unsafe-inline' scripts are needed for Next.js hydration data and the
// next-themes no-flash script without moving every page to nonce-based
// dynamic rendering. Dev also needs 'unsafe-eval' for React Refresh.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${vercelLive}`,
  "style-src 'self' 'unsafe-inline'",
  // Covers and avatars come from arbitrary user-supplied HTTPS URLs
  "img-src 'self' https: data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigins.join(" ")}${
    isPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""
  }`,
  `frame-src 'self'${vercelLive}`,
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    // No "preload": submitting a domain to the preload list is hard to undo
    value: "max-age=63072000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  // No remotePatterns: remote covers render with `unoptimized`, so allowing
  // any host would only turn /_next/image into an open image proxy.
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Not on the service worker scripts: a CSP there would govern the
        // worker's own fetches and block caching of cross-origin covers
        source: "/((?!sw\\.js|workbox-|swe-worker-).*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ],
      },
    ];
  },
  // Empty turbopack config to allow PWA webpack config to work
  turbopack: {},
};

export default withPWA(nextConfig);

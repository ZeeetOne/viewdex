import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";
import { ServiceWorkerRegistration } from "@/components/service-worker";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "ViewDex - Track What You Watch & Read",
    template: "%s | ViewDex",
  },
  description:
    "Track your anime, donghua, manga, manhwa, and comics. Keep notes, rate your favorites, and never lose track of what you're watching or reading.",
  keywords: ["anime", "manga", "manhwa", "donghua", "tracker", "watchlist"],
  authors: [{ name: "ViewDex" }],
  creator: "ViewDex",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "ViewDex",
    title: "ViewDex - Track What You Watch & Read",
    description:
      "Track your anime, donghua, manga, manhwa, and comics. Keep notes, rate your favorites, and never lose track.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ViewDex - Track What You Watch & Read",
    description:
      "Track your anime, donghua, manga, manhwa, and comics.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ViewDex",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <Providers>
          {children}
          <Toaster position="top-center" richColors closeButton />
          <ServiceWorkerRegistration />
        </Providers>
      </body>
    </html>
  );
}

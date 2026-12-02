"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The installed app opens at the manifest's start_url. Copies installed
// before it became /dashboard (and iOS, which keeps the URL it was added
// from) still open on the landing page, so send a signed-in user on to the
// dashboard. In a normal browser tab the landing page stays reachable.
export function InstalledAppRedirect() {
  const router = useRouter();

  useEffect(() => {
    const isInstalled =
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS Safari home-screen apps
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isInstalled) router.replace("/dashboard");
  }, [router]);

  return null;
}

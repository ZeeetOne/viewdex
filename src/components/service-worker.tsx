"use client";

import { useEffect } from "react";

// Registers public/sw.js (offline page only). Not in development, where a
// worker would get in the way of hot reload.
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch((error) => console.error("Service worker registration failed:", error));
  }, []);

  return null;
}

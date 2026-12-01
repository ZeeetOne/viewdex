"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

// Signing out and in again is a client-side navigation, so the React Query
// cache would otherwise survive and show the previous account's data to the
// next one until it refetches.
export async function clearClientCaches(
  queryClient: ReturnType<typeof useQueryClient>
) {
  queryClient.clear();

  // Service worker caches (next-pwa) can hold pages rendered for this user
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {
      // Cache Storage can be unavailable (private mode); nothing to clear
    }
  }
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    await clearClientCaches(queryClient);
    router.push("/");
    router.refresh();
  }, [router, queryClient]);
}

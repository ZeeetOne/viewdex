"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { clearMediaFormDraft } from "@/hooks/use-media-form-draft";

// Signing out and in again is a client-side navigation, so the React Query
// cache would otherwise survive and show the previous account's data to the
// next one until it refetches.
export async function clearClientCaches(queryClient: QueryClient) {
  queryClient.clear();
  // An unsaved add/edit form belongs to this account too
  clearMediaFormDraft();

  // Defensive: public/sw.js caches only the offline page, but clear anything
  // else in Cache Storage in case a page was ever stored for this user
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => !key.startsWith("viewdex-offline-"))
          .map((key) => caches.delete(key))
      );
    } catch {
      // Cache Storage can be unavailable (private mode); nothing to clear
    }
  }
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Resolves to false when sign-out failed and the session is still active
  return useCallback(async (): Promise<boolean> => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Could not sign out. Please try again.");
      return false;
    }

    await clearClientCaches(queryClient);
    router.push("/");
    router.refresh();
    return true;
  }, [router, queryClient]);
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { MediaItem } from "@prisma/client";
import type { CreateMediaInput } from "@/lib/validations";

// The add/edit dialog keeps what has been typed in sessionStorage, so that a
// page reload (a mobile OS discarding the app in the background, or the
// connection coming back) reopens the dialog with the same input instead of
// losing it. sessionStorage is per tab and is cleared on sign-out.
const STORAGE_KEY = "viewdex:media-form-draft";

export interface MediaFormDraft {
  // Which MediaForm on the page owns the draft (a page can have several)
  host: string;
  path: string;
  editMedia: MediaItem | null;
  formData: CreateMediaInput;
}

const DATE_FIELDS = ["startedAt", "completedAt", "createdAt", "updatedAt"] as const;

export function readMediaFormDraft(): MediaFormDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as MediaFormDraft;
    if (draft.editMedia) {
      const item = draft.editMedia as unknown as Record<string, unknown>;
      for (const field of DATE_FIELDS) {
        if (typeof item[field] === "string") item[field] = new Date(item[field]);
      }
    }
    return draft;
  } catch {
    return null;
  }
}

export function writeMediaFormDraft(draft: MediaFormDraft) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or unavailable (private mode): the draft just isn't kept
  }
}

export function clearMediaFormDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing to clear
  }
}

// The draft this form instance should start from, if it is the one that was
// open when the page went away
export function findMediaFormDraft(
  host: string,
  editMedia: MediaItem | null | undefined
): MediaFormDraft | null {
  const draft = readMediaFormDraft();
  if (
    draft &&
    draft.host === host &&
    draft.path === window.location.pathname &&
    (draft.editMedia?.id ?? null) === (editMedia?.id ?? null)
  ) {
    return draft;
  }
  return null;
}

// Open/edit state for a component that shows a MediaForm. After a reload it
// reopens the form that was open, with the item that was being edited.
export function useMediaFormState(host: string) {
  const [open, setOpen] = useState(false);
  const [editMedia, setEditMedia] = useState<MediaItem | null>(null);

  useEffect(() => {
    const draft = readMediaFormDraft();
    if (draft && draft.host === host && draft.path === window.location.pathname) {
      // Restored after mount: sessionStorage isn't available during SSR
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditMedia(draft.editMedia);
      setOpen(true);
    }
  }, [host]);

  const openForm = useCallback((item: MediaItem | null = null) => {
    setEditMedia(item);
    setOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setOpen(false);
    setEditMedia(null);
  }, []);

  return { open, editMedia, openForm, closeForm };
}

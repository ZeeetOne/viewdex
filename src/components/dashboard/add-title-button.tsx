"use client";

import { Button } from "@/components/ui/button";
import { MediaForm } from "@/components/media/media-form";
import { FAB } from "@/components/layout/fab";
import { Plus } from "lucide-react";
import { useMediaFormState } from "@/hooks/use-media-form-draft";

export function AddTitleButton() {
  const { open, openForm, closeForm } = useMediaFormState("add-title");

  return (
    <>
      <Button onClick={() => openForm()} className="hidden sm:inline-flex">
        <Plus className="mr-2 h-4 w-4" />
        Track New
      </Button>
      <FAB onClick={() => openForm()} />
      <MediaForm
        open={open}
        onOpenChange={closeForm}
        editMedia={null}
        draftHost="add-title"
      />
    </>
  );
}

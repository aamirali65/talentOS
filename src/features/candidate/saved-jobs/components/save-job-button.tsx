"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { toggleSavedJobAction } from "../actions";

function SaveSubmit({ saved }: { saved: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="outline"
      size="sm"
      className="w-full"
      disabled={pending}
      aria-busy={pending}
      aria-pressed={saved}
    >
      {saved ? (
        <BookmarkCheck aria-hidden className="size-4" />
      ) : (
        <Bookmark aria-hidden className="size-4" />
      )}
      {saved ? "Saved" : "Save job"}
    </Button>
  );
}

/**
 * Saves or unsaves one job for the signed-in candidate (task 5.5). The saved
 * state comes from the server on every render; the action revalidates the job
 * page, so the label flips only after the database agrees.
 */
export function SaveJobButton({ jobId, saved }: { jobId: string; saved: boolean }) {
  const [state, formAction] = useActionState(toggleSavedJobAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="job_id" value={jobId} />
      <input type="hidden" name="intent" value={saved ? "remove" : "save"} />
      <SaveSubmit saved={saved} />
      {state.status === "error" && state.message ? (
        <FormMessage tone="error">{state.message}</FormMessage>
      ) : null}
    </form>
  );
}

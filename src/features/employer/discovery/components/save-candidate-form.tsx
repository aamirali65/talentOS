"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { removeSavedCandidateAction, saveCandidateAction } from "../saved-actions";

export function SaveCandidateForm({
  candidateId,
  saved,
}: {
  candidateId: string;
  saved: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    saved ? removeSavedCandidateAction : saveCandidateAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="candidate_id" value={candidateId} />
      <Button
        type="submit"
        variant={saved ? "outline" : "default"}
        size="sm"
        disabled={pending}
      >
        {saved ? "Remove from saved" : "Save candidate"}
      </Button>
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}
    </form>
  );
}

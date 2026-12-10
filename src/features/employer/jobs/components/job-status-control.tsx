"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { transitionJobStatusAction } from "../actions";
import {
  nextStatuses,
  STATUS_ACTION_LABEL,
  STATUS_LABEL,
  type JobStatus,
} from "../status";

/**
 * Only moves that the server table allows are shown. A pending or archived
 * job never gets a control that could only answer "that is already the case".
 */
export function JobStatusControl({
  jobId,
  status,
}: {
  jobId: string;
  status: JobStatus;
}) {
  const [state, formAction, pending] = useActionState(
    transitionJobStatusAction,
    initialFormState,
  );
  const choices = nextStatuses(status);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-secondary">Current status: {STATUS_LABEL[status]}</p>

      {choices.length === 0 ? (
        <p className="text-sm text-ink-secondary">
          This job is archived. Its status can no longer be changed.
        </p>
      ) : (
        <form action={formAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="id" value={jobId} />
          {choices.map((choice) => (
            <Button
              key={choice}
              type="submit"
              name="status"
              value={choice}
              variant="outline"
              size="sm"
              disabled={pending}
            >
              {STATUS_ACTION_LABEL[choice] ?? STATUS_LABEL[choice]}
            </Button>
          ))}
        </form>
      )}

      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}
    </div>
  );
}

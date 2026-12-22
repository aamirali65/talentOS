"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { transitionApplicationAction } from "../actions";
import { STATUS_LABEL, type ApplicationStatus } from "../list";
import { APPLICATION_ACTION_LABEL, nextApplicationStatuses } from "../status";

export function ApplicationStatusControl({
  jobId,
  applicationId,
  status,
}: {
  jobId: string;
  applicationId: string;
  status: ApplicationStatus;
}) {
  const [state, formAction, pending] = useActionState(
    transitionApplicationAction,
    initialFormState,
  );
  const choices = nextApplicationStatuses(status);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-secondary">Current status: {STATUS_LABEL[status]}</p>

      {choices.length === 0 ? (
        <p className="text-sm text-ink-secondary">
          This application is in a final state. Its status can no longer change.
        </p>
      ) : (
        <form action={formAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="job_id" value={jobId} />
          <input type="hidden" name="application_id" value={applicationId} />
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
              {APPLICATION_ACTION_LABEL[choice] ?? STATUS_LABEL[choice]}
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

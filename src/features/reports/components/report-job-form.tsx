"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { reportJobAction } from "../actions";
import { REPORT_REASON_LABEL, REPORT_REASONS } from "../report";

/**
 * A quiet disclosure under the apply panel. It stays closed until asked, so it
 * never competes with the application the page exists for, and it renders no
 * control for a visitor who is not signed in (the page shows the sign-in link).
 */
export function ReportJobForm({ jobId }: { jobId: string }) {
  const [state, formAction, pending] = useActionState(reportJobAction, initialFormState);
  const sent = state.status === "notice";

  return (
    <details className="mt-3 rounded-lg border border-line bg-surface p-4">
      <summary className="w-fit cursor-pointer text-sm font-medium text-ink-muted transition-colors duration-150 ease-standard hover:text-ink">
        Report this job
      </summary>

      {sent ? (
        <div className="mt-3">
          <FormMessage tone="notice">{state.message ?? "Report sent."}</FormMessage>
        </div>
      ) : (
        <form action={formAction} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="jobId" value={jobId} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`report-reason-${jobId}`}>Reason</Label>
            <Select
              id={`report-reason-${jobId}`}
              name="reason"
              defaultValue=""
              required
              aria-invalid={state.fieldErrors?.reason ? true : undefined}
            >
              <option value="" disabled>
                Choose a reason
              </option>
              {REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REPORT_REASON_LABEL[reason]}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`report-details-${jobId}`}>
              What should the reviewer know?
            </Label>
            <Textarea
              id={`report-details-${jobId}`}
              name="details"
              maxLength={1000}
              aria-invalid={state.fieldErrors?.details ? true : undefined}
              placeholder="Optional, unless you chose Something else."
            />
          </div>

          {state.message ? (
            <FormMessage tone={state.status === "error" ? "error" : "notice"}>
              {state.message}
            </FormMessage>
          ) : null}

          <div>
            <Button type="submit" variant="outline" size="sm" disabled={pending}>
              {pending ? "Sending…" : "Send report"}
            </Button>
          </div>
        </form>
      )}
    </details>
  );
}

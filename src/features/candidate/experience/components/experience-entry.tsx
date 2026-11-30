"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { deleteExperienceAction } from "../actions";
import type { ExperienceEntry } from "../types";
import { formatDateRange } from "../validation";
import { ExperienceForm } from "./experience-form";

const TYPE_LABELS = {
  full_time: "Full time",
  part_time: "Part time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
} as const;

export function ExperienceEntryItem({ entry }: { entry: ExperienceEntry }) {
  const [state, formAction] = useActionState(deleteExperienceAction, initialFormState);

  const meta = [
    formatDateRange(entry.startDate, entry.endDate, entry.isCurrent),
    entry.location,
    entry.employmentType ? TYPE_LABELS[entry.employmentType] : null,
  ].filter(Boolean);

  return (
    <article className="rounded-lg border border-line bg-surface p-6 shadow-raised">
      <h2 className="text-lg font-semibold text-ink">{entry.jobTitle}</h2>
      <p className="mt-1 text-base text-ink">{entry.companyName}</p>
      <p className="mt-1 text-sm text-ink-muted">{meta.join(" · ")}</p>
      {entry.description ? (
        <p className="mt-4 max-w-prose text-base text-ink-secondary">
          {entry.description}
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
        <details>
          <summary className="w-fit cursor-pointer text-sm font-medium text-brand hover:underline">
            Edit
          </summary>
          <div className="pt-4">
            <ExperienceForm instance={`edit-${entry.id}`} defaults={entry} />
          </div>
        </details>

        <details>
          <summary className="w-fit cursor-pointer text-sm text-negative hover:underline">
            Remove
          </summary>
          <form action={formAction} className="flex flex-col gap-3 pt-3">
            <input type="hidden" name="id" value={entry.id} />
            {state.message ? (
              <FormMessage tone={state.status === "error" ? "error" : "notice"}>
                {state.message}
              </FormMessage>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="destructive" size="sm">
                Yes, remove this role
              </Button>
              <span className="text-sm text-ink-muted">This cannot be undone.</span>
            </div>
          </form>
        </details>
      </div>
    </article>
  );
}

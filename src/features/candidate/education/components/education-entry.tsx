"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { deleteEducationAction } from "../actions";
import type { EducationEntry } from "../types";
import { formatEducationYears } from "../validation";
import { EducationForm } from "./education-form";

export function EducationEntryItem({ entry }: { entry: EducationEntry }) {
  const [state, formAction] = useActionState(deleteEducationAction, initialFormState);

  const study = [entry.degree, entry.fieldOfStudy].filter(Boolean).join(" · ");
  const years = formatEducationYears(entry.startDate, entry.endDate);
  const meta = [years, entry.grade].filter(Boolean);

  return (
    <article className="rounded-lg border border-line bg-surface p-6 shadow-raised">
      <h2 className="text-lg font-semibold text-ink">{entry.institution}</h2>
      {study ? <p className="mt-1 text-base text-ink">{study}</p> : null}
      {meta.length > 0 ? (
        <p className="mt-1 text-sm text-ink-muted">{meta.join(" · ")}</p>
      ) : null}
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
            <EducationForm instance={`edit-${entry.id}`} defaults={entry} />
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
                Yes, remove this entry
              </Button>
              <span className="text-sm text-ink-muted">This cannot be undone.</span>
            </div>
          </form>
        </details>
      </div>
    </article>
  );
}

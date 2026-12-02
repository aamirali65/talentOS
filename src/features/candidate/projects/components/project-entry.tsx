"use client";

import { useActionState } from "react";
import { ExternalLink } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { deleteProjectAction } from "../actions";
import type { ProjectEntry } from "../types";
import { formatProjectYears } from "../validation";
import { ProjectForm } from "./project-form";

export function ProjectEntryItem({ entry }: { entry: ProjectEntry }) {
  const [state, formAction] = useActionState(deleteProjectAction, initialFormState);
  const years = formatProjectYears(entry.startDate, entry.endDate);

  return (
    <article className="rounded-lg border border-line bg-surface p-6 shadow-raised">
      <h2 className="text-lg font-semibold text-ink">{entry.name}</h2>
      {years ? <p className="mt-1 text-sm text-ink-muted">{years}</p> : null}
      {entry.description ? (
        <p className="mt-4 max-w-prose whitespace-pre-line text-base text-ink-secondary">
          {entry.description}
        </p>
      ) : null}
      {entry.url ? (
        <a
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          Open project
          <ExternalLink aria-hidden className="size-4" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
        <details>
          <summary className="w-fit cursor-pointer text-sm font-medium text-brand hover:underline">
            Edit
          </summary>
          <div className="pt-4">
            <ProjectForm instance={`edit-${entry.id}`} defaults={entry} />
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
                Yes, remove this project
              </Button>
              <span className="text-sm text-ink-muted">This cannot be undone.</span>
            </div>
          </form>
        </details>
      </div>
    </article>
  );
}

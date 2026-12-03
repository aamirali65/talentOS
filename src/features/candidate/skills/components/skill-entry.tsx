"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { deleteSkillAction } from "../actions";
import type { SkillEntry } from "../rows";
import { formatSkillMeta } from "../validation";
import { SkillForm } from "./skill-form";

export function SkillEntryItem({ entry }: { entry: SkillEntry }) {
  const [state, formAction] = useActionState(deleteSkillAction, initialFormState);
  const meta = formatSkillMeta(entry.proficiency, entry.yearsExperience);

  return (
    <article className="rounded-lg border border-line bg-surface p-5 shadow-raised">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-semibold text-ink">{entry.name}</h3>
        {meta ? <p className="text-sm text-ink-secondary">{meta}</p> : null}
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3">
        <details>
          <summary className="w-fit cursor-pointer text-sm font-medium text-brand hover:underline">
            Edit
          </summary>
          <div className="pt-4">
            <SkillForm instance={`edit-${entry.id}`} defaults={entry} />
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
                Yes, remove this skill
              </Button>
              <span className="text-sm text-ink-muted">This cannot be undone.</span>
            </div>
          </form>
        </details>
      </div>
    </article>
  );
}

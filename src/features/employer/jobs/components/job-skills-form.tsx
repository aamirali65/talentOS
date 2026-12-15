"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { initialFormState } from "@/lib/forms";
import { saveJobSkillsAction } from "../actions";
import { SKILL_CHOICES, skillFieldName } from "../skills";

type CatalogueSkill = { id: string; name: string; category: string | null };

export function JobSkillsForm({
  jobId,
  skills,
  initial,
}: {
  jobId: string;
  skills: CatalogueSkill[];
  initial: Record<string, "required" | "preferred">;
}) {
  const [state, formAction] = useActionState(saveJobSkillsAction, initialFormState);

  if (skills.length === 0) {
    return <p className="text-sm text-ink-secondary">No skills are available to add.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="id" value={jobId} />
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <p className="text-sm text-ink-secondary">
        Mark each skill as required or preferred, or leave it out.
      </p>

      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
        {skills.map((skill) => {
          const field = skillFieldName(skill.id);
          return (
            <li key={skill.id} className="flex items-center gap-4 px-5 py-3">
              <div className="min-w-0 flex-1">
                <Label htmlFor={field} className="block truncate">
                  {skill.name}
                </Label>
                {skill.category ? (
                  <p className="text-xs text-ink-muted">{skill.category}</p>
                ) : null}
              </div>
              <div className="w-40 shrink-0">
                <Select
                  id={field}
                  name={field}
                  defaultValue={initial[skill.id] ?? "none"}
                >
                  {SKILL_CHOICES.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </Select>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-line pt-6">
        <SubmitButton className="w-auto">Save skills</SubmitButton>
      </div>
    </form>
  );
}

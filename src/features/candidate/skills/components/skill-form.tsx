"use client";

import { useActionState, useEffect, useRef } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { initialFormState } from "@/lib/forms";
import { saveSkillAction } from "../actions";
import { groupCatalogue, type CatalogueSkill, type SkillEntry } from "../rows";
import { PROFICIENCY_LABELS, type Proficiency } from "../validation";

const LEVELS: Proficiency[] = [1, 2, 3, 4, 5];

/**
 * One form for adding and editing a skill: a saved entry arrives as `defaults`
 * and carries its id in a hidden field. The catalogue select only appears when
 * adding, because the skill itself is the card's heading when editing.
 */
export function SkillForm({
  instance,
  catalogue,
  defaults,
  onSaved,
}: {
  /** Prefix for element ids, because several forms share a page. */
  instance: string;
  /** The seeded catalogue, required when adding. */
  catalogue?: CatalogueSkill[];
  defaults?: SkillEntry;
  onSaved?: () => void;
}) {
  const [state, formAction] = useActionState(saveSkillAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const isEdit = Boolean(defaults);

  // A new entry clears itself after a successful save, so pressing save twice
  // does not add the same skill twice.
  useEffect(() => {
    if (isEdit || state.status !== "notice") return;
    formRef.current?.reset();
    onSaved?.();
  }, [isEdit, state, onSaved]);

  const id = (name: string) => `${instance}-${name}`;
  const groups = catalogue ? groupCatalogue(catalogue) : [];

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4" noValidate>
      {defaults ? <input type="hidden" name="id" value={defaults.id} /> : null}

      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      {!isEdit ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("skill_id")}>Skill</Label>
          <Select
            id={id("skill_id")}
            name="skill_id"
            defaultValue=""
            aria-invalid={fieldErrors.skill_id ? true : undefined}
            aria-describedby={fieldErrors.skill_id ? id("skill_id-error") : undefined}
          >
            <option value="">Choose a skill</option>
            {groups.map((group) => (
              <optgroup key={group.category} label={group.category}>
                {group.skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
          {fieldErrors.skill_id ? (
            <FieldMessage id={id("skill_id-error")}>{fieldErrors.skill_id}</FieldMessage>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("proficiency")}>Level</Label>
          <Select
            id={id("proficiency")}
            name="proficiency"
            defaultValue={defaults?.proficiency?.toString() ?? ""}
            aria-invalid={fieldErrors.proficiency ? true : undefined}
            aria-describedby={
              fieldErrors.proficiency ? id("proficiency-error") : undefined
            }
          >
            <option value="">Not stated</option>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {PROFICIENCY_LABELS[level]}
              </option>
            ))}
          </Select>
          {fieldErrors.proficiency ? (
            <FieldMessage id={id("proficiency-error")}>
              {fieldErrors.proficiency}
            </FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={id("years_experience")}>Years</Label>
          <Input
            id={id("years_experience")}
            name="years_experience"
            type="number"
            min="0"
            max="60"
            step="0.5"
            inputMode="decimal"
            defaultValue={defaults?.yearsExperience?.toString() ?? ""}
            placeholder="3"
            aria-invalid={fieldErrors.years_experience ? true : undefined}
            aria-describedby={
              fieldErrors.years_experience
                ? `${id("years-hint")} ${id("years_experience-error")}`
                : id("years-hint")
            }
          />
          <p id={id("years-hint")} className="text-sm text-ink-muted">
            Optional.
          </p>
          {fieldErrors.years_experience ? (
            <FieldMessage id={id("years_experience-error")}>
              {fieldErrors.years_experience}
            </FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton className="w-auto">
          {isEdit ? "Save changes" : "Add skill"}
        </SubmitButton>
      </div>
    </form>
  );
}

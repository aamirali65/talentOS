"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import {
  cancelInterviewAction,
  rescheduleInterviewAction,
  scheduleInterviewAction,
} from "../actions";
import { INTERVIEW_MODES } from "../validation";

const MODE_LABEL: Record<(typeof INTERVIEW_MODES)[number], string> = {
  video: "Video",
  phone: "Phone",
  onsite: "On site",
};

export function InterviewScheduleForm({ applicationId }: { applicationId: string }) {
  const [state, formAction] = useActionState(scheduleInterviewAction, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="application_id" value={applicationId} />
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="scheduled_at">Date and time</Label>
          <Input
            id="scheduled_at"
            name="scheduled_at"
            type="datetime-local"
            required
            aria-invalid={errors.scheduled_at ? true : undefined}
            aria-describedby={errors.scheduled_at ? "scheduled_at-error" : undefined}
          />
          {errors.scheduled_at ? (
            <FieldMessage id="scheduled_at-error">{errors.scheduled_at}</FieldMessage>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="duration_minutes">Duration in minutes</Label>
          <Input
            id="duration_minutes"
            name="duration_minutes"
            type="number"
            min="15"
            max="480"
            step="1"
            defaultValue="60"
            aria-invalid={errors.duration_minutes ? true : undefined}
            aria-describedby={
              errors.duration_minutes ? "duration_minutes-error" : undefined
            }
          />
          {errors.duration_minutes ? (
            <FieldMessage id="duration_minutes-error">
              {errors.duration_minutes}
            </FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="mode">Mode</Label>
        <Select
          id="mode"
          name="mode"
          defaultValue="video"
          aria-invalid={errors.mode ? true : undefined}
          aria-describedby={errors.mode ? "mode-error" : undefined}
        >
          {INTERVIEW_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {MODE_LABEL[mode]}
            </option>
          ))}
        </Select>
        {errors.mode ? <FieldMessage id="mode-error">{errors.mode}</FieldMessage> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="interview-location">Location</Label>
          <Input
            id="interview-location"
            name="location"
            type="text"
            placeholder="Office or city"
            aria-invalid={errors.location ? true : undefined}
            aria-describedby={errors.location ? "interview-location-error" : undefined}
          />
          {errors.location ? (
            <FieldMessage id="interview-location-error">{errors.location}</FieldMessage>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="meeting_url">Meeting link</Label>
          <Input
            id="meeting_url"
            name="meeting_url"
            type="url"
            placeholder="https://"
            aria-invalid={errors.meeting_url ? true : undefined}
            aria-describedby={errors.meeting_url ? "meeting_url-error" : undefined}
          />
          {errors.meeting_url ? (
            <FieldMessage id="meeting_url-error">{errors.meeting_url}</FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="interview-notes">Notes</Label>
        <Textarea
          id="interview-notes"
          name="notes"
          rows={3}
          aria-invalid={errors.notes ? true : undefined}
          aria-describedby={errors.notes ? "interview-notes-error" : undefined}
        />
        {errors.notes ? (
          <FieldMessage id="interview-notes-error">{errors.notes}</FieldMessage>
        ) : null}
      </div>

      <div className="border-t border-line pt-4">
        <Button type="submit" size="sm">
          Schedule interview
        </Button>
      </div>
    </form>
  );
}

export function InterviewCancelButton({ interviewId }: { interviewId: string }) {
  const [state, formAction, pending] = useActionState(
    cancelInterviewAction,
    initialFormState,
  );
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="interview_id" value={interviewId} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        Cancel
      </Button>
      {state.message ? (
        <span
          role={state.status === "error" ? "alert" : "status"}
          className="text-xs text-negative"
        >
          {state.message}
        </span>
      ) : null}
    </form>
  );
}

export function InterviewRescheduleForm({ interviewId }: { interviewId: string }) {
  const [state, formAction, pending] = useActionState(
    rescheduleInterviewAction,
    initialFormState,
  );
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="flex flex-col gap-1">
      <input type="hidden" name="interview_id" value={interviewId} />
      <div className="flex items-center gap-2">
        <label htmlFor={`reschedule-${interviewId}`} className="sr-only">
          New date and time
        </label>
        <Input
          id={`reschedule-${interviewId}`}
          name="scheduled_at"
          type="datetime-local"
          required
          className="h-8 w-52"
          aria-invalid={errors.scheduled_at ? true : undefined}
        />
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          Reschedule
        </Button>
      </div>
      {state.message ? (
        <span
          role={state.status === "error" ? "alert" : "status"}
          className="text-xs text-negative"
        >
          {state.message}
        </span>
      ) : null}
    </form>
  );
}

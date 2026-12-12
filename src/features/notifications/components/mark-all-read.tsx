"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { markAllNotificationsReadAction } from "../actions";

/** One click for the whole page, offered only while something is unread. */
export function MarkAllRead() {
  const [state, formAction] = useActionState(
    markAllNotificationsReadAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="intent" value="all" />
      <Button type="submit" variant="outline" size="sm">
        Mark all as read
      </Button>
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}
    </form>
  );
}

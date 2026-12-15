"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { formatDayMonthYear } from "@/lib/dates";
import { initialFormState } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { markNotificationReadAction } from "../actions";
import type { NotificationView } from "../inbox";

/** One notification in the inbox, with its own mark-read step when unread. */
export function NotificationRow({ notification }: { notification: NotificationView }) {
  const [state, formAction] = useActionState(
    markNotificationReadAction,
    initialFormState,
  );

  return (
    <li className="rounded-lg border border-line bg-surface p-5 shadow-raised">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="flex min-w-0 items-center gap-2 text-base font-semibold text-ink">
          <span
            aria-hidden
            className={cn(
              "size-2 shrink-0 rounded-full",
              notification.unread ? "bg-ink" : "bg-transparent",
            )}
          />
          <span className="min-w-0 break-words">
            {notification.unread ? <span className="sr-only">Unread: </span> : null}
            {notification.title}
          </span>
        </h2>
        <time
          dateTime={notification.createdAt}
          className="font-mono text-xs tabular-nums text-ink-muted"
        >
          {formatDayMonthYear(notification.createdAt)}
        </time>
      </div>

      {notification.body ? (
        <p className="mt-1.5 text-sm text-ink-secondary">{notification.body}</p>
      ) : null}

      {notification.href || notification.unread ? (
        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line pt-3">
          {notification.href ? (
            <Link
              href={notification.href}
              className="rounded text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Open
            </Link>
          ) : null}

          {notification.unread ? (
            <form action={formAction}>
              <input type="hidden" name="id" value={notification.id} />
              <button
                type="submit"
                className={cn(
                  "rounded text-sm text-ink-secondary transition-colors duration-150 ease-standard",
                  "hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                )}
              >
                Mark as read
              </button>
            </form>
          ) : (
            <span className="text-sm text-ink-muted">Read</span>
          )}
        </div>
      ) : null}

      {state.message ? (
        <div className="mt-3">
          <FormMessage tone={state.status === "error" ? "error" : "notice"}>
            {state.message}
          </FormMessage>
        </div>
      ) : null}
    </li>
  );
}

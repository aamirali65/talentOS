import "server-only";

import { getCandidateSession } from "@/features/candidate/session";
import {
  INBOX_LIMIT,
  toNotificationViews,
  type NotificationRecord,
  type NotificationView,
} from "./inbox";

/**
 * Reads for the notification inbox (task 5.7). The recipient is the session,
 * never a parameter, and RLS enforces the same rule independently. A failed
 * read is reported as failed rather than as an empty inbox.
 */

export type InboxResult = {
  rows: NotificationView[];
  failed: boolean;
};

export async function listMyNotifications(): Promise<InboxResult> {
  const context = await getCandidateSession();
  if (!context) return { rows: [], failed: false };

  const { data, error } = await context.supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .eq("profile_id", context.userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(INBOX_LIMIT);

  if (error) return { rows: [], failed: true };

  return {
    rows: toNotificationViews((data ?? []) as NotificationRecord[]),
    failed: false,
  };
}

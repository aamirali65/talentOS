"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "@/features/candidate/session";

/**
 * Notifications are written by the database only (see
 * supabase/proposed-migrations/20261209120000_application_notifications.sql);
 * the app may mark one or all of them read. The recipient comes from the
 * session, never the form, and the update is scoped to that profile so a
 * crafted id can only ever touch the caller's own rows.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function markNotificationReadAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context) {
    return { status: "error", message: "Your session expired. Sign in again." };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!UUID.test(id)) {
    return { status: "error", message: "That notification could not be found." };
  }

  const { error } = await context.supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("profile_id", context.userId)
    .is("read_at", null);

  if (error) {
    return {
      status: "error",
      message: "We could not update that notification. Try again.",
    };
  }

  revalidatePath("/notifications");
  return { status: "notice", message: "Marked as read." };
}

export async function markAllNotificationsReadAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (formData.get("intent") !== "all") {
    return { status: "error", message: "That action could not be read. Try again." };
  }

  const context = await getCandidateSession();
  if (!context) {
    return { status: "error", message: "Your session expired. Sign in again." };
  }

  const { error } = await context.supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", context.userId)
    .is("read_at", null);

  if (error) {
    return {
      status: "error",
      message: "We could not update your notifications. Try again.",
    };
  }

  revalidatePath("/notifications");
  return { status: "notice", message: "All notifications marked as read." };
}

"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import type { FormState } from "@/lib/forms";
import { parseAccountForm, parsePasswordChange } from "./validation";

/**
 * Account settings (task 3.5).
 *
 * Both actions resolve the caller from the session, never from the form. The
 * profile row is updated by its own id, which RLS (`profiles_update_own`)
 * enforces independently. A password change verifies the current password
 * first, so a borrowed session cannot silently lock the owner out.
 */

const SESSION_EXPIRED: FormState = {
  status: "error",
  message: "Your session expired. Sign in again.",
};

export async function saveAccountAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return SESSION_EXPIRED;

  const { values, fieldErrors } = parseAccountForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: values.fullName })
    .eq("id", user.id);

  if (error) {
    return { status: "error", message: "We could not save your details. Try again." };
  }

  revalidatePath("/settings");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { status: "notice", message: "Account details saved." };
}

export async function changePasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return SESSION_EXPIRED;

  const { values, fieldErrors } = parsePasswordChange(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  // Verify the current password against the real sign-in path. A wrong value
  // returns `invalid_credentials`; anything else is a provider problem.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: values.currentPassword,
  });

  if (verifyError) {
    if (verifyError.code === "invalid_credentials") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: { current_password: "Your current password is not correct." },
      };
    }
    return {
      status: "error",
      message: "We could not check your password. Try again.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: values.newPassword });

  if (error) {
    if (error.code === "same_password") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: {
          new_password: "Choose a password different from your current one.",
        },
      };
    }
    if (error.code === "weak_password") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: {
          new_password: "That password is not strong enough. Use at least 8 characters.",
        },
      };
    }
    return { status: "error", message: "We could not change your password. Try again." };
  }

  return { status: "notice", message: "Password updated." };
}

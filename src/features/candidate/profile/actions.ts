"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import type { FormState } from "@/lib/forms";
import { parseProfileForm } from "./validation";

/**
 * Saves the candidate's personal details, headline, summary and preferences.
 *
 * Two writes, because the data lives in two tables: `profiles` (name, phone) and
 * `candidate_profiles` (everything else). RLS allows a user to update only their
 * own rows, and the `profiles_guard_changes` trigger refuses role or suspension
 * changes, so this action cannot be used to escalate anything.
 */
export async function saveProfileAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { status: "error", message: "Your session expired. Sign in again." };

  const { values, fieldErrors } = parseProfileForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: values.fullName, phone: values.phone })
    .eq("id", user.id);

  if (profileError) {
    return {
      status: "error",
      message: "We could not save your personal details. Try again.",
    };
  }

  const { error } = await supabase
    .from("candidate_profiles")
    .update({
      headline: values.headline,
      summary: values.summary,
      location: values.location,
      country: values.country,
      years_experience: values.yearsExperience,
      preferred_work_arrangement: values.workArrangement,
      expected_salary_min: values.salaryMin,
      expected_salary_max: values.salaryMax,
      salary_currency: values.currency,
    })
    .eq("profile_id", user.id);

  if (error) {
    // 23514 is the database's own check constraint. Say which field broke it
    // rather than passing a Postgres message to the user.
    if (error.code === "23514") {
      return {
        status: "error",
        message: "Check the highlighted fields.",
        fieldErrors: { expected_salary_max: "The maximum must be at least the minimum." },
      };
    }
    return { status: "error", message: "We could not save your profile. Try again." };
  }

  revalidatePath("/profile");
  return { status: "notice", message: "Saved." };
}

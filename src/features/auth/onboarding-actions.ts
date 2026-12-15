"use server";

import { redirect } from "next/navigation";
import { dashboardPathFor } from "@/lib/auth/role-home";
import { createServerSupabase } from "@/lib/supabase/server";
import type { FormState } from "./form-state";
import { validateFullName } from "./validation";
import type { FieldErrors } from "./validation";

/**
 * Onboarding for whichever role the database says this user has.
 *
 * The role is read from `profiles` on the server — never from the form, a cookie
 * or a claim — and the columns written depend on it. A candidate cannot submit
 * employer fields into their own record by crafting the request: the action
 * ignores anything that does not belong to their role, and RLS backs that up.
 */
export async function completeOnboardingAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "error", message: "Your session expired. Sign in again." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      status: "error",
      message: "We could not load your profile. Reload and try again.",
    };
  }

  if (profile.is_suspended) {
    return {
      status: "error",
      message: "This account is suspended, so changes are blocked. Contact support.",
    };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const nameError = validateFullName(fullName);
  if (nameError) return { status: "error", fieldErrors: { full_name: nameError } };

  const fieldErrors: FieldErrors = {};

  if (profile.role === "candidate") {
    const headline = String(formData.get("headline") ?? "").trim();
    const location = String(formData.get("location") ?? "").trim();
    const discoverable = formData.get("is_discoverable") === "on";

    if (headline.length > 160)
      fieldErrors.headline = "Keep the headline under 160 characters.";
    if (location.length > 120)
      fieldErrors.location = "Keep the location under 120 characters.";
    if (Object.keys(fieldErrors).length > 0) return { status: "error", fieldErrors };

    const { error: profileUpdateError } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", user.id);

    if (profileUpdateError) {
      return { status: "error", message: "We could not save your name. Try again." };
    }

    const { error } = await supabase
      .from("candidate_profiles")
      .update({
        headline: headline === "" ? null : headline,
        location: location === "" ? null : location,
        is_discoverable: discoverable,
      })
      .eq("profile_id", user.id);

    if (error) {
      return { status: "error", message: "We could not save your details. Try again." };
    }

    redirect("/dashboard");
  }

  if (profile.role === "employer") {
    const jobTitle = String(formData.get("job_title") ?? "").trim();
    if (jobTitle.length > 120)
      fieldErrors.job_title = "Keep the job title under 120 characters.";
    if (Object.keys(fieldErrors).length > 0) return { status: "error", fieldErrors };

    const { error: profileUpdateError } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", user.id);

    if (profileUpdateError) {
      return { status: "error", message: "We could not save your name. Try again." };
    }

    const { error } = await supabase
      .from("employer_profiles")
      .update({ job_title: jobTitle === "" ? null : jobTitle })
      .eq("profile_id", user.id);

    if (error) {
      return { status: "error", message: "We could not save your details. Try again." };
    }

    redirect(dashboardPathFor("employer"));
  }

  // Admin accounts have no onboarding: the dashboard is the whole workspace.
  redirect(dashboardPathFor("admin"));
}

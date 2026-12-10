"use server";

import { revalidatePath } from "next/cache";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseCompanyForm } from "./validation";

/**
 * Saves the signed-in employer's own company profile (Ahmed Phase 2, task 2.1).
 *
 * The company id is read from `employer_profiles` on the server, never taken
 * from the form, and RLS on `companies` allows an employer to update only a
 * company they belong to. The verification guard is a database trigger, so this
 * action cannot grant a badge by sending an extra field: the parser drops it.
 */
export async function saveCompanyAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const authorization = await requireRoleForCurrentUser(["employer"]);
  if (!authorization.allowed) {
    if (authorization.reason === "unauthenticated") {
      return { status: "error", message: "Your session expired. Sign in again." };
    }
    if (authorization.reason === "unavailable") {
      return { status: "error", message: "We could not verify your account. Try again." };
    }
    return { status: "error", message: "You do not have access to this company." };
  }

  const { values, fieldErrors } = parseCompanyForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }

  const supabase = await createServerSupabase();
  const { data: employer, error: lookupError } = await supabase
    .from("employer_profiles")
    .select("company_id")
    .eq("profile_id", authorization.userId)
    .maybeSingle();

  if (lookupError) {
    return { status: "error", message: "We could not load your company. Try again." };
  }
  if (!employer?.company_id) {
    return { status: "error", message: "No company is linked to your account." };
  }

  const { error } = await supabase
    .from("companies")
    .update({
      name: values.name,
      description: values.description,
      website: values.website,
      size: values.size,
      location: values.location,
    })
    .eq("id", employer.company_id);

  if (error) {
    return { status: "error", message: "We could not save your company profile. Try again." };
  }

  revalidatePath("/employer/company");
  revalidatePath("/employer/dashboard");
  return { status: "notice", message: "Saved." };
}

"use server";

import { revalidatePath } from "next/cache";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { FormState } from "@/lib/forms";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  canRequestVerification,
  firstRow,
  parseVerificationForm,
  type EmployerVerificationStatus,
} from "./verification";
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
    return {
      status: "error",
      message: "We could not save your company profile. Try again.",
    };
  }

  revalidatePath("/employer/company");
  revalidatePath("/employer/dashboard");
  return { status: "notice", message: "Saved." };
}

/**
 * Submits the caller's company for verification (Ahmed Phase 2, task 2.3).
 *
 * Two writes, both already allowed by the live schema: a `company_verifications`
 * row recording who asked, and the `unverified`/`rejected` → `pending` change on
 * `companies` (which the database trigger permits). The badge can never be set
 * to `verified` here — that is an administrator decision. A company already
 * pending or verified gets a sentence, not a second request.
 */
export async function submitVerificationAction(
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

  const { notes, fieldErrors } = parseVerificationForm(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Check the highlighted field.", fieldErrors };
  }

  const supabase = await createServerSupabase();
  const { data: employer, error: lookupError } = await supabase
    .from("employer_profiles")
    .select("company_id, companies(verification_status)")
    .eq("profile_id", authorization.userId)
    .maybeSingle();

  if (lookupError) {
    return { status: "error", message: "We could not load your company. Try again." };
  }

  type StatusRow = { verification_status: EmployerVerificationStatus };
  const companyId = employer?.company_id ?? null;
  const company = firstRow(
    employer?.companies as unknown as StatusRow | StatusRow[] | null,
  );
  if (!companyId || !company) {
    return { status: "error", message: "No company is linked to your account." };
  }

  if (!canRequestVerification(company.verification_status)) {
    return {
      status: "notice",
      message:
        company.verification_status === "pending"
          ? "Your verification request is already pending."
          : "Your company is verified.",
    };
  }

  const { error: insertError } = await supabase.from("company_verifications").insert({
    company_id: companyId,
    submitted_by: authorization.userId,
    status: "pending",
    notes,
  });
  if (insertError) {
    return { status: "error", message: "We could not record your request. Try again." };
  }

  const { error: updateError } = await supabase
    .from("companies")
    .update({ verification_status: "pending" })
    .eq("id", companyId);
  if (updateError) {
    // The request row is already saved; do not pretend nothing happened.
    return {
      status: "error",
      message:
        "Your request was recorded, but its status could not be updated. Try again.",
    };
  }

  revalidatePath("/employer/company");
  revalidatePath("/employer/dashboard");
  return { status: "notice", message: "Verification request sent." };
}

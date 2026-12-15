"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import { createServerSupabase } from "@/lib/supabase/server";
import type { UserRole } from "@/types";
import type { VerificationStatus } from "@/lib/admin/companies-list";
import { MODERATION_LABEL, type ModerationStatus } from "@/lib/admin/jobs-list";
import { parseVerificationIntent, verificationOutcome } from "./companies";
import { moderationOutcome, parseModerationIntent } from "./jobs";
import { parseReportStatusIntent, reportStatusNotice } from "./reports";
import { decideSuspension, parseSuspensionIntent } from "./suspension";

/**
 * Suspends or restores an account from the admin panel.
 *
 * The role check runs against the database, not the rendered form, so a
 * hand-made request gets the same answer. The `profiles_audit_admin` trigger
 * writes the audit row itself whenever an administrator changes `is_suspended`,
 * which is why this action does not log anything of its own.
 */
export async function setSuspensionAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) {
    if (actor.reason === "unauthenticated") {
      return { status: "error", message: "Your session expired. Sign in again." };
    }
    return { status: "error", message: "Only an administrator can change an account." };
  }

  const intent = parseSuspensionIntent({
    id: formData.get("id"),
    action: formData.get("action"),
  });
  if (!intent.ok) return { status: "error", message: intent.message };

  const supabase = await createServerSupabase();
  const { data: target, error: readError } = await supabase
    .from("profiles")
    .select("id, role, is_suspended")
    .eq("id", intent.id)
    .maybeSingle();

  if (readError) {
    return { status: "error", message: "That account could not be read. Try again." };
  }
  if (!target) {
    return { status: "error", message: "That account no longer exists." };
  }

  const decision = decideSuspension({
    actorId: actor.userId,
    targetId: target.id,
    targetRole: target.role as UserRole,
    suspend: intent.suspend,
  });
  if (!decision.ok) return { status: "error", message: decision.message };

  if (target.is_suspended === intent.suspend) {
    return {
      status: "notice",
      message: intent.suspend
        ? "That account is already suspended."
        : "That account is already active.",
    };
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ is_suspended: intent.suspend })
    .eq("id", intent.id)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return {
      status: "error",
      message: intent.suspend
        ? "The account could not be suspended. Try again."
        : "The account could not be restored. Try again.",
    };
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");

  return {
    status: "notice",
    message: intent.suspend
      ? "Account suspended. Their next request is refused until it is restored."
      : "Account restored. They can use the workspace again.",
  };
}

/**
 * Verifies or rejects a company from the admin panel.
 *
 * The role check runs against the database, not the rendered form, so a
 * hand-made request gets the same answer. The guard trigger refuses the same
 * change from an employer, and the `companies_audit_admin` trigger writes the
 * audit row itself, which is why this action does not log anything of its own.
 */
export async function setCompanyVerificationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) {
    if (actor.reason === "unauthenticated") {
      return { status: "error", message: "Your session expired. Sign in again." };
    }
    return { status: "error", message: "Only an administrator can verify a company." };
  }

  const intent = parseVerificationIntent({
    id: formData.get("id"),
    decision: formData.get("decision"),
  });
  if (!intent.ok) return { status: "error", message: intent.message };

  const supabase = await createServerSupabase();
  const { data: company, error: readError } = await supabase
    .from("companies")
    .select("id, name, verification_status")
    .eq("id", intent.id)
    .maybeSingle();

  if (readError) {
    return { status: "error", message: "That company could not be read. Try again." };
  }
  if (!company) {
    return { status: "error", message: "That company no longer exists." };
  }

  const outcome = verificationOutcome(
    company.verification_status as VerificationStatus,
    intent.decision,
  );
  if (!outcome.changes) {
    return {
      status: "notice",
      message:
        intent.decision === "verify"
          ? `${company.name} is already verified.`
          : `${company.name} is already rejected.`,
    };
  }

  const { data: updated, error } = await supabase
    .from("companies")
    .update({ verification_status: outcome.status })
    .eq("id", intent.id)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return {
      status: "error",
      message:
        intent.decision === "verify"
          ? "The company could not be verified. Try again."
          : "The company could not be rejected. Try again.",
    };
  }

  // Keep a waiting submission in step with the decision. This is best effort:
  // the decision itself already stands, and the audit row is the trigger's.
  await supabase
    .from("company_verifications")
    .update({
      status: outcome.status,
      reviewed_by: actor.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("company_id", intent.id)
    .eq("status", "pending");

  revalidatePath("/admin/companies");
  revalidatePath("/admin");

  return {
    status: "notice",
    message:
      intent.decision === "verify"
        ? `${company.name} is now verified.`
        : `${company.name} was rejected.`,
  };
}

/**
 * Approves, flags or removes a job from the admin panel.
 *
 * Only `moderation_status` changes; the employer keeps their own job `status`,
 * so a removed listing can be published again once it is approved. The guard
 * trigger refuses the same column from an employer, and `jobs_audit_admin`
 * writes the audit row itself.
 */
export async function setJobModerationAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) {
    if (actor.reason === "unauthenticated") {
      return { status: "error", message: "Your session expired. Sign in again." };
    }
    return { status: "error", message: "Only an administrator can moderate a job." };
  }

  const intent = parseModerationIntent({
    id: formData.get("id"),
    decision: formData.get("decision"),
  });
  if (!intent.ok) return { status: "error", message: intent.message };

  const supabase = await createServerSupabase();
  const { data: job, error: readError } = await supabase
    .from("jobs")
    .select("id, title, moderation_status")
    .eq("id", intent.id)
    .maybeSingle();

  if (readError) {
    return { status: "error", message: "That job could not be read. Try again." };
  }
  if (!job) {
    return { status: "error", message: "That job no longer exists." };
  }

  const outcome = moderationOutcome(
    job.moderation_status as ModerationStatus,
    intent.decision,
  );
  if (!outcome.changes) {
    return {
      status: "notice",
      message: `${job.title} is already ${MODERATION_LABEL[outcome.status].toLowerCase()}.`,
    };
  }

  const { data: updated, error } = await supabase
    .from("jobs")
    .update({ moderation_status: outcome.status })
    .eq("id", intent.id)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return { status: "error", message: "The job could not be updated. Try again." };
  }

  revalidatePath("/admin/jobs");
  revalidatePath("/admin");

  return {
    status: "notice",
    message:
      intent.decision === "approve"
        ? `${job.title} is approved.`
        : intent.decision === "flag"
          ? `${job.title} is flagged and hidden from listings.`
          : `${job.title} was removed from listings.`,
  };
}

/**
 * Moves a report through the review states. The role check runs against the
 * database, so a hand-made request gets the same answer as the panel. The
 * database owns the rest: `reports_guard_update` refuses an employer and
 * refuses any column but `status`, stamps `resolved_by`/`resolved_at` when a
 * report is closed (and clears them when it reopens), and
 * `reports_audit_admin` writes the audit row. This action therefore logs
 * nothing of its own.
 */
export async function setReportStatusAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) {
    if (actor.reason === "unauthenticated") {
      return { status: "error", message: "Your session expired. Sign in again." };
    }
    return { status: "error", message: "Only an administrator can review a report." };
  }

  const intent = parseReportStatusIntent({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!intent.ok) return { status: "error", message: intent.message };

  const supabase = await createServerSupabase();

  // Read first so an already-made decision is answered honestly instead of
  // being written again, which would add a second audit row for no change.
  const { data: current, error: readError } = await supabase
    .from("reports")
    .select("id, status")
    .eq("id", intent.id)
    .maybeSingle();

  if (readError) {
    return { status: "error", message: "That report could not be read. Try again." };
  }
  if (!current) {
    return { status: "error", message: "That report no longer exists." };
  }
  if (current.status === intent.status) {
    return {
      status: "notice",
      message: `That report is already ${intent.status}.`,
    };
  }

  const { data: updated, error } = await supabase
    .from("reports")
    .update({ status: intent.status })
    .eq("id", intent.id)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return { status: "error", message: "The report could not be updated. Try again." };
  }

  revalidatePath("/admin/reports");
  revalidatePath("/admin/audit");
  revalidatePath("/admin");

  return { status: "notice", message: reportStatusNotice(intent.status) };
}

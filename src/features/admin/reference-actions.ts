"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { requireRoleForCurrentUser } from "@/lib/auth/roles";
import type { AuthorizationReason } from "@/lib/auth/roles";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  REFERENCE_KIND_LABEL,
  REFERENCE_TABLE,
  isReferenceKind,
  isUuid,
  parseReferenceForm,
  usageLabel,
  type ReferenceKind,
} from "./reference";

/**
 * Writes for the reference catalogue (industries, job categories, skills).
 *
 * The role check runs against the database, not the rendered form. Deletes are
 * guarded by a usage query first: the foreign keys cascade (`skills`) or null
 * out (`jobs.category_id`, `companies.industry_id`), so a hard delete would
 * silently strip real rows. The guard refuses instead, and the action re-checks
 * it so a stale page cannot get around it.
 */

type ReferencePayload = {
  name: string;
  slug?: string | null;
  category?: string | null;
};

function notAdmin(reason: AuthorizationReason): FormState {
  if (reason === "unauthenticated") {
    return { status: "error", message: "Your session expired. Sign in again." };
  }
  if (reason === "unavailable") {
    return { status: "error", message: "Your account could not be checked. Try again." };
  }
  return { status: "error", message: "Only an administrator can edit the catalogue." };
}

function duplicate(kind: ReferenceKind): FormState {
  return {
    status: "error",
    message: `That ${REFERENCE_KIND_LABEL[kind].toLowerCase()} name or slug is already in use.`,
  };
}

export async function createReferenceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) return notAdmin(actor.reason);

  const kind = formData.get("kind");
  if (!isReferenceKind(kind)) {
    return { status: "error", message: "Choose what to add." };
  }

  const parsed = parseReferenceForm(kind, {
    name: formData.get("name"),
    slug: formData.get("slug"),
    category: formData.get("category"),
  });
  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.message,
      fieldErrors: { [parsed.field]: parsed.message },
    };
  }

  const payload: ReferencePayload =
    kind === "skill"
      ? { name: parsed.value.name, category: parsed.value.category }
      : { name: parsed.value.name, slug: parsed.value.slug };

  const supabase = await createServerSupabase();
  const { error } = await supabase.from(REFERENCE_TABLE[kind]).insert(payload);

  if (error) {
    if (error.code === "23505") return duplicate(kind);
    return {
      status: "error",
      message: `The ${REFERENCE_KIND_LABEL[kind].toLowerCase()} could not be added. Try again.`,
    };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin");

  return {
    status: "notice",
    message: `${parsed.value.name} added to ${REFERENCE_KIND_LABEL[kind].toLowerCase()}s.`,
  };
}

export async function updateReferenceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) return notAdmin(actor.reason);

  const kind = formData.get("kind");
  const id = formData.get("id");
  if (!isReferenceKind(kind) || !isUuid(id)) {
    return { status: "error", message: "That entry could not be identified." };
  }

  // The slug is deliberately not edited: existing links keep working.
  const parsed = parseReferenceForm(kind, {
    name: formData.get("name"),
    category: formData.get("category"),
  });
  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.message,
      fieldErrors: { [parsed.field]: parsed.message },
    };
  }

  const payload: ReferencePayload =
    kind === "skill"
      ? { name: parsed.value.name, category: parsed.value.category }
      : { name: parsed.value.name };

  const supabase = await createServerSupabase();
  const { data: updated, error } = await supabase
    .from(REFERENCE_TABLE[kind])
    .update(payload)
    .eq("id", id)
    .select("id");

  if (error) {
    if (error.code === "23505") return duplicate(kind);
    return {
      status: "error",
      message: `The ${REFERENCE_KIND_LABEL[kind].toLowerCase()} could not be updated. Try again.`,
    };
  }
  if (!updated || updated.length === 0) {
    return {
      status: "error",
      message: `That ${REFERENCE_KIND_LABEL[kind].toLowerCase()} no longer exists.`,
    };
  }

  revalidatePath("/admin/categories");

  return { status: "notice", message: `${parsed.value.name} updated.` };
}

async function usageCount(kind: ReferenceKind, id: string): Promise<number | null> {
  const supabase = await createServerSupabase();

  if (kind === "industry") {
    const { count, error } = await supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .eq("industry_id", id);
    return error ? null : (count ?? 0);
  }

  if (kind === "job_category") {
    const { count, error } = await supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);
    return error ? null : (count ?? 0);
  }

  const [candidateSkills, jobSkills] = await Promise.all([
    supabase
      .from("candidate_skills")
      .select("id", { count: "exact", head: true })
      .eq("skill_id", id),
    supabase
      .from("job_skills")
      .select("id", { count: "exact", head: true })
      .eq("skill_id", id),
  ]);

  if (candidateSkills.error || jobSkills.error) return null;
  return (candidateSkills.count ?? 0) + (jobSkills.count ?? 0);
}

export async function deleteReferenceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requireRoleForCurrentUser(["admin"]);
  if (!actor.allowed) return notAdmin(actor.reason);

  const kind = formData.get("kind");
  const id = formData.get("id");
  if (!isReferenceKind(kind) || !isUuid(id)) {
    return { status: "error", message: "That entry could not be identified." };
  }

  const used = await usageCount(kind, id);
  if (used === null) {
    return { status: "error", message: "Its usage could not be checked. Try again." };
  }
  if (used > 0) {
    return {
      status: "error",
      message: `${usageLabel(kind, used)}. Reassign or remove those first.`,
    };
  }

  const supabase = await createServerSupabase();
  const { data: deleted, error } = await supabase
    .from(REFERENCE_TABLE[kind])
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    return {
      status: "error",
      message: `The ${REFERENCE_KIND_LABEL[kind].toLowerCase()} could not be removed. Try again.`,
    };
  }
  if (!deleted || deleted.length === 0) {
    return {
      status: "error",
      message: `That ${REFERENCE_KIND_LABEL[kind].toLowerCase()} no longer exists.`,
    };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin");

  return {
    status: "notice",
    message: `${REFERENCE_KIND_LABEL[kind]} removed.`,
  };
}

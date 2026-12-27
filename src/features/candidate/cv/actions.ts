"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/forms";
import { getCandidateSession } from "../session";
import {
  extractCvText,
  extensionFor,
  isCvMimeType,
  looksEmpty,
  MAX_CV_BYTES,
} from "./extract";
import { parseCvText, type ParsedCv } from "./parse";
import { aiDraftLabel, readCvWithAi } from "./ai";
import { mergeCvDrafts } from "./ai-draft";
import type { CvAnalysis, CvUploadState } from "./types";

function failed(message: string): CvUploadState {
  return { status: "error", message };
}

/**
 * Upload a CV, read its text, and store a deterministic draft (task 3.5).
 *
 * The file is private: it goes into the caller's own storage folder and the
 * `resumes` row is scoped to their candidate profile, both enforced by RLS.
 * Only the extracted draft is shown back; the raw text never leaves the server.
 */
export async function uploadCvAction(
  _previous: CvUploadState,
  formData: FormData,
): Promise<CvUploadState> {
  const context = await getCandidateSession();
  if (!context) return failed("Your session expired. Sign in again.");
  const { supabase, candidateId, userId } = context;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return failed("Choose a PDF or Word document first.");
  }
  if (!isCvMimeType(file.type)) return failed("Upload a PDF or Word (.docx) file.");
  if (file.size > MAX_CV_BYTES) return failed("Keep the file under 5 MB.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const path = `${userId}/${randomUUID()}.${extensionFor(file.type)}`;

  const { error: storageError } = await supabase.storage
    .from("resumes")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (storageError) return failed("We could not store that file. Try again.");

  let text: string;
  try {
    text = await extractCvText(bytes, file.type);
  } catch (error) {
    await supabase.storage.from("resumes").remove([path]);
    // Log the real cause: a generic message hides whether the file is
    // password-protected, malformed, or the reader could not load.
    console.error("CV extraction failed:", error);
    if (error instanceof Error && error.name === "PasswordException") {
      return failed(
        "This PDF is password-protected. Open it in a PDF reader, remove the password, and upload again.",
      );
    }
    return failed("We could not read that file. Try a different PDF or .docx.");
  }

  if (looksEmpty(text)) {
    await supabase.storage.from("resumes").remove([path]);
    return failed(
      "That file has no text layer, so there is nothing to read. Upload a PDF saved from a document, not a scan.",
    );
  }

  // Two readers, one draft: the AI pass understands headings and writes the
  // headline and summary; the deterministic pass fills anything the model left
  // out. When AI is off or unavailable this is simply the deterministic draft.
  const deterministic = parseCvText(text);
  const aiDraft = await readCvWithAi(text);
  const parsed = aiDraft ? mergeCvDrafts(aiDraft, deterministic) : deterministic;
  const preview = text.replace(/\s+/g, " ").trim().slice(0, 700);

  const { data: existing } = await supabase
    .from("resumes")
    .select("version, is_primary")
    .eq("candidate_profile_id", candidateId);

  const version =
    1 + (existing ?? []).reduce((max, row) => Math.max(max, Number(row.version ?? 0)), 0);

  const { data: resume, error: insertError } = await supabase
    .from("resumes")
    .insert({
      candidate_profile_id: candidateId,
      file_path: path,
      file_name: file.name,
      mime_type: file.type,
      file_size_bytes: file.size,
      version,
      is_primary: false,
    })
    .select("id, created_at")
    .single();

  if (insertError || !resume) {
    await supabase.storage.from("resumes").remove([path]);
    return failed("We could not save that CV. Try again.");
  }

  const { error: analysisError } = await supabase.from("resume_analyses").insert({
    resume_id: resume.id,
    provider: aiDraft ? "ai" : "deterministic",
    raw_extraction: {
      parsed,
      preview,
      model: aiDraft ? aiDraftLabel() : null,
    },
    status: "pending",
  });

  if (analysisError) return failed("The CV was saved but could not be analysed.");

  // The newest upload is the current CV, so the page and the review agree after
  // a reload. The old primary is demoted first: the partial unique index allows
  // only one, and two updates in the other order would break it.
  if ((existing ?? []).some((row) => row.is_primary === true)) {
    await supabase
      .from("resumes")
      .update({ is_primary: false })
      .eq("candidate_profile_id", candidateId)
      .eq("is_primary", true);
  }
  await supabase.from("resumes").update({ is_primary: true }).eq("id", resume.id);

  revalidatePath("/profile/cv");

  const analysis: CvAnalysis = {
    resumeId: resume.id,
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    createdAt: resume.created_at,
    status: "pending",
    provider: aiDraft ? "ai" : "deterministic",
    parsed,
    preview,
  };

  return { status: "analysed", analysis };
}

/**
 * Make one of the candidate's CVs the current one (task 4.6). The partial
 * unique index allows one primary per candidate, so the old primary is demoted
 * first; if the second update fails the old primary is restored.
 */
export async function setPrimaryCvAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const resumeId = String(formData.get("resume_id") ?? "").trim();
  if (!resumeId) return { status: "error", message: "Choose a CV first." };

  const { data: target } = await supabase
    .from("resumes")
    .select("id, is_primary")
    .eq("id", resumeId)
    .eq("candidate_profile_id", candidateId)
    .maybeSingle();
  if (!target) return { status: "error", message: "We could not find that CV." };
  if (target.is_primary) {
    return { status: "notice", message: "That CV is already your current one." };
  }

  const { data: oldPrimary } = await supabase
    .from("resumes")
    .select("id")
    .eq("candidate_profile_id", candidateId)
    .eq("is_primary", true)
    .maybeSingle();

  if (oldPrimary) {
    const { error: demoteError } = await supabase
      .from("resumes")
      .update({ is_primary: false })
      .eq("id", oldPrimary.id)
      .eq("candidate_profile_id", candidateId);
    if (demoteError) {
      return {
        status: "error",
        message: "We could not change your current CV. Try again.",
      };
    }
  }

  const { error: promoteError } = await supabase
    .from("resumes")
    .update({ is_primary: true })
    .eq("id", resumeId)
    .eq("candidate_profile_id", candidateId);

  if (promoteError) {
    if (oldPrimary) {
      await supabase
        .from("resumes")
        .update({ is_primary: true })
        .eq("id", oldPrimary.id)
        .eq("candidate_profile_id", candidateId);
    }
    return {
      status: "error",
      message: "We could not change your current CV. Try again.",
    };
  }

  revalidatePath("/profile/cv");
  return { status: "notice", message: "That CV is now your current one." };
}

/**
 * Remove one of the candidate's CVs and its private file (task 4.6). Deleting
 * the current CV promotes the newest remaining one first, so the candidate
 * never keeps CVs without a current one.
 */
export async function deleteCvAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId } = context;

  const resumeId = String(formData.get("resume_id") ?? "").trim();
  if (!resumeId) return { status: "error", message: "Choose a CV first." };

  const { data: target } = await supabase
    .from("resumes")
    .select("id, file_path, is_primary")
    .eq("id", resumeId)
    .eq("candidate_profile_id", candidateId)
    .maybeSingle();
  if (!target) return { status: "error", message: "We could not find that CV." };

  if (target.is_primary) {
    const { data: next } = await supabase
      .from("resumes")
      .select("id")
      .eq("candidate_profile_id", candidateId)
      .neq("id", resumeId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (next) {
      const { error: clearError } = await supabase
        .from("resumes")
        .update({ is_primary: false })
        .eq("id", resumeId)
        .eq("candidate_profile_id", candidateId);
      const promote = clearError
        ? { error: clearError }
        : await supabase
            .from("resumes")
            .update({ is_primary: true })
            .eq("id", next.id)
            .eq("candidate_profile_id", candidateId);
      if (promote.error) {
        return {
          status: "error",
          message: "We could not remove that CV. Try again.",
        };
      }
    }
  }

  const { error: deleteError } = await supabase
    .from("resumes")
    .delete()
    .eq("id", resumeId)
    .eq("candidate_profile_id", candidateId);
  if (deleteError) {
    return { status: "error", message: "We could not remove that CV. Try again." };
  }

  const { error: storageError } = await supabase.storage
    .from("resumes")
    .remove([String(target.file_path)]);
  if (storageError) {
    // The metadata row is gone, so the file is unreachable; log the orphan.
    console.error("CV file cleanup failed:", storageError);
  }

  revalidatePath("/profile/cv");
  return { status: "notice", message: "CV removed." };
}

/**
 * Copy the stored draft into the profile. Server-side truth: the draft is read
 * back from `resume_analyses`, never taken from the request, so a tampered form
 * cannot write arbitrary rows.
 */
export async function acceptCvDraftAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const context = await getCandidateSession();
  if (!context)
    return { status: "error", message: "Your session expired. Sign in again." };
  const { supabase, candidateId, userId } = context;

  const resumeId = String(formData.get("resume_id") ?? "").trim();
  if (!resumeId) return { status: "error", message: "Nothing to add." };

  const { data: resume } = await supabase
    .from("resumes")
    .select("id")
    .eq("id", resumeId)
    .eq("candidate_profile_id", candidateId)
    .maybeSingle();

  if (!resume) return { status: "error", message: "We could not find that CV." };

  const { data: analysis } = await supabase
    .from("resume_analyses")
    .select("id, raw_extraction")
    .eq("resume_id", resumeId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const parsed = (analysis?.raw_extraction as { parsed?: ParsedCv } | null)?.parsed;
  if (!analysis || !parsed) {
    return { status: "error", message: "There is no draft to add. Upload the CV again." };
  }

  const [
    { data: currentExperience },
    { data: currentEducation },
    { data: currentSkills },
    { data: catalogue },
    { data: candidate },
    { data: profileRow },
  ] = await Promise.all([
    supabase
      .from("work_experience")
      .select("job_title, company_name, start_date")
      .eq("candidate_profile_id", candidateId),
    supabase
      .from("education")
      .select("institution, degree, start_date")
      .eq("candidate_profile_id", candidateId),
    supabase
      .from("candidate_skills")
      .select("skill_id")
      .eq("candidate_profile_id", candidateId),
    supabase.from("skills").select("id, name"),
    supabase
      .from("candidate_profiles")
      .select("headline, summary")
      .eq("profile_id", userId)
      .maybeSingle(),
    supabase.from("profiles").select("phone").eq("id", userId).maybeSingle(),
  ]);

  const experienceKeys = new Set(
    (currentExperience ?? []).map((row) =>
      [
        String(row.job_title ?? "").toLowerCase(),
        String(row.company_name ?? "").toLowerCase(),
        String(row.start_date ?? ""),
      ].join("|"),
    ),
  );
  const educationKeys = new Set(
    (currentEducation ?? []).map((row) =>
      [
        String(row.institution ?? "").toLowerCase(),
        String(row.degree ?? "").toLowerCase(),
        String(row.start_date ?? ""),
      ].join("|"),
    ),
  );

  const experienceRows = parsed.experience
    .filter((item) => item.title.trim() && item.company.trim() && item.startDate)
    .filter(
      (item) =>
        !experienceKeys.has(
          [item.title.toLowerCase(), item.company.toLowerCase(), item.startDate].join(
            "|",
          ),
        ),
    )
    .map((item) => ({
      candidate_profile_id: candidateId,
      company_name: item.company.trim(),
      job_title: item.title.trim(),
      location: item.location,
      start_date: item.startDate as string,
      end_date:
        item.endDate && item.startDate && item.endDate >= item.startDate
          ? item.endDate
          : null,
      is_current: item.isCurrent,
    }));

  const educationRows = parsed.education
    .filter((item) => item.institution.trim())
    .filter(
      (item) =>
        !educationKeys.has(
          [
            item.institution.toLowerCase(),
            item.degree.toLowerCase(),
            String(item.startDate ?? ""),
          ].join("|"),
        ),
    )
    .map((item) => ({
      candidate_profile_id: candidateId,
      institution: item.institution.trim(),
      degree: item.degree.trim() || null,
      field_of_study: item.field,
      start_date: item.startDate,
      end_date:
        item.endDate && item.startDate && item.endDate >= item.startDate
          ? item.endDate
          : null,
      grade: item.grade,
    }));

  const normaliseSkill = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9+#]/g, "");
  const catalogueBySkill = new Map(
    (catalogue ?? []).map((row) => [normaliseSkill(String(row.name)), row.id as string]),
  );
  const existingSkillIds = new Set((currentSkills ?? []).map((row) => row.skill_id));
  const seenSkillIds = new Set<string>();
  const skillIdsToAdd: string[] = [];
  for (const raw of parsed.skills) {
    const name = String(raw ?? "").trim();
    if (!name) continue;
    const id = catalogueBySkill.get(normaliseSkill(name));
    if (!id || existingSkillIds.has(id) || seenSkillIds.has(id)) continue;
    seenSkillIds.add(id);
    skillIdsToAdd.push(id);
  }

  // The CV draft is the source of truth for the fields it contains: apply its
  // headline, summary, phone and skills, and add every missing role and
  // qualification. Existing rows are kept and duplicates are skipped.
  const currentHeadline = String(candidate?.headline ?? "").trim();
  const currentSummary = String(candidate?.summary ?? "").trim();
  const currentPhone = String(profileRow?.phone ?? "").trim();
  const parsedHeadline = String(parsed.headline ?? "").trim();
  const parsedSummary = String(parsed.summary ?? "").trim();
  const parsedPhone = String(parsed.phone ?? "").trim();

  const profileUpdate: { headline?: string; summary?: string } = {};
  if (parsedHeadline && parsedHeadline !== currentHeadline) {
    profileUpdate.headline = parsedHeadline;
  }
  if (parsedSummary && parsedSummary !== currentSummary) {
    profileUpdate.summary = parsedSummary;
  }
  const phoneChanged = Boolean(parsedPhone) && parsedPhone !== currentPhone;

  if (
    experienceRows.length === 0 &&
    educationRows.length === 0 &&
    skillIdsToAdd.length === 0 &&
    Object.keys(profileUpdate).length === 0 &&
    !phoneChanged
  ) {
    return {
      status: "notice",
      message: "Nothing new to add. Those entries are already on your profile.",
    };
  }

  if (experienceRows.length > 0) {
    const { error } = await supabase.from("work_experience").insert(experienceRows);
    if (error)
      return { status: "error", message: "We could not add the roles. Try again." };
  }

  if (educationRows.length > 0) {
    const { error } = await supabase.from("education").insert(educationRows);
    if (error)
      return { status: "error", message: "We could not add the education. Try again." };
  }

  if (skillIdsToAdd.length > 0) {
    const { error } = await supabase.from("candidate_skills").insert(
      skillIdsToAdd.map((skillId) => ({
        candidate_profile_id: candidateId,
        skill_id: skillId,
      })),
    );
    if (error)
      return { status: "error", message: "We could not add the skills. Try again." };
  }

  if (Object.keys(profileUpdate).length > 0) {
    const { error } = await supabase
      .from("candidate_profiles")
      .update(profileUpdate)
      .eq("profile_id", userId);

    if (error)
      return {
        status: "error",
        message: "We could not add the headline and summary. Try again.",
      };
  }

  if (phoneChanged) {
    const { error } = await supabase
      .from("profiles")
      .update({ phone: parsedPhone })
      .eq("id", userId);
    if (error)
      return {
        status: "error",
        message: "We could not add the phone number. Try again.",
      };
  }

  await supabase
    .from("resume_analyses")
    .update({
      status: "applied",
      reviewed_data: {
        experience: experienceRows.length,
        education: educationRows.length,
        skills: skillIdsToAdd.length,
        profile: Object.keys(profileUpdate),
        phone: phoneChanged,
      },
    })
    .eq("id", analysis.id);

  revalidatePath("/profile/cv");
  revalidatePath("/profile");
  revalidatePath("/profile/experience");
  revalidatePath("/profile/education");
  revalidatePath("/profile/skills");

  const parts = [
    experienceRows.length > 0
      ? `${experienceRows.length} role${experienceRows.length === 1 ? "" : "s"}`
      : null,
    educationRows.length > 0
      ? `${educationRows.length} qualification${educationRows.length === 1 ? "" : "s"}`
      : null,
    skillIdsToAdd.length > 0
      ? `${skillIdsToAdd.length} skill${skillIdsToAdd.length === 1 ? "" : "s"}`
      : null,
    profileUpdate.headline ? "a headline" : null,
    profileUpdate.summary ? "a summary" : null,
    phoneChanged ? "a phone number" : null,
  ].filter(Boolean);

  const added =
    parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];

  return { status: "notice", message: `Added ${added} to your profile.` };
}

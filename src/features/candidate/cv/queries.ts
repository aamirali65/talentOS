import { getCandidateSession } from "../session";
import type { ParsedCv } from "./parse";
import { EMPTY_CV, type CvAnalysis, type CvVersion } from "./types";

type StoredExtraction = { parsed?: ParsedCv; preview?: string };

/**
 * The candidate's current CV and its latest analysis. Server only; returns null
 * when there is no session or no upload yet, which the page treats as the empty
 * state rather than an error.
 */
export async function getLatestCvAnalysis(): Promise<CvAnalysis | null> {
  const context = await getCandidateSession();
  if (!context) return null;
  const { supabase, candidateId } = context;

  const { data: resume } = await supabase
    .from("resumes")
    .select("id, file_name, mime_type, file_size_bytes, created_at")
    .eq("candidate_profile_id", candidateId)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!resume) return null;

  const { data: analysis } = await supabase
    .from("resume_analyses")
    .select("raw_extraction, status, provider")
    .eq("resume_id", resume.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const extraction = (analysis?.raw_extraction ?? null) as StoredExtraction | null;

  return {
    resumeId: resume.id,
    fileName: resume.file_name,
    mimeType: resume.mime_type,
    sizeBytes: resume.file_size_bytes,
    createdAt: resume.created_at,
    status: (analysis?.status ?? "pending") as CvAnalysis["status"],
    provider: (analysis?.provider ?? "deterministic") as CvAnalysis["provider"],
    parsed: extraction?.parsed ?? EMPTY_CV,
    preview: extraction?.preview ?? "",
  };
}

/**
 * Every CV the caller has uploaded, newest version first (task 4.6). Owner
 * scoped by RLS as well as the filter; an empty list is the no-upload state.
 */
export async function getCvVersions(): Promise<CvVersion[]> {
  const context = await getCandidateSession();
  if (!context) return [];
  const { supabase, candidateId } = context;

  const { data } = await supabase
    .from("resumes")
    .select("id, version, file_name, mime_type, file_size_bytes, is_primary, created_at")
    .eq("candidate_profile_id", candidateId)
    .order("version", { ascending: false });

  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    version: Number(row.version),
    fileName: String(row.file_name),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.file_size_bytes),
    isPrimary: Boolean(row.is_primary),
    createdAt: String(row.created_at),
  }));
}

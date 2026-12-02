import type { ParsedCv } from "./parse";

/** Mirrors the database's `match_provider` enum. */
export type CvProvider = "deterministic" | "ai" | "hybrid";

export type CvAnalysis = {
  resumeId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  status: "pending" | "reviewed" | "applied" | "failed";
  provider: CvProvider;
  parsed: ParsedCv;
  preview: string;
};

export type CvUploadState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "analysed"; analysis: CvAnalysis };

export const EMPTY_CV: ParsedCv = {
  email: null,
  phone: null,
  headline: null,
  summary: null,
  experience: [],
  education: [],
  skills: [],
};

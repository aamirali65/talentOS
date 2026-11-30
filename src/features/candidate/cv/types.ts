import type { ParsedCv } from "./parse";

export type CvAnalysis = {
  resumeId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  status: "pending" | "reviewed" | "applied" | "failed";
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
  experience: [],
  education: [],
  skills: [],
};

/**
 * Job reports: the reasons a signed-in visitor can pick, and the statuses an
 * administrator reviews them under. The vocabulary is shared by the report form
 * and the admin queue so the two can never drift apart.
 *
 * The `reports` table is free-text on purpose (`reason`, `status`), so every
 * reader here falls back to the stored value instead of guessing a label.
 */

export const REPORT_REASONS = [
  "misleading",
  "discriminatory",
  "scam",
  "duplicate",
  "spam",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  misleading: "Misleading or false information",
  discriminatory: "Discriminatory or offensive content",
  scam: "Scam or fraud",
  duplicate: "Duplicate posting",
  spam: "Spam",
  other: "Something else",
};

export const REPORT_STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  open: "Open",
  reviewing: "Reviewing",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

export const REPORT_ENTITY_LABEL: Record<string, string> = {
  job: "Job",
  profile: "Account",
  company: "Company",
  application: "Application",
};

export const REPORT_DETAILS_MAX = 1000;

export function isReportReason(value: unknown): value is ReportReason {
  return (
    typeof value === "string" && (REPORT_REASONS as readonly string[]).includes(value)
  );
}

export function reasonLabel(code: string): string {
  return isReportReason(code) ? REPORT_REASON_LABEL[code] : code;
}

export function statusLabel(code: string): string {
  return (REPORT_STATUSES as readonly string[]).includes(code)
    ? REPORT_STATUS_LABEL[code as ReportStatus]
    : code;
}

export type ParsedReport = {
  reason: ReportReason;
  /** Trimmed free text, or null when the reporter left it blank. */
  details: string | null;
};

export type ParseReportResult =
  | { ok: true; value: ParsedReport }
  | { ok: false; field: "reason" | "details"; message: string };

/**
 * Validate the report form. "Something else" is the only reason that must be
 * explained, because a bare "other" tells a reviewer nothing.
 */
export function parseReportForm(raw: {
  reason?: unknown;
  details?: unknown;
}): ParseReportResult {
  const reason = raw.reason;

  if (!isReportReason(reason)) {
    return {
      ok: false,
      field: "reason",
      message: "Choose why you are reporting this job.",
    };
  }

  const details =
    typeof raw.details === "string" ? raw.details.trim().replace(/\s+\n/g, "\n") : "";

  if (reason === "other" && details.length < 10) {
    return {
      ok: false,
      field: "details",
      message: "Say what is wrong in at least ten characters.",
    };
  }

  if (details.length > REPORT_DETAILS_MAX) {
    return {
      ok: false,
      field: "details",
      message: `Keep the details to ${REPORT_DETAILS_MAX} characters or fewer.`,
    };
  }

  return { ok: true, value: { reason, details: details || null } };
}

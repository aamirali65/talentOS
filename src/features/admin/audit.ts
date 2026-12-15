import { firstValue, listHref, normaliseQuery } from "@/lib/admin/list-params";

/**
 * The audit log: the actions the database itself records, and a plain sentence
 * for each. The log is written by triggers, not by the interface, so this
 * module only reads and describes; it never invents an action the database did
 * not store.
 */

export const AUDIT_ENTITY_TYPES = [
  "profile",
  "company",
  "job",
  "application",
  "report",
] as const;
export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];
export type AuditEntityFilter = AuditEntityType | "all";

export const AUDIT_ENTITY_LABEL: Record<AuditEntityType, string> = {
  profile: "Account",
  company: "Company",
  job: "Job",
  application: "Application",
  report: "Report",
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  "profile.privileged_update": "Account privilege change",
  "company.verification_changed": "Company verification",
  "job.moderation_changed": "Job moderation",
  "application.status_changed": "Application status",
  "report.status_changed": "Report status",
};

export const AUDIT_UNKNOWN_ACTION = "Other action";

export type AuditListParams = {
  q: string;
  entity: AuditEntityFilter;
  page: number;
};

export type RawAuditListParams = {
  q?: string | string[];
  entity?: string | string[];
  page?: string | string[];
};

export function parseAuditListParams(raw: RawAuditListParams): AuditListParams {
  const entity = firstValue(raw.entity);
  const page = Number.parseInt(firstValue(raw.page), 10);

  return {
    q: normaliseQuery(firstValue(raw.q)),
    entity: (AUDIT_ENTITY_TYPES as readonly string[]).includes(entity)
      ? (entity as AuditEntityType)
      : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function auditHref(params: Partial<AuditListParams>): string {
  return listHref("/admin/audit", {
    q: params.q,
    filter: {
      name: "entity",
      value: params.entity && params.entity !== "all" ? params.entity : null,
    },
    page: params.page,
  });
}

/** A stored enum value as a reader sees it: `under_review` → "under review". */
export function humaniseValue(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "an unknown value";
  return value.trim().replace(/_/g, " ");
}

/**
 * One plain sentence per stored action. These are the five actions the
 * database triggers write today (the last two arrived with the application
 * audit and report resolution migrations); anything else is described honestly
 * rather than guessed.
 */
export function describeAudit(action: string, metadata: unknown): string {
  const data =
    metadata && typeof metadata === "object" && !Array.isArray(metadata)
      ? (metadata as Record<string, unknown>)
      : {};

  switch (action) {
    case "profile.privileged_update": {
      const parts: string[] = [];

      if (
        typeof data.role_from === "string" &&
        typeof data.role_to === "string" &&
        data.role_from !== data.role_to
      ) {
        parts.push(
          `Role changed from ${humaniseValue(data.role_from)} to ${humaniseValue(data.role_to)}.`,
        );
      }

      if (
        typeof data.suspended_from === "boolean" &&
        typeof data.suspended_to === "boolean" &&
        data.suspended_from !== data.suspended_to
      ) {
        parts.push(data.suspended_to ? "Account suspended." : "Account restored.");
      }

      return parts.length > 0 ? parts.join(" ") : "Account privileges reviewed.";
    }

    case "company.verification_changed":
      return `Verification changed from ${humaniseValue(data.from)} to ${humaniseValue(data.to)}.`;

    case "job.moderation_changed":
      return `Moderation changed from ${humaniseValue(data.from)} to ${humaniseValue(data.to)}.`;

    case "application.status_changed":
      return `Application moved from ${humaniseValue(data.from)} to ${humaniseValue(data.to)}.`;

    case "report.status_changed":
      return `Report status changed from ${humaniseValue(data.from)} to ${humaniseValue(data.to)}.`;

    default:
      return "Recorded by the platform. No readable summary exists for this action yet.";
  }
}

/** The shorter form of a uuid for a table cell, or null when there is none. */
export function shortEntityId(id: string | null): string | null {
  if (!id) return null;
  return id.slice(0, 8);
}

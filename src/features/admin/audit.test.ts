import { describe, expect, it } from "vitest";
import {
  auditHref,
  describeAudit,
  humaniseValue,
  parseAuditListParams,
  shortEntityId,
} from "./audit";

describe("parseAuditListParams", () => {
  it("defaults to every entity on page one", () => {
    expect(parseAuditListParams({})).toEqual({ q: "", entity: "all", page: 1 });
  });

  it("keeps a known entity and rejects an unknown one", () => {
    expect(parseAuditListParams({ entity: "job" }).entity).toBe("job");
    expect(parseAuditListParams({ entity: "payroll" }).entity).toBe("all");
  });

  it("clamps the page to a positive integer", () => {
    expect(parseAuditListParams({ page: "-4" }).page).toBe(1);
    expect(parseAuditListParams({ page: "3" }).page).toBe(3);
    expect(parseAuditListParams({ page: "2.9" }).page).toBe(2);
  });

  it("normalises the search term", () => {
    expect(parseAuditListParams({ q: "  Job   moderation " }).q).toBe("Job moderation");
  });
});

describe("auditHref", () => {
  it("omits the default entity and page", () => {
    expect(auditHref({ entity: "all", page: 1 })).toBe("/admin/audit");
  });

  it("carries a real filter and page", () => {
    expect(auditHref({ entity: "company", page: 2 })).toBe(
      "/admin/audit?entity=company&page=2",
    );
  });
});

describe("humaniseValue", () => {
  it("turns a stored enum into words", () => {
    expect(humaniseValue("under_review")).toBe("under review");
  });

  it("never renders an empty or non-string value as a blank", () => {
    expect(humaniseValue("")).toBe("an unknown value");
    expect(humaniseValue(null)).toBe("an unknown value");
    expect(humaniseValue(3)).toBe("an unknown value");
  });
});

describe("describeAudit", () => {
  it("describes a role change", () => {
    expect(
      describeAudit("profile.privileged_update", {
        role_from: "candidate",
        role_to: "admin",
      }),
    ).toBe("Role changed from candidate to admin.");
  });

  it("describes a suspension and a restoration", () => {
    expect(
      describeAudit("profile.privileged_update", {
        suspended_from: false,
        suspended_to: true,
      }),
    ).toBe("Account suspended.");

    expect(
      describeAudit("profile.privileged_update", {
        suspended_from: true,
        suspended_to: false,
      }),
    ).toBe("Account restored.");
  });

  it("joins a role change and a suspension", () => {
    expect(
      describeAudit("profile.privileged_update", {
        role_from: "candidate",
        role_to: "employer",
        suspended_from: false,
        suspended_to: true,
      }),
    ).toBe("Role changed from candidate to employer. Account suspended.");
  });

  it("does not claim a change that metadata shows did not happen", () => {
    expect(
      describeAudit("profile.privileged_update", {
        role_from: "candidate",
        role_to: "candidate",
        suspended_from: false,
        suspended_to: false,
      }),
    ).toBe("Account privileges reviewed.");
  });

  it("describes company verification and job moderation", () => {
    expect(
      describeAudit("company.verification_changed", {
        from: "pending",
        to: "verified",
      }),
    ).toBe("Verification changed from pending to verified.");

    expect(
      describeAudit("job.moderation_changed", { from: "pending", to: "flagged" }),
    ).toBe("Moderation changed from pending to flagged.");
  });

  it("describes the application and report actions the new triggers write", () => {
    expect(
      describeAudit("application.status_changed", {
        from: "submitted",
        to: "under_review",
      }),
    ).toBe("Application moved from submitted to under review.");

    expect(describeAudit("report.status_changed", { from: "open", to: "resolved" })).toBe(
      "Report status changed from open to resolved.",
    );
  });

  it("accepts the application and report entity filters", () => {
    expect(parseAuditListParams({ entity: "application" }).entity).toBe("application");
    expect(parseAuditListParams({ entity: "report" }).entity).toBe("report");
  });

  it("is honest about an action it has no summary for", () => {
    expect(describeAudit("future.action", {})).toBe(
      "Recorded by the platform. No readable summary exists for this action yet.",
    );
  });

  it("survives metadata that is not an object", () => {
    expect(describeAudit("job.moderation_changed", null)).toBe(
      "Moderation changed from an unknown value to an unknown value.",
    );
  });
});

describe("shortEntityId", () => {
  it("keeps eight characters and passes null through", () => {
    expect(shortEntityId("12345678-90ab-cdef-1234-567890abcdef")).toBe("12345678");
    expect(shortEntityId(null)).toBeNull();
  });
});

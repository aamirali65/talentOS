import { describe, expect, it } from "vitest";
import {
  APPLICATION_STAGES,
  applicationStageCounts,
  jobBoardMix,
  signupTrend,
  topEmployers,
  topJobsByApplications,
  type RawApplication,
  type RawCompanyRow,
  type RawJobRow,
  type RawProfileSignup,
} from "./analytics";

function app(overrides: Partial<RawApplication> = {}): RawApplication {
  return {
    id: "a1",
    job_id: "j1",
    status: "submitted",
    submitted_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

function job(overrides: Partial<RawJobRow> = {}): RawJobRow {
  return {
    id: "j1",
    title: "Alpha Published Role",
    company_id: "c1",
    status: "published",
    moderation_status: "approved",
    ...overrides,
  };
}

function company(overrides: Partial<RawCompanyRow> = {}): RawCompanyRow {
  return { id: "c1", name: "Alpha Test Co", ...overrides };
}

describe("applicationStageCounts", () => {
  it("keeps every stage in order and counts what is present", () => {
    const counts = applicationStageCounts([
      app({ status: "submitted" }),
      app({ status: "submitted" }),
      app({ status: "shortlisted" }),
      app({ status: "hired" }),
    ]);
    expect(counts.map((c) => c.stage)).toEqual([...APPLICATION_STAGES]);
    const byStage = new Map(counts.map((c) => [c.stage, c.count]));
    expect(byStage.get("submitted")).toBe(2);
    expect(byStage.get("shortlisted")).toBe(1);
    expect(byStage.get("hired")).toBe(1);
    expect(byStage.get("rejected")).toBe(0);
  });

  it("labels the known stages and keeps the funnel complete", () => {
    const counts = applicationStageCounts([]);
    expect(counts.every((c) => c.count === 0)).toBe(true);
    const label = new Map(counts.map((c) => [c.stage, c.label]));
    expect(label.get("under_review")).toBe("Under review");
    expect(label.get("interview")).toBe("In interview");
  });

  it("appends an unknown stored value instead of dropping it", () => {
    const counts = applicationStageCounts([
      app({ status: "submitted" }),
      app({ status: "on_hold" }),
    ]);
    const last = counts[counts.length - 1];
    expect(last.stage).toBe("on_hold");
    expect(last.label).toBe("on hold");
    expect(last.count).toBe(1);
    expect(counts.length).toBe(APPLICATION_STAGES.length + 1);
  });
});

describe("signupTrend", () => {
  const now = new Date(Date.UTC(2026, 11, 1)); // Dec 2026
  const rows: RawProfileSignup[] = [
    { role: "candidate", created_at: "2026-09-15T00:00:00Z" },
    { role: "candidate", created_at: "2026-09-20T00:00:00Z" },
    { role: "employer", created_at: "2026-11-02T00:00:00Z" },
    { role: "candidate", created_at: "2026-12-01T00:00:00Z" },
  ];

  it("buckets the trailing months and counts signups per role", () => {
    const trend = signupTrend(rows, now);
    // Trailing six months ending Dec 2026: Jul, Aug, Sep, Oct, Nov, Dec.
    expect(trend.map((b) => b.total)).toEqual([0, 0, 2, 0, 1, 1]);
    const sep = trend[2];
    expect(sep.label).toBe("Sep 2026");
    expect(sep.byRole.candidate).toBe(2);
    expect(sep.byRole.employer).toBeUndefined();
    const nov = trend[4];
    expect(nov.label).toBe("Nov 2026");
    expect(nov.byRole.employer).toBe(1);
  });

  it("ignores signups older than the window and keeps zero buckets", () => {
    const withOld = [...rows, { role: "candidate", created_at: "2026-01-01T00:00:00Z" }];
    const trend = signupTrend(withOld, now);
    expect(trend.reduce((n, b) => n + b.total, 0)).toBe(4);
  });

  it("labels the current month", () => {
    const trend = signupTrend(rows, now);
    expect(trend[trend.length - 1].label).toBe("Dec 2026");
  });
});

describe("topEmployers", () => {
  const companies = [company(), { id: "c2", name: "Beta Test Co" }];
  const jobs = [
    job(),
    job({ id: "j2", company_id: "c1" }),
    job({ id: "j3", company_id: "c2", status: "draft" }),
  ];

  it("ranks by job count, then stable name order, and caps at limit", () => {
    const top = topEmployers(companies, jobs, 1);
    expect(top).toEqual([{ company: "Alpha Test Co", jobs: 2, published: 2 }]);
  });

  it("counts published separately from closed jobs", () => {
    const all = topEmployers(companies, jobs, 5);
    expect(all).toHaveLength(2);
    expect(all[0]).toEqual({ company: "Alpha Test Co", jobs: 2, published: 2 });
    expect(all[1]).toEqual({ company: "Beta Test Co", jobs: 1, published: 0 });
  });

  it("reports a company id with no company row as unknown", () => {
    const top = topEmployers([], [job()], 5);
    expect(top).toEqual([{ company: "Unknown employer", jobs: 1, published: 1 }]);
  });
});

describe("topJobsByApplications", () => {
  const companies = [company()];
  const jobs = [job(), job({ id: "j2", title: "Alpha Draft Role", status: "draft" })];
  const apps = [
    app({ job_id: "j1" }),
    app({ id: "a2", job_id: "j1" }),
    app({ id: "a3", job_id: "j2" }),
  ];

  it("ranks jobs by application count and resolves the company", () => {
    const top = topJobsByApplications(jobs, apps, companies);
    expect(top).toEqual([
      {
        title: "Alpha Published Role",
        company: "Alpha Test Co",
        applications: 2,
        open: true,
      },
      {
        title: "Alpha Draft Role",
        company: "Alpha Test Co",
        applications: 1,
        open: false,
      },
    ]);
  });

  it("omits jobs with no applications", () => {
    const top = topJobsByApplications(jobs, [app({ job_id: "j2" })], companies);
    expect(top).toHaveLength(1);
    expect(top[0].title).toBe("Alpha Draft Role");
  });

  it("returns an empty list when nothing has been applied to", () => {
    expect(topJobsByApplications(jobs, [], companies)).toEqual([]);
  });
});

describe("jobBoardMix", () => {
  it("separates pending moderation from live and closed board states", () => {
    const mix = jobBoardMix([
      job(),
      job({ id: "j2", moderation_status: "pending" }),
      job({ id: "j3", status: "closed" }),
      job({ id: "j4", status: "archived", moderation_status: "pending" }),
    ]);
    expect(mix).toEqual({ pending: 2, live: 2, closedOrArchived: 2 });
  });

  it("is all zeros for an empty board", () => {
    expect(jobBoardMix([])).toEqual({ pending: 0, live: 0, closedOrArchived: 0 });
  });
});

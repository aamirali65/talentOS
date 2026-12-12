import { describe, expect, it } from "vitest";
import {
  countUnread,
  safeHref,
  toNotificationView,
  toNotificationViews,
  type NotificationRecord,
  type NotificationView,
} from "./inbox";

const record = (overrides: Partial<NotificationRecord> = {}): NotificationRecord => ({
  id: "11111111-1111-4111-8111-111111111111",
  type: "application.status",
  title: "Application update",
  body: "Your application for Alpha Published Role is now shortlisted.",
  link: "/applications",
  read_at: null,
  created_at: "2026-12-09T10:00:00.000Z",
  ...overrides,
});

const view = (overrides: Partial<NotificationView> = {}): NotificationView => ({
  id: "11111111-1111-4111-8111-111111111111",
  type: "application.status",
  title: "Application update",
  body: null,
  href: "/applications",
  createdAt: "2026-12-09T10:00:00.000Z",
  unread: true,
  ...overrides,
});

describe("safeHref", () => {
  it("keeps an in-app path, including its query string", () => {
    expect(safeHref("/applications")).toBe("/applications");
    expect(safeHref("/jobs/abc?tab=detail")).toBe("/jobs/abc?tab=detail");
  });

  it("trims surrounding whitespace before deciding", () => {
    expect(safeHref("  /notifications  ")).toBe("/notifications");
  });

  it("refuses anything that could leave the platform", () => {
    expect(safeHref("https://example.com")).toBeNull();
    expect(safeHref("//example.com/path")).toBeNull();
    expect(safeHref("/\\\\example.com")).toBeNull();
  });

  it("refuses a scripting scheme and raw whitespace", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,hello")).toBeNull();
    expect(safeHref("/applications?x=1 2")).toBeNull();
  });

  it("treats a missing or empty link as no link", () => {
    expect(safeHref(null)).toBeNull();
    expect(safeHref(undefined)).toBeNull();
    expect(safeHref("")).toBeNull();
    expect(safeHref("   ")).toBeNull();
  });
});

describe("toNotificationView", () => {
  it("marks a row unread until it has a read timestamp", () => {
    expect(toNotificationView(record()).unread).toBe(true);
    expect(
      toNotificationView(record({ read_at: "2026-12-09T11:00:00.000Z" })).unread,
    ).toBe(false);
  });

  it("carries the stored copy through and drops an unsafe link", () => {
    const unsafe = toNotificationView(record({ link: "javascript:alert(1)" }));
    expect(unsafe.title).toBe("Application update");
    expect(unsafe.body).toContain("Alpha Published Role");
    expect(unsafe.href).toBeNull();
  });

  it("keeps the database order, which the query asks for newest first", () => {
    const rows = toNotificationViews([
      record({ id: "a", created_at: "2026-12-09T10:00:00.000Z" }),
      record({ id: "b", created_at: "2026-12-08T10:00:00.000Z" }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
  });
});

describe("countUnread", () => {
  it("counts only rows without a read timestamp", () => {
    expect(countUnread([])).toBe(0);
    expect(countUnread([view(), view({ unread: false })])).toBe(1);
    expect(countUnread([view(), view({ id: "b" })])).toBe(2);
  });
});

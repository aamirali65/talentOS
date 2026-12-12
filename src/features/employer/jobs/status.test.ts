import { describe, expect, it } from "vitest";
import { canTransition, nextStatuses } from "./status";

describe("job status transitions", () => {
  it("lets a draft be published or archived", () => {
    expect(nextStatuses("draft")).toEqual(["published", "archived"]);
  });

  it("lets a published job be closed or archived", () => {
    expect(nextStatuses("published")).toEqual(["closed", "archived"]);
  });

  it("lets a closed job only be archived", () => {
    expect(nextStatuses("closed")).toEqual(["archived"]);
  });

  it("treats archived as terminal", () => {
    expect(nextStatuses("archived")).toEqual([]);
    expect(canTransition("archived", "published")).toBe(false);
  });

  it("refuses to skip stages or go backwards", () => {
    expect(canTransition("draft", "closed")).toBe(false);
    expect(canTransition("published", "draft")).toBe(false);
    expect(canTransition("closed", "published")).toBe(false);
    expect(canTransition("published", "published")).toBe(false);
  });

  it("accepts the declared moves", () => {
    expect(canTransition("draft", "published")).toBe(true);
    expect(canTransition("published", "closed")).toBe(true);
    expect(canTransition("published", "archived")).toBe(true);
  });
});

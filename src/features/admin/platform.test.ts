import { describe, expect, it } from "vitest";
import { CRITERION_WEIGHTS } from "@/lib/matching/score";
import {
  formatBytes,
  groupDigits,
  mimeLabel,
  weightRows,
  type WeightRow,
} from "./platform";

describe("weightRows", () => {
  it("reads the matcher's own weights so the page cannot drift from it", () => {
    const rows = weightRows(CRITERION_WEIGHTS);

    expect(rows.map((row: WeightRow) => row.criterion)).toEqual([
      "required_skills",
      "preferred_skills",
      "experience",
      "education",
      "location",
      "work_arrangement",
    ]);
    expect(rows.map((row) => row.percent)).toEqual([35, 15, 25, 5, 10, 10]);
  });

  it("sums to 100 per cent across the criteria it shows", () => {
    const total = weightRows(CRITERION_WEIGHTS).reduce(
      (sum, row) => sum + row.percent,
      0,
    );
    expect(total).toBe(100);
  });

  it("leaves out a reserved criterion worth zero instead of printing 0%", () => {
    const rows = weightRows(CRITERION_WEIGHTS);
    expect(rows.some((row) => row.criterion === "preferences")).toBe(false);
    expect(rows).toHaveLength(6);
  });

  it("drops a criterion the caller zeroes and keeps the rest in order", () => {
    const rows = weightRows({ ...CRITERION_WEIGHTS, location: 0 });
    expect(rows.map((row) => row.criterion)).not.toContain("location");
    expect(rows.map((row) => row.criterion)).toContain("work_arrangement");
  });

  it("labels every row", () => {
    for (const row of weightRows(CRITERION_WEIGHTS)) {
      expect(row.label.length).toBeGreaterThan(0);
    }
  });
});

describe("formatBytes", () => {
  it("states the CV cap in binary units", () => {
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MiB");
  });

  it("handles bytes and kibibytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024)).toBe("1 KiB");
    expect(formatBytes(1536)).toBe("1.5 KiB");
  });

  it("refuses a value it cannot state honestly", () => {
    expect(formatBytes(-1)).toBe("unknown");
    expect(formatBytes(Number.NaN)).toBe("unknown");
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe("unknown");
  });
});

describe("groupDigits", () => {
  it("groups thousands without depending on the server locale", () => {
    expect(groupDigits(5_242_880)).toBe("5,242,880");
    expect(groupDigits(999)).toBe("999");
    expect(groupDigits(0)).toBe("0");
  });
});

describe("mimeLabel", () => {
  it("names the two accepted CV types", () => {
    expect(mimeLabel("application/pdf")).toBe("PDF");
    expect(
      mimeLabel(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    ).toBe("Word (.docx)");
  });

  it("shows an unknown type as stored rather than guessing", () => {
    expect(mimeLabel("text/plain")).toBe("text/plain");
  });
});

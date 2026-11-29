import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("joins class names", () => {
    expect(cn("flex", "items-center")).toContain("flex");
    expect(cn("flex", "items-center")).toContain("items-center");
  });
});

import { describe, expect, it } from "vitest";
import { providerNotice } from "./presentation";

describe("providerNotice", () => {
  it("names deterministic scoring when no provider is configured", () => {
    expect(providerNotice("none", "deterministic")).toBe(
      "Scores are deterministic. No AI provider is configured.",
    );
  });

  it("says the provider failed rather than pretending AI scored", () => {
    expect(providerNotice("openai", "deterministic")).toBe(
      "The AI provider is unavailable. These are deterministic scores.",
    );
  });

  it("names an AI result when one exists", () => {
    expect(providerNotice("openai", "ai")).toBe(
      "The ranking was produced with an AI provider.",
    );
  });
});

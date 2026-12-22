import { describe, expect, it } from "vitest";
import { parseInterviewForm } from "./validation";

const NOW = new Date("2026-12-11T10:00:00Z");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const VALID = {
  scheduled_at: "2026-12-15T14:30",
  duration_minutes: "45",
  mode: "video",
  meeting_url: "https://meet.example.com/room",
};

describe("parseInterviewForm", () => {
  it("normalises a valid interview", () => {
    const { values, fieldErrors } = parseInterviewForm(form(VALID), NOW);
    expect(fieldErrors).toEqual({});
    expect(values).toEqual({
      scheduledAt: new Date("2026-12-15T14:30").toISOString(),
      durationMinutes: 45,
      mode: "video",
      location: null,
      meetingUrl: "https://meet.example.com/room",
      notes: null,
    });
  });

  it("requires a future date", () => {
    expect(parseInterviewForm(form({}), NOW).fieldErrors.scheduled_at).toBe(
      "Choose a date and time.",
    );
    expect(
      parseInterviewForm(form({ ...VALID, scheduled_at: "2026-12-10T10:00" }), NOW)
        .fieldErrors.scheduled_at,
    ).toBe("Choose a time in the future.");
  });

  it("bounds duration and validates the mode", () => {
    const { fieldErrors } = parseInterviewForm(
      form({ ...VALID, duration_minutes: "10", mode: "carrier-pigeon" }),
      NOW,
    );
    expect(fieldErrors.duration_minutes).toBe(
      "Use a whole number of minutes from 15 to 480.",
    );
    expect(fieldErrors.mode).toBe("Choose one of the listed modes.");
  });

  it("rejects a meeting link that is not a full http address", () => {
    expect(
      parseInterviewForm(form({ ...VALID, meeting_url: "meet.example.com" }), NOW)
        .fieldErrors.meeting_url,
    ).toBe("Use a full address starting with http or https.");
  });
});

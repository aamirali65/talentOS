import type { ParsedCv, ParsedEducation, ParsedExperience } from "./parse";

/**
 * The AI draft is untrusted input: it arrives as JSON from a model and is
 * written into the same shape the deterministic parser produces. Everything
 * here is pure and testable, and every field is clamped, required where the
 * profile requires it, and dropped when it does not make sense - a model must
 * not be able to write a 10 000-character headline or a role with no employer.
 *
 * Protected attributes are never part of this shape, so even a compliant-with-
 * the-prompt failure cannot reach the profile through it.
 */

const MAX_EXPERIENCE = 20;
const MAX_EDUCATION = 10;
const MAX_SKILLS = 50;
const MAX_SKILL_LENGTH = 60;
const MIN_SUMMARY = 20;
const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Collapse whitespace, trim, cap at `max`, preferring a word boundary. */
function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  if (cleaned.length <= max) return cleaned;
  const cut = cleaned.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim();
}

/** `2021-03`, `2021-03-01` and `2021-3` all become the stored month start. */
function month(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const index = Number(match[2]);
  if (year < 1950 || year > 2100 || index < 1 || index > 12) return null;
  return `${match[1]}-${String(index).padStart(2, "0")}-01`;
}

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

function toExperience(value: unknown): ParsedExperience | null {
  const item = record(value);
  if (!item) return null;

  const title = text(item.title, 120);
  const company = text(item.company, 120);
  if (!title || !company) return null;

  const startDate = month(item.startDate);
  const isCurrent = item.isCurrent === true;
  const end = isCurrent ? null : month(item.endDate);

  return {
    title,
    company,
    location: text(item.location, 120),
    startDate,
    endDate: end && startDate && end >= startDate ? end : null,
    isCurrent,
  };
}

function toEducation(value: unknown): ParsedEducation | null {
  const item = record(value);
  if (!item) return null;

  const institution = text(item.institution, 160);
  if (!institution) return null;

  const startDate = month(item.startDate);
  const end = month(item.endDate);

  return {
    institution,
    degree: text(item.degree, 160) ?? "",
    field: text(item.field, 120),
    startDate,
    endDate: end && startDate && end >= startDate ? end : null,
    grade: text(item.grade, 60),
  };
}

function toSkills(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const skills: string[] = [];

  for (const entry of value) {
    const skill = text(entry, MAX_SKILL_LENGTH);
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
    if (skills.length >= MAX_SKILLS) break;
  }

  return skills;
}

function toList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/**
 * Turns the raw model output into a `ParsedCv`, or `null` when there is nothing
 * usable. A phone number without seven digits, an email that does not look like
 * one, and a summary that is one word are all treated as absent rather than
 * written to a profile.
 */
export function normaliseAiCv(value: unknown): ParsedCv | null {
  const root = record(value);
  if (!root) return null;

  const emailText = text(root.email, 160)?.toLowerCase() ?? null;
  const email = emailText && EMAIL_PATTERN.test(emailText) ? emailText : null;

  const phoneText = text(root.phone, 40);
  const phone = phoneText && phoneText.replace(/\D/g, "").length >= 7 ? phoneText : null;

  const summaryText = text(root.summary, 900);

  const draft: ParsedCv = {
    email,
    phone,
    headline: text(root.headline, 100),
    summary: summaryText && summaryText.length >= MIN_SUMMARY ? summaryText : null,
    experience: toList(root.experience)
      .map(toExperience)
      .filter(isPresent)
      .slice(0, MAX_EXPERIENCE),
    education: toList(root.education)
      .map(toEducation)
      .filter(isPresent)
      .slice(0, MAX_EDUCATION),
    skills: toSkills(root.skills),
  };

  const empty =
    !draft.email &&
    !draft.phone &&
    !draft.headline &&
    !draft.summary &&
    draft.experience.length === 0 &&
    draft.education.length === 0 &&
    draft.skills.length === 0;

  return empty ? null : draft;
}

/**
 * The AI draft wins section by section; the deterministic parser is the
 * fallback for a section the model left empty and the source of the contact
 * line when the model skipped it. Mixing the two entry lists produced real
 * duplicates and, worse, a phantom role built from a wrapped bullet line - so
 * when the model has read a section, its answer is the section.
 */
export function mergeCvDrafts(ai: ParsedCv, fallback: ParsedCv): ParsedCv {
  const seenSkills = new Set<string>();
  const skills: string[] = [];
  for (const skill of [...ai.skills, ...fallback.skills]) {
    const key = skill.toLowerCase();
    if (seenSkills.has(key)) continue;
    seenSkills.add(key);
    skills.push(skill);
    if (skills.length >= MAX_SKILLS) break;
  }

  return {
    email: ai.email ?? fallback.email,
    phone: ai.phone ?? fallback.phone,
    headline: ai.headline ?? fallback.headline,
    summary: ai.summary ?? fallback.summary,
    experience: ai.experience.length > 0 ? ai.experience : fallback.experience,
    education: ai.education.length > 0 ? ai.education : fallback.education,
    skills,
  };
}

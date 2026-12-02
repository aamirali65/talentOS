/**
 * Deterministic CV text parsing (task 3.5).
 *
 * Pure string work with no provider and no network: the same input always
 * produces the same draft. This is a first pass that fills a draft the
 * candidate reviews and corrects before anything is written to the profile. It
 * does not claim to understand a CV; an AI pass can be added behind the
 * provider later without changing this shape.
 *
 * Documented limits, on purpose:
 * - It reads text that was already extracted from a PDF/DOCX; it never touches
 *   the file itself.
 * - Sections are found by heading text. A work history with no matching heading
 *   yields no entries rather than guessed ones.
 * - Bullet lines under a job are treated as description, not as a new job.
 * - An entry with no title and no company is dropped: a bare date is not a job.
 */

export type ParsedExperience = {
  title: string;
  company: string;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
};

export type ParsedEducation = {
  institution: string;
  degree: string;
  field: string | null;
  startDate: string | null;
  endDate: string | null;
  grade: string | null;
};

export type ParsedCv = {
  email: string | null;
  phone: string | null;
  /** A one-line professional title. The deterministic pass cannot infer one, so
   *  it stays null there and only an AI draft fills it. */
  headline: string | null;
  /** The CV's own summary section, in the CV's words. */
  summary: string | null;
  experience: ParsedExperience[];
  education: ParsedEducation[];
  skills: string[];
};

export type DatePoint = { iso: string; index: number };

const MAX_EXPERIENCE = 20;
const MAX_EDUCATION = 10;
const MAX_SKILLS = 50;
const MAX_SKILL_LENGTH = 60;
const MAX_HEADING_LENGTH = 48;

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
/** At least seven digits, allowing the spacing and punctuation a CV uses. */
const PHONE_PATTERN =
  /\+\d[\d\s().-]{6,}\d|\(\d{2,4}\)[\d\s.-]{5,}\d|\b\d[\d\s().-]{6,}\d\b/;

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const MONTH_NAMES = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
const CURRENT_WORDS = "present|current|now|ongoing|to\\s*date|today";

const YEAR_PATTERN = /\b(?:19|20)\d{2}\b/g;
const MONTH_STRIP = new RegExp(`\\b(?:${MONTH_NAMES})[a-z]*\\b\\.?`, "gi");
const CURRENT_STRIP = new RegExp(`\\b(?:${CURRENT_WORDS})\\b`, "gi");
const CURRENT_TEST = new RegExp(`\\b(?:${CURRENT_WORDS})\\b`, "i");

const DEGREE_PATTERN =
  /\b(b\.?\s?sc|b\.?\s?a\b|b\.?\s?e\b|b\.?\s?eng|b\.?tech|m\.?\s?sc|m\.?\s?a\b|m\.?\s?eng|m\.?tech|mba|ph\.?\s?d|bachelor(?:'s)?|master(?:'s)?|doctorate|diploma|associate|hnd|a\s?levels?|matriculation|intermediate)\b/i;

const INSTITUTION_PATTERN =
  /\b(university|college|institute|school|academy|polytechnic|faculty)\b/i;

const GRADE_PATTERN =
  /\b(first\s+class|upper\s+second|lower\s+second|second\s+class|third\s+class|distinction|merit|gpa\s*:?\s*\d(?:\.\d+)?(?:\s*\/\s*\d(?:\.\d+)?)?|\d(?:\.\d+)?\s*\/\s*4(?:\.0)?|\d{1,3}\s*%)\b/i;

type SectionKey = "summary" | "experience" | "education" | "skills";
type SectionLine = { text: string; bullet: boolean };

const SECTION_PATTERNS: ReadonlyArray<{ key: SectionKey; pattern: RegExp }> = [
  {
    key: "experience",
    pattern:
      /^(?:work\s+|professional\s+|relevant\s+|employment\s+)?(?:experience|employment(?:\s+history)?|work\s+history|career(?:\s+history)?)$/i,
  },
  {
    key: "education",
    pattern:
      /^(?:education|academic(?:\s+background)?|qualifications?|education\s+and\s+training)$/i,
  },
  {
    key: "skills",
    pattern:
      /^(?:skills|technical\s+skills|core\s+(?:skills|competencies)|key\s+skills|technologies|tech\s+stack|tools(?:\s+and\s+technologies)?)$/i,
  },
  {
    key: "summary",
    pattern:
      /^(?:profile|summary|about(?:\s+me)?|objective|professional\s+summary|personal\s+statement)$/i,
  },
];

const BULLET_PATTERN = /^\s*[\u2022\u00b7\u25cf\-*+]\s+/;

/** Tidy one line without losing the dashes that separate fields. */
function cleanLine(line: string): string {
  return line
    .replace(/\u00a0/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/^[\s\u2022\u00b7\u25cf\-*+]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normaliseText(input: string): string {
  return input.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ");
}

export function extractEmail(text: string): string | null {
  const match = EMAIL_PATTERN.exec(text);
  return match ? match[0].toLowerCase() : null;
}

export function extractPhone(text: string): string | null {
  const match = PHONE_PATTERN.exec(text);
  if (!match) return null;
  const digits = match[0].replace(/\D/g, "");
  return digits.length >= 7 ? match[0].trim() : null;
}

/**
 * Every year in the text, upgraded to a month when the text around it says so
 * (`Jan 2020`, `01/2020`, `2020-01`). Ambiguous tokens such as `2019-2021`
 * stay at year precision, because `20` is not a month.
 */
export function extractDatePoints(text: string): DatePoint[] {
  const points: DatePoint[] = [];
  YEAR_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = YEAR_PATTERN.exec(text)) !== null) {
    points.push({
      iso: isoDate(Number(match[0]), monthFor(text, match.index)),
      index: match.index,
    });
  }

  return points;
}

function monthFor(text: string, yearIndex: number): number {
  const before = text.slice(Math.max(0, yearIndex - 16), yearIndex);

  const numericBefore = /(\d{1,2})\s*[/.-]\s*$/.exec(before);
  if (numericBefore) {
    const month = Number(numericBefore[1]);
    if (month >= 1 && month <= 12) return month;
  }

  const namedBefore = /([A-Za-z]{3,9})\.?\s*,?\s*$/.exec(before);
  if (namedBefore) {
    const month = MONTHS[namedBefore[1].slice(0, 3).toLowerCase()];
    if (month) return month;
  }

  // Look a little further than the separator so a full four-digit second year
  // (`2019-2021`) is never truncated into something that looks like a month.
  const after = text.slice(yearIndex + 4, yearIndex + 12);
  const numericAfter = /^\s*[/.-]\s*(\d{1,2})\b/.exec(after);
  if (numericAfter) {
    const month = Number(numericAfter[1]);
    if (month >= 1 && month <= 12) return month;
  }

  return 1;
}

function isoDate(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

/** The first and last date on a line, plus whether it reads as "still there". */
export function extractDateRange(text: string): {
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
} {
  const points = extractDatePoints(text);
  const isCurrent = CURRENT_TEST.test(text);

  if (points.length === 0) {
    return { startDate: null, endDate: null, isCurrent };
  }
  if (points.length === 1) {
    return { startDate: points[0].iso, endDate: null, isCurrent };
  }
  return {
    startDate: points[0].iso,
    endDate: isCurrent ? null : points[points.length - 1].iso,
    isCurrent,
  };
}

function classifyHeading(text: string): SectionKey | null {
  const heading = text.replace(/:$/, "").trim();
  if (heading.length === 0 || heading.length > MAX_HEADING_LENGTH) return null;
  for (const { key, pattern } of SECTION_PATTERNS) {
    if (pattern.test(heading)) return key;
  }
  return null;
}

function splitSections(text: string): {
  head: SectionLine[];
  body: Record<SectionKey, SectionLine[]>;
} {
  const head: SectionLine[] = [];
  const body: Record<SectionKey, SectionLine[]> = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
  };

  let current: SectionKey | null = null;

  for (const raw of text.split("\n")) {
    const bullet = BULLET_PATTERN.test(raw);
    const line: SectionLine = { text: cleanLine(raw), bullet };
    const heading = classifyHeading(line.text);

    if (heading) {
      current = heading;
      const colon = raw.indexOf(":");
      if (colon >= 0) {
        const rest = cleanLine(raw.slice(colon + 1));
        if (rest) body[heading].push({ text: rest, bullet: false });
      }
      continue;
    }

    if (current) body[current].push(line);
    else head.push(line);
  }

  return { head, body };
}

function splitFields(line: string): string[] {
  return line
    .split(/\s*(?:\||\u00b7|\u2022|\u2014|\u2013|\s-\s|\sat\s|\s@\s)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

function isMetaLine(line: string): boolean {
  if (extractDatePoints(line).length > 0) return true;
  return line.length <= 30 && CURRENT_TEST.test(line);
}

/** The line without its dates, so "Title | Company | Jan 2020 - Present" still
 *  yields a title. */
function textFromDates(line: string): string {
  return cleanLine(
    line
      .replace(YEAR_PATTERN, " ")
      .replace(CURRENT_STRIP, " ")
      .replace(MONTH_STRIP, " ")
      .replace(/\s*[/.\-\u2013\u2014]\s*$/g, ""),
  );
}

type RawBlock = {
  /** Title/company lines leading up to the date line. */
  before: string[];
  meta: string;
  /** Every line seen since the previous date line, bullets included. */
  gap: string[];
  /** Title/company lines between this entry and the next. */
  after: string[];
  /** Every line between this entry and the next, bullets included. */
  trail: string[];
};

/**
 * Split a section into entries. The line carrying the dates anchors an entry;
 * text above it is the title, text below it belongs to the same entry (a grade,
 * or the next entry's title when read in order).
 */
function toBlocks(lines: SectionLine[]): RawBlock[] {
  const blocks: RawBlock[] = [];
  const before: string[] = [];
  const gap: string[] = [];

  for (const { text, bullet } of lines) {
    if (text.length === 0) continue;

    if (!isMetaLine(text)) {
      gap.push(text);
      if (!bullet) {
        before.push(text);
        if (before.length > 3) before.shift();
      }
      continue;
    }

    blocks.push({
      before: [...before],
      meta: text,
      gap: [...gap],
      after: [],
      trail: [],
    });
    before.length = 0;
    gap.length = 0;
  }

  for (let index = 0; index < blocks.length; index += 1) {
    const next = blocks[index + 1];
    blocks[index].after = next ? next.before : [...before];
    blocks[index].trail = next ? next.gap : [...gap];
  }

  return blocks;
}

function headLines(block: RawBlock): string[] {
  const head = [...block.before];
  const rest = textFromDates(block.meta);
  if (rest) head.push(rest);
  if (head.length === 0) head.push(...block.after);
  return head;
}

function parseExperience(lines: SectionLine[]): ParsedExperience[] {
  const entries: ParsedExperience[] = [];
  const seen = new Set<string>();

  for (const block of toBlocks(lines)) {
    const dates = extractDateRange(block.meta);
    const parts = splitFields(headLines(block)[0] ?? "");
    const title = parts[0] ?? "";
    const company = parts[1] ?? block.after[0] ?? "";
    if (!title && !company) continue;

    const key = `${title.toLowerCase()}|${company.toLowerCase()}|${dates.startDate ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);

    entries.push({
      title: title || company,
      company: company && company !== title ? company : "",
      location: parts[2] ?? null,
      startDate: dates.startDate,
      endDate: dates.endDate,
      isCurrent: dates.isCurrent,
    });

    if (entries.length >= MAX_EXPERIENCE) break;
  }

  return entries;
}

function parseEducation(lines: SectionLine[]): ParsedEducation[] {
  const entries: ParsedEducation[] = [];
  const seen = new Set<string>();

  for (const block of toBlocks(lines)) {
    const head = headLines(block);
    if (head.length === 0) continue;

    const dates = extractDateRange(block.meta);
    const usable = head.filter((line) => !GRADE_PATTERN.test(line));
    const candidates = usable.length > 0 ? usable : head;
    const degreeLine =
      candidates.find((line) => DEGREE_PATTERN.test(line)) ?? candidates[0];
    const institutionLine =
      candidates.find((line) => INSTITUTION_PATTERN.test(line)) ??
      candidates.find((line) => line !== degreeLine) ??
      degreeLine;

    const gradeSource = [block.meta, ...block.trail].join(" ");
    const gradeMatch = GRADE_PATTERN.exec(gradeSource);
    const degree = cleanLine(
      degreeLine.replace(YEAR_PATTERN, " ").replace(/[(),]+/g, " "),
    );

    const key = `${institutionLine.toLowerCase()}|${degree.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    entries.push({
      institution: institutionLine,
      degree: degree || institutionLine,
      field: extractField(degree),
      startDate: dates.startDate,
      endDate: dates.endDate,
      grade: gradeMatch ? cleanLine(gradeMatch[0]) : null,
    });

    if (entries.length >= MAX_EDUCATION) break;
  }

  return entries;
}

/** `BSc in Computer Science` -> `Computer Science`; otherwise null. */
function extractField(degree: string): string | null {
  const afterIn = /\b(?:in|of)\s+([A-Za-z][A-Za-z\s&/'-]{2,60})$/i.exec(degree);
  if (afterIn) return cleanLine(afterIn[1]);

  const stripped = degree
    .replace(DEGREE_PATTERN, " ")
    .replace(/\b(the|a|an)\b/gi, " ")
    .replace(/[^A-Za-z\s&/'-]/g, " ");
  const field = cleanLine(stripped);
  return field.length >= 3 ? field : null;
}

function parseSkills(lines: SectionLine[]): string[] {
  const seen = new Set<string>();
  const skills: string[] = [];

  for (const { text } of lines) {
    for (const raw of text.split(/[,;|\u2022\u00b7]|\s{2,}/)) {
      const skill = cleanLine(raw.replace(/^[\-*+]\s*/, ""));
      if (skill.length === 0 || skill.length > MAX_SKILL_LENGTH) continue;
      const key = skill.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      skills.push(skill);
      if (skills.length >= MAX_SKILLS) return skills;
    }
  }

  return skills;
}

export function parseCvText(input: string): ParsedCv {
  const text = normaliseText(input);
  const { head, body } = splitSections(text);
  const contactText = [head.map((line) => line.text).join("\n"), text].join("\n");

  const summaryText = body.summary
    .map((line) => line.text)
    .filter(Boolean)
    .join(" ")
    .trim()
    .slice(0, 800);

  return {
    email: extractEmail(contactText),
    phone: extractPhone(contactText),
    // A title and a rewrite are not string work; the AI pass fills these.
    headline: null,
    summary: summaryText.length >= 20 ? summaryText : null,
    experience: parseExperience(body.experience),
    education: parseEducation(body.education),
    skills: parseSkills(body.skills),
  };
}

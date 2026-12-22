/**
 * Contact redaction before a CV leaves for the AI provider (task 8.1, finding
 * S-8 in `docs/SECURITY.md`).
 *
 * Server-only by inheritance, not by its own `server-only` import: the only
 * module that imports it is `ai.ts`, which carries that guard, and a direct
 * import here would make this pure function untestable in the unit suite.
 *
 * The CV text is the raw document. It usually carries an email address, a phone
 * number and one or more profile links, and those are the fields a candidate is
 * least likely to expect to be forwarded to a third party. They are removed
 * here, before the prompt is built.
 *
 * Nothing is lost by doing so: the deterministic parser on the server reads the
 * same contact fields locally, and `mergeCvDrafts` already takes them from that
 * parse whenever the model returns nothing. The model's job is the experience,
 * education and skills sections, which do not need the contact line.
 *
 * What is deliberately **not** redacted, so the document does not overstate
 * this: the candidate's name, employers, institutions and dates stay, because
 * the extraction is built from them, and a postal address cannot be found
 * reliably without a postal-address parser. Redaction is not anonymisation.
 */

export const EMAIL_PLACEHOLDER = "[email]";
export const PHONE_PLACEHOLDER = "[phone]";
export const LINK_PLACEHOLDER = "[link]";

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/**
 * A candidate phone number: digit groups joined by spaces, dots, dashes or
 * parentheses. The optional leading paren is part of the match so an area code
 * such as `(555)` is not left behind as an orphan.
 */
const PHONE_CANDIDATE = /\(?\+?\d[\d\s().-]{5,}\d/g;

/** A profile or site link, with or without a scheme. */
const LINK =
  /(?:https?:\/\/|www\.)[^\s<>()"']+|\b[a-z0-9-]+\.(?:com|net|org|io|co|dev|me|ai|app|uk|de|fr|in|nl|es|it|se|ca|au|xyz)(?:\/[^\s<>()"']*)?/gi;

/**
 * Whether a digit run is a number to call rather than a date range.
 *
 * A date in a CV is written in two- and four-digit groups: `2019 - 2021`,
 * `01.2019 - 12.2021`, `2019 - 2021 - 2023`. Those must survive, because the
 * experience dates are extracted from them. Everything else with 9 to 15 digits
 * - `+44 20 7946 0958`, `(555) 123-4567`, `555-123-4567`, `07946 095876`,
 * a bare `5551234567` - is treated as a phone number.
 *
 * The rule errs towards redacting: a number written only in two- and four-digit
 * groups is left alone even when it is a phone, and a long non-phone digit run
 * is redacted. Neither loses anything the extraction needs.
 */
function looksLikePhone(candidate: string): boolean {
  const digits = candidate.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return false;

  const groups = candidate
    .trim()
    .split(/[\s().-]+/)
    .filter(Boolean);
  const everyGroupIsADatePart = groups.every(
    (group) => /^\d{2}$/.test(group) || /^\d{4}$/.test(group),
  );
  if (groups.length >= 2 && everyGroupIsADatePart) return false;

  return true;
}

/**
 * Replaces emails, phone numbers and links with bracketed placeholders. Pure and
 * total: any string in, a string out, no throws.
 */
export function redactContacts(text: string): string {
  const withoutEmails = text.replace(EMAIL, EMAIL_PLACEHOLDER);
  const withoutPhones = withoutEmails.replace(PHONE_CANDIDATE, (match) =>
    looksLikePhone(match) ? PHONE_PLACEHOLDER : match,
  );
  return withoutPhones.replace(LINK, LINK_PLACEHOLDER);
}

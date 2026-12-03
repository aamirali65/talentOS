/**
 * A link a stranger can open.
 *
 * `example.com/page` is accepted and normalised to `https://example.com/page`;
 * anything that is not http(s) with a real hostname is refused, so a stored
 * link can never become a `javascript:` URL on a future profile page. Shared by
 * the project and certification forms so both apply the same rule.
 */
export function parseHttpUrl(raw: string): string | null {
  if (raw === "") return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (!parsed.hostname.includes(".")) return null;
  if (/\s/.test(withScheme)) return null;

  return parsed.toString();
}

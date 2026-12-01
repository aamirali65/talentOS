/**
 * Which navigation row is the current page.
 *
 * A plain `startsWith` is wrong as soon as one section lives under another:
 * `/admin` is both a page and the prefix of `/admin/users`, so both rows lit up
 * at once. The most specific match wins instead, and the section root is only
 * current when the URL is exactly its own path.
 */
export function activeHrefFor(pathname: string, hrefs: string[]): string | null {
  const clean = pathname.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";

  const matches = hrefs.filter((href) =>
    href === "/" ? clean === "/" : clean === href || clean.startsWith(`${href}/`),
  );

  if (matches.length === 0) return null;

  return matches.reduce((best, href) => (href.length > best.length ? href : best));
}

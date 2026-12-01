export type Crumb = {
  label: string;
  href: string;
};

type NavItemLike = {
  label: string;
  href: string;
};

/** `saved-jobs` -> `Saved jobs`. Only the first word is capitalised. */
function humanise(segment: string): string {
  const words = decodeURIComponent(segment).replace(/-/g, " ").trim();
  if (!words) return "";
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Breadcrumbs from the URL and the navigation the page already declares, so a
 * trail can never name a page that is not there.
 *
 * The last crumb is the current page and is rendered as text, not a link. A
 * segment with no navigation entry falls back to its own words rather than to a
 * generic "Page".
 */
export function breadcrumbsFor(pathname: string, navItems: NavItemLike[]): Crumb[] {
  const clean = pathname.split("?")[0].split("#")[0];
  const segments = clean.split("/").filter(Boolean);

  if (segments.length === 0) return [{ label: "Home", href: "/" }];

  const crumbs: Crumb[] = [];
  let href = "";

  for (const segment of segments) {
    href += `/${segment}`;
    const match = navItems.find((item) => item.href === href);
    const label = match?.label ?? humanise(segment);
    if (label) crumbs.push({ label, href });
  }

  return crumbs;
}

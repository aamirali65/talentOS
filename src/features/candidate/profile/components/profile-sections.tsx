import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * The entry points to the profile's sub-pages. One row per section, so adding
 * education, skills or projects later means adding a row rather than a new
 * navigation pattern.
 */
const SECTIONS = [
  { href: "/profile/cv", label: "CV and analysis" },
  { href: "/profile/experience", label: "Work experience" },
  { href: "/profile/education", label: "Education" },
  { href: "/profile/projects", label: "Projects" },
  { href: "/profile/certifications", label: "Certifications" },
] as const;

export function ProfileSections() {
  return (
    <nav
      aria-label="Profile sections"
      className="mb-8 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-raised"
    >
      {SECTIONS.map((section) => (
        <Link
          key={section.href}
          href={section.href}
          className="flex items-center justify-between gap-4 px-4 py-3 text-base text-ink transition-colors duration-150 ease-standard hover:bg-sunken"
        >
          <span>{section.label}</span>
          <ArrowRight aria-hidden className="size-4 text-ink-muted" />
        </Link>
      ))}
    </nav>
  );
}

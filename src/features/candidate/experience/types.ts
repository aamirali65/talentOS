import type { EmploymentType } from "./validation";

/** A saved row as the pages pass it to the client components. */
export type ExperienceEntry = {
  id: string;
  companyName: string;
  jobTitle: string;
  employmentType: EmploymentType | null;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
};

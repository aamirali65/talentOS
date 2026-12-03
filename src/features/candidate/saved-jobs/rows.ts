/**
 * Normalising the saved-jobs embed (task 5.5).
 *
 * PostgREST returns a to-one relation as an array in some shapes, so the page
 * cannot assume an object. Kept pure and tested so the page only renders a view
 * that has already been checked.
 */

export type SavedJobCarrier =
  | {
      id: string;
      title: string;
      location: string | null;
      work_arrangement: string;
      employment_type: string;
      salary_min: number | null;
      salary_max: number | null;
      salary_currency: string | null;
      company: { name: string } | { name: string }[] | null;
    }
  | {
      id: string;
      title: string;
      location: string | null;
      work_arrangement: string;
      employment_type: string;
      salary_min: number | null;
      salary_max: number | null;
      salary_currency: string | null;
      company: { name: string } | { name: string }[] | null;
    }[]
  | null;

export type SavedJobView = {
  id: string;
  title: string;
  location: string | null;
  workArrangement: string;
  employmentType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  companyName: string | null;
};

function pickCompany(
  company: { name: string } | { name: string }[] | null,
): string | null {
  if (Array.isArray(company)) return company[0]?.name ?? null;
  return company?.name ?? null;
}

/**
 * A saved job's job row, or null when the embed is empty — which happens when
 * the job is closed or moderated and the public read rule hides it. The page
 * shows that case as "no longer open" rather than dropping the row silently.
 */
export function pickSavedJob(job: SavedJobCarrier): SavedJobView | null {
  const row = Array.isArray(job) ? (job[0] ?? null) : job;
  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    location: row.location,
    workArrangement: row.work_arrangement,
    employmentType: row.employment_type,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    companyName: pickCompany(row.company),
  };
}

/** A saved row as the pages pass it to the client components. */
export type ProjectEntry = {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  startDate: string | null;
  endDate: string | null;
};

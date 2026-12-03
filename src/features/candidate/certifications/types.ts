/** A saved row as the pages pass it to the client components. */
export type CertificationEntry = {
  id: string;
  name: string;
  issuer: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  credentialUrl: string | null;
};

/**
 * Shared domain types. Must stay aligned with API_CONTRACT.md and the schema
 * in supabase/migrations/. Aamir-owned (TEAM_OWNERSHIP.md).
 */

export const USER_ROLES = ["candidate", "employer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
};

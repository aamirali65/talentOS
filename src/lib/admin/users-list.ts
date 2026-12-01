import type { UserRole } from "@/types";
import { firstValue, listHref, normaliseQuery } from "./list-params";

/**
 * The Users section of the admin panel: the role filter and the URL that
 * carries it. The generic list parsing lives in `list-params.ts`.
 */

export type UserRoleFilter = UserRole | "all";

export type UserListParams = {
  q: string;
  role: UserRoleFilter;
  page: number;
};

export type RawUserListParams = {
  q?: string | string[];
  role?: string | string[];
  page?: string | string[];
};

const ROLES: UserRole[] = ["candidate", "employer", "admin"];

export function parseUserListParams(raw: RawUserListParams): UserListParams {
  const role = firstValue(raw.role);
  const page = Number.parseInt(firstValue(raw.page), 10);

  return {
    q: normaliseQuery(firstValue(raw.q)),
    role: (ROLES as string[]).includes(role) ? (role as UserRole) : "all",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

export function usersHref(params: Partial<UserListParams>): string {
  return listHref("/admin/users", {
    q: params.q,
    filter: {
      name: "role",
      value: params.role && params.role !== "all" ? params.role : null,
    },
    page: params.page,
  });
}

import { statusOf, userQuery } from "@/features/admin/adminApi";
import type { AdminUserSearch } from "@/features/admin/adminSearch";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import { useNavigate, useSearch } from "@tanstack/react-router";

/** One account's address: which tab, which filter, and what is open over it. */
export function useUserDetailLogic(userId: string) {
  const search = useSearch({ from: "/admin/users/$userId" });
  const navigate = useNavigate({ from: "/admin/users/$userId" });
  const user = useAdminQuery(userQuery(userId));
  const origin = useAdminQuery({
    ...userQuery(search.from ?? ""),
    enabled: search.from !== undefined,
  });

  /** Opening something is a step Back undoes; moving around in it is not. */
  const show = (next: AdminUserSearch, step: "push" | "replace" = "replace") =>
    void navigate({
      search: { from: search.from, ...next },
      replace: step === "replace",
      resetScroll: false,
    });

  const status = statusOf(user.error);
  return {
    userId,
    search,
    tab: search.tab ?? "albums",
    show,
    user,
    // A 400 is an address that is no id at all, which comes to the same thing.
    missing: status === 404 || status === 400,
    origin: search.from === undefined ? undefined : origin.data?.summary?.person,
  };
}

export type UserDetailLogic = ReturnType<typeof useUserDetailLogic>;

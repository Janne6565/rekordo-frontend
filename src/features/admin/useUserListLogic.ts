import {
  type AdminUserSort,
  PAGE_SIZE,
  overviewQuery,
  usersQuery,
} from "@/features/admin/adminApi";
import {
  type AdminListSearch,
  defaultDirection,
  parseListSearch,
  rememberList,
} from "@/features/admin/adminSearch";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import { useDebouncedSearch } from "@/lib/useDebouncedSearch";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const TYPING_MS = 250;

/** The list's address, its two requests, and the field that is a moment ahead of both. */
export function useUserListLogic() {
  const search = useSearch({ from: "/admin/" });
  const navigate = useNavigate({ from: "/admin/" });
  const sort = search.sort ?? "JOINED";
  const direction = search.dir ?? defaultDirection(sort);
  const page = search.page ?? 1;

  const [typed, setTyped] = useState(search.q ?? "");
  const settled = useDebouncedSearch(typed.trim(), TYPING_MS);

  const go = (next: AdminListSearch) =>
    void navigate({ search: next, replace: true, resetScroll: false });

  // biome-ignore lint/correctness/useExhaustiveDependencies: only typing starts a new search. The address is read, not watched, or Back would be undone by the field.
  useEffect(() => {
    if (settled !== (search.q ?? ""))
      go({ ...parseListSearch(search), q: settled || undefined, page: undefined });
  }, [settled]);

  useEffect(() => rememberList(search), [search]);

  const overview = useAdminQuery(overviewQuery);
  const users = useAdminQuery(
    usersQuery({
      q: search.q,
      sort,
      descending: direction === "desc",
      page: page - 1,
      size: PAGE_SIZE,
    }),
  );

  const orderBy = (nextSort: AdminUserSort, nextDirection: "asc" | "desc") =>
    go({
      q: search.q,
      sort: nextSort === "JOINED" ? undefined : nextSort,
      dir: nextDirection === defaultDirection(nextSort) ? undefined : nextDirection,
    });

  return {
    typed,
    setTyped,
    clear: () => setTyped(""),
    term: search.q,
    sort,
    direction,
    orderBy,
    /** A press on a column's name: that column, or the other way round if it already is. */
    toggle: (column: AdminUserSort) =>
      orderBy(
        column,
        column === sort ? (direction === "desc" ? "asc" : "desc") : defaultDirection(column),
      ),
    page,
    pages: Math.max(1, Math.ceil((users.data?.total ?? 0) / PAGE_SIZE)),
    goToPage: (next: number) => {
      go({ ...parseListSearch(search), page: next === 1 ? undefined : next });
      window.scrollTo({ top: 0 });
    },
    overview,
    users,
  };
}

export type UserListLogic = ReturnType<typeof useUserListLogic>;

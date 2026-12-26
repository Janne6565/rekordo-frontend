import { isSignedOut } from "@/features/admin/adminApi";
import { useSessionExpired } from "@/features/admin/adminSession";
import { type QueryKey, type UseQueryOptions, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

/** A query that reports a 401 to the shell, which covers the page instead of losing it. */
export function useAdminQuery<T, K extends QueryKey>(options: UseQueryOptions<T, Error, T, K>) {
  const expired = useSessionExpired();
  const query = useQuery(options);
  const signedOut = isSignedOut(query.error);
  useEffect(() => {
    if (signedOut) expired();
  }, [signedOut, expired]);
  return query;
}

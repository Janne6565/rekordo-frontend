import {
  adminOverview,
  adminSession,
  adminStatistics,
  adminStatisticsWeeks,
  adminUser,
  adminUserCopies,
  adminUserFriends,
  adminUserPhotos,
  adminUserWishlist,
  adminUsers,
} from "@/api/generated/admin/admin";
import type { AdminSessionDto, AdminUsersParams } from "@/api/generated/rekordoAPI.schemas";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import Axios from "axios";

export type {
  AdminCopyDto,
  AdminFriendsDto,
  AdminOverviewDto,
  AdminPersonDto,
  AdminPhotoDto,
  AdminSessionDto,
  AdminStatisticsDto,
  AdminUserDetailDto,
  AdminUserRowDto,
  AdminWeekDto,
  AdminWishDto,
  Entry as AdminFriendEntry,
} from "@/api/generated/rekordoAPI.schemas";

export type AdminUserSort = NonNullable<AdminUsersParams["sort"]>;

export const ADMIN_KEY = "admin";
export const PAGE_SIZE = 50;

/** Long enough that switching tabs does not ask again, short enough to be the truth. */
const FRESH_MS = 30_000;

export function statusOf(error: unknown): number | undefined {
  return Axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function isSignedOut(error: unknown): boolean {
  return statusOf(error) === 401;
}

/** The line somebody would paste into a search through the server's log. */
export function describeFailure(error: unknown, at: number): string {
  const time = new Date(at).toLocaleTimeString("de-DE");
  if (!Axios.isAxiosError(error)) return time;
  const method = (error.config?.method ?? "get").toUpperCase();
  const status = error.response?.status ?? "keine Antwort";
  return `${method} ${error.config?.url ?? ""} · ${status} · ${time}`;
}

/** An answer that will be the same next time is not asked for again. */
function retry(count: number, error: Error): boolean {
  const status = statusOf(error);
  return count < 1 && (status === undefined || status >= 500);
}

const shared = { staleTime: FRESH_MS, retry } as const;

/** Null when nobody is signed in, which is an answer here and not a failure. */
export const sessionQuery = queryOptions({
  queryKey: [ADMIN_KEY, "session"],
  queryFn: async (): Promise<AdminSessionDto | null> => {
    try {
      return await adminSession();
    } catch (error) {
      if (isSignedOut(error)) return null;
      throw error;
    }
  },
  retry,
  staleTime: Number.POSITIVE_INFINITY,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
});

export const overviewQuery = queryOptions({
  queryKey: [ADMIN_KEY, "overview"],
  queryFn: () => adminOverview(),
  ...shared,
});

export const statisticsQuery = queryOptions({
  queryKey: [ADMIN_KEY, "statistics"],
  queryFn: () => adminStatistics(),
  ...shared,
});

/** Apart from the numbers above, so that either can fail without taking the other along. */
export const weeksQuery = queryOptions({
  queryKey: [ADMIN_KEY, "statistics", "weeks"],
  queryFn: () => adminStatisticsWeeks(),
  ...shared,
});

export const usersQuery = (params: AdminUsersParams) =>
  queryOptions({
    queryKey: [ADMIN_KEY, "users", params],
    queryFn: () => adminUsers(params),
    placeholderData: keepPreviousData,
    ...shared,
  });

export const userQuery = (id: string) =>
  queryOptions({ queryKey: [ADMIN_KEY, "user", id], queryFn: () => adminUser(id), ...shared });

export const copiesQuery = (id: string) =>
  queryOptions({
    queryKey: [ADMIN_KEY, "user", id, "copies"],
    queryFn: () => adminUserCopies(id),
    ...shared,
  });

export const wishesQuery = (id: string) =>
  queryOptions({
    queryKey: [ADMIN_KEY, "user", id, "wishes"],
    queryFn: () => adminUserWishlist(id),
    ...shared,
  });

export const friendsQuery = (id: string) =>
  queryOptions({
    queryKey: [ADMIN_KEY, "user", id, "friends"],
    queryFn: () => adminUserFriends(id),
    ...shared,
  });

export const photosQuery = (id: string) =>
  queryOptions({
    queryKey: [ADMIN_KEY, "user", id, "photos"],
    queryFn: () => adminUserPhotos(id),
    ...shared,
  });

export function photoUrl(photoId: string): string {
  return `/api/v1/admin/photos/${photoId}/content`;
}

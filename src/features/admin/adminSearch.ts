import type { AdminUserSort } from "@/features/admin/adminApi";
import { cleanGroups } from "@/features/admin/adminGroups";

/** Everything the panel shows is in the address, so a reload or a new sign-in lands on it again. */

export const SORTS = [
  "JOINED",
  "NAME",
  "COPIES",
  "WISHES",
  "FRIENDS",
  "STORAGE",
  "LAST_ADDED",
] as const satisfies readonly AdminUserSort[];

export const TABS = ["albums", "wishlist", "friends", "uploads"] as const;
export type AdminTab = (typeof TABS)[number];

export const ALBUM_FILTERS = ["before", "after", "hidden", "manual", "barcode"] as const;
export type AlbumFilter = (typeof ALBUM_FILTERS)[number];

export const ALBUM_ORDERS = ["added-asc", "title", "artist"] as const;
/** Newest first is the order without a name in the address. */
export type AlbumOrder = (typeof ALBUM_ORDERS)[number];

export const RANGES = ["30", "90", "all"] as const;
export type StatisticsRange = (typeof RANGES)[number];

export const LOGIN_ERRORS = ["noAccess", "failed", "unavailable"] as const;
export type LoginError = (typeof LOGIN_ERRORS)[number];

/** Set by the backend when a sign-in did not work out. */
export interface AdminLoginSearch {
  readonly error?: LoginError;
  readonly account?: string;
  readonly reason?: string;
}

export interface AdminListSearch {
  readonly q?: string;
  readonly sort?: AdminUserSort;
  readonly dir?: "asc" | "desc";
  /** Counted from one, the way it is printed. */
  readonly page?: number;
  /** Groups the accounts have to be in, all of them, separated by commas. */
  readonly group?: string;
}

export interface AdminStatisticsSearch {
  /** 90 days when it is not said. */
  readonly range?: StatisticsRange;
}

export interface AdminUserSearch {
  readonly tab?: AdminTab;
  readonly filter?: AlbumFilter;
  readonly order?: AlbumOrder;
  readonly album?: string;
  readonly wish?: string;
  readonly photo?: string;
  /** Whose friends list this account was opened from. */
  readonly from?: string;
}

type Raw = Record<string, unknown>;

export function parseLoginSearch(raw: Raw): AdminLoginSearch {
  return {
    error: oneOf(LOGIN_ERRORS, raw.error),
    account: text(raw.account),
    reason: text(raw.reason),
  };
}

export function parseListSearch(raw: Raw): AdminListSearch {
  const page = Number(raw.page);
  return {
    q: text(raw.q),
    sort: oneOf(SORTS, raw.sort),
    dir: oneOf(["asc", "desc"] as const, raw.dir),
    page: Number.isInteger(page) && page > 1 ? page : undefined,
    group: cleanGroups(raw.group),
  };
}

export function parseStatisticsSearch(raw: Raw): AdminStatisticsSearch {
  // The router reads `?range=30` as a number.
  const range = oneOf(RANGES, text(raw.range));
  return { range: range === "90" ? undefined : range };
}

export function parseUserSearch(raw: Raw): AdminUserSearch {
  return {
    tab: oneOf(TABS, raw.tab),
    filter: oneOf(ALBUM_FILTERS, raw.filter),
    order: oneOf(ALBUM_ORDERS, raw.order),
    album: text(raw.album),
    wish: text(raw.wish),
    photo: text(raw.photo),
    from: text(raw.from),
  };
}

let lastList: AdminListSearch = {};

export function rememberList(search: AdminListSearch): void {
  lastList = parseListSearch({ ...search });
}

/** The list as it was left, for the way back to it from an account. */
export function rememberedList(): AdminListSearch {
  return lastList;
}

/** The direction a column starts in: names from A, everything else from the top. */
export function defaultDirection(sort: AdminUserSort): "asc" | "desc" {
  return sort === "NAME" ? "asc" : "desc";
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown): T | undefined {
  return allowed.find((candidate) => candidate === value);
}

/** The router reads `?q=1977` as a number, and a search for it is still a search. */
function text(value: unknown): string | undefined {
  if (typeof value === "number") return String(value);
  return typeof value === "string" && value !== "" ? value : undefined;
}

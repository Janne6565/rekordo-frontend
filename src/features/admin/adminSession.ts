import { isAdminPath } from "@/seo/pageMeta";
import { createContext, useContext } from "react";

/** Where to go back to once Authentik is done. Only ever an address inside the panel. */
const RETURN_KEY = "rekordo.admin.return";
/** Tells a session that ran out from one that never was, after a reload. */
const SEEN_KEY = "rekordo.admin.seen";

const LOGIN_URL = "/api/v1/admin/auth/login";

/**
 * Leaves for Authentik.
 *
 * A navigation and not a request: the answer is a sign-in page on another origin. That is
 * also why extending a session leaves the page for a moment. With a live session at
 * Authentik it comes straight back.
 */
export function signIn(options: { readonly switchAccount?: boolean } = {}): void {
  const { pathname, search } = window.location;
  if (!new URLSearchParams(search).has("error")) {
    sessionStorage.setItem(RETURN_KEY, `${pathname}${search}`);
  }
  window.location.assign(options.switchAccount ? `${LOGIN_URL}?switchAccount=true` : LOGIN_URL);
}

/** The address to go back to, once. Null when there is none or it is not one of ours. */
export function takeReturnAddress(): string | null {
  const stored = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  if (stored === null) return null;
  return isAdminPath(stored.split("?")[0]) ? stored : null;
}

export function rememberSession(): void {
  sessionStorage.setItem(SEEN_KEY, "1");
}

export function hadSession(): boolean {
  return sessionStorage.getItem(SEEN_KEY) !== null;
}

export function forgetSession(): void {
  sessionStorage.removeItem(SEEN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
}

/** Called by whatever request finds out first that the session is over. */
export const SessionExpiredContext = createContext<() => void>(() => undefined);

export function useSessionExpired(): () => void {
  return useContext(SessionExpiredContext);
}

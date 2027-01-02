import { adminLogout } from "@/api/generated/admin-auth/admin-auth";
import { AdminLogin, AdminStamp, SignInButton } from "@/features/admin/AdminLogin";
import { ADMIN_KEY, type AdminSessionDto, sessionQuery } from "@/features/admin/adminApi";
import { type AdminLoginSearch, rememberedList } from "@/features/admin/adminSearch";
import {
  SessionExpiredContext,
  forgetSession,
  hadSession,
  rememberSession,
  signIn,
  takeReturnAddress,
} from "@/features/admin/adminSession";
import { LoadError, PANEL } from "@/features/admin/parts";
import { useSessionClock } from "@/features/admin/useSessionClock";
import { cn } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, useLocation, useRouter } from "@tanstack/react-router";
import {
  ChartColumn,
  ChevronDown,
  Clock,
  Disc3,
  Eye,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Everything under /admin: the door, and behind it the bar and the page.
 *
 * What keeps people out is the server, which answers none of this without a session. The
 * door is here so that somebody without one sees a door and not a row of errors.
 */
export function AdminLayout({ search }: { readonly search: AdminLoginSearch }) {
  const router = useRouter();
  const { data: session, error, errorUpdatedAt, isFetching, refetch } = useQuery(sessionQuery);
  const signedIn = session != null;

  useEffect(() => {
    if (!signedIn) return;
    rememberSession();
    const back = takeReturnAddress();
    if (back !== null) router.history.replace(back);
    // A leftover ?error= from an attempt before the one that worked.
    else if (search.error !== undefined) void router.navigate({ to: "/admin", replace: true });
  }, [signedIn, router, search.error]);

  if (session === undefined) {
    return (
      <main className="flex min-h-full items-center justify-center bg-canvas p-4 text-ink">
        {error !== null && (
          <div className={cn(PANEL, "w-full max-w-[460px]")}>
            <LoadError
              title="Der Server antwortet nicht"
              error={error}
              at={errorUpdatedAt}
              busy={isFetching}
              onRetry={() => void refetch()}
            >
              Ob du angemeldet bist, ließ sich nicht feststellen.
            </LoadError>
          </div>
        )}
      </main>
    );
  }
  if (session === null) return <AdminLogin search={search} expired={hadSession()} />;
  return <AdminShell session={session} />;
}

function AdminShell({ session }: { readonly session: AdminSessionDto }) {
  const queryClient = useQueryClient();
  const clock = useSessionClock(session.expiresAt);
  const [refused, setRefused] = useState(false);
  const onExpired = useCallback(() => setRefused(true), []);
  const over = clock.over || refused;

  const logout = useMutation({
    mutationFn: () => adminLogout(),
    onSuccess: () => {
      forgetSession();
      // Other people's data does not stay in memory behind a closed door.
      queryClient.removeQueries({
        predicate: ({ queryKey }) => queryKey[0] === ADMIN_KEY && queryKey[1] !== "session",
      });
      queryClient.setQueryData(sessionQuery.queryKey, null);
    },
  });

  return (
    <SessionExpiredContext.Provider value={onExpired}>
      <div className="flex min-h-full flex-col bg-canvas text-ink">
        <TopBar
          name={session.name ?? "Admin"}
          busy={logout.isPending}
          onLogout={() => logout.mutate()}
        />
        {logout.isError && (
          <p role="alert" className="bg-accent-strong px-4 py-2 text-center text-[13px] text-white">
            Abmelden hat nicht geklappt, du bist noch angemeldet. Versuch es noch einmal.
          </p>
        )}
        {clock.minutesLeft !== null && !over && <ExpiryBanner minutes={clock.minutesLeft} />}
        <main className="flex-1 max-md:pb-[calc(54px+var(--spacing-safe))]">
          <Outlet />
        </main>
        <BottomBar />
        {over && <SessionOver />}
      </div>
    </SessionExpiredContext.Provider>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

interface TopBarProps {
  readonly name: string;
  readonly busy: boolean;
  readonly onLogout: () => void;
}

function TopBar({ name, busy, onLogout }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 flex-none items-center gap-2.5 bg-ink pr-3.5 pl-4 text-[#f4f1ec] md:gap-3.5 md:px-7">
      <Link to="/admin" className="flex items-center gap-2.5 md:gap-3.5" aria-label="Alle Nutzer">
        <Disc3 size={20} strokeWidth={1.6} aria-hidden />
        <span className="font-serif text-[17px] md:text-[19px]">Rekordo</span>
        <AdminStamp />
      </Link>
      <span className="mx-2 hidden h-[22px] w-px bg-[#f4f1ec]/14 md:block" />
      <nav aria-label="Bereiche" className="hidden gap-[22px] self-stretch md:flex">
        {useAreas().map(({ to, search, name: area, icon: Icon, active }) => (
          <Link
            key={to}
            to={to}
            search={search}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-[7px] px-1 text-[13.5px]",
              active
                ? "font-semibold shadow-[inset_0_-2px_0_#f4f1ec]"
                : "font-medium text-[#f4f1ec]/68 hover:text-[#f4f1ec]",
            )}
          >
            <Icon size={15} strokeWidth={1.8} aria-hidden />
            {area}
          </Link>
        ))}
      </nav>
      <span className="flex-1" />
      <span className="mr-2.5 hidden items-center gap-1.5 font-medium text-[#f4f1ec]/68 text-[12px] lg:flex">
        <Eye size={14} strokeWidth={1.8} aria-hidden />
        Nur lesen
      </span>
      <span className="hidden items-center gap-[9px] font-medium text-[13px] md:flex">
        <Initials name={name} />
        {name}
      </span>
      <button
        type="button"
        onClick={onLogout}
        disabled={busy}
        className="hidden h-8 items-center gap-[7px] rounded-lg border border-[#f4f1ec]/14 px-3 font-semibold text-[12.5px] transition-colors hover:bg-[#f4f1ec]/10 disabled:opacity-50 md:flex"
      >
        <LogOut size={14} strokeWidth={1.8} aria-hidden />
        Abmelden
      </button>
      <AccountMenu name={name} busy={busy} onLogout={onLogout} />
    </header>
  );
}

/** Where one can be. A third one needs a line here and nothing else. */
function useAreas() {
  const onStatistics = useLocation({
    select: ({ pathname }) => pathname.startsWith("/admin/statistics"),
  });
  return [
    { to: "/admin", search: rememberedList(), name: "Nutzer", icon: Users, active: !onStatistics },
    {
      to: "/admin/statistics",
      search: {},
      name: "Statistik",
      icon: ChartColumn,
      active: onStatistics,
    },
  ] as const;
}

function BottomBar() {
  return (
    <nav
      aria-label="Bereiche"
      className="fixed inset-x-0 bottom-0 z-20 flex border-line border-t bg-paper pb-[var(--spacing-safe)] md:hidden"
    >
      {useAreas().map(({ to, search, name, icon: Icon, active }) => (
        <Link
          key={to}
          to={to}
          search={search}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex h-[54px] flex-1 flex-col items-center justify-center gap-1 text-[11px]",
            active ? "font-semibold text-ink" : "font-medium text-ink/64",
          )}
        >
          <Icon size={20} strokeWidth={1.8} aria-hidden />
          {name}
        </Link>
      ))}
    </nav>
  );
}

function Initials({ name }: { readonly name: string }) {
  return (
    <span
      aria-hidden
      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f4f1ec]/14 font-semibold text-[10.5px]"
    >
      {initials(name)}
    </span>
  );
}

/** On a phone the name and the way out fold up behind the initials. */
function AccountMenu({ name, busy, onLogout }: TopBarProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Konto: ${name}`}
        onClick={() => setOpen(!open)}
        className="flex h-9 items-center gap-1.5 rounded-full px-1.5"
      >
        <Initials name={name} />
        <ChevronDown size={14} strokeWidth={1.8} aria-hidden className="text-[#f4f1ec]/68" />
      </button>
      {open && (
        <div className="absolute top-11 right-0 w-56 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-[0_18px_48px_rgba(25,23,19,.18)]">
          <p className="px-3 pt-2 font-semibold text-[13.5px]">{name}</p>
          <p className="flex items-center gap-1.5 px-3 pt-0.5 pb-2 text-[12px] text-ink/64">
            <Eye size={13} strokeWidth={1.8} aria-hidden />
            Nur lesen
          </p>
          <button
            type="button"
            onClick={onLogout}
            disabled={busy}
            className="flex h-10 w-full items-center gap-2 rounded-lg px-3 font-semibold text-[13px] hover:bg-ink/5 disabled:opacity-50"
          >
            <LogOut size={15} strokeWidth={1.8} aria-hidden />
            Abmelden
          </button>
        </div>
      )}
    </div>
  );
}

function ExpiryBanner({ minutes }: { readonly minutes: number }) {
  return (
    <div
      aria-live="polite"
      className="fixed inset-x-0 top-[72px] z-30 mx-auto flex w-max max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-[10px] bg-ink px-3.5 py-2.5 font-medium text-[12.5px] text-paper shadow-[0_10px_28px_rgba(25,23,19,.22)]"
    >
      <Clock size={15} strokeWidth={1.8} aria-hidden />
      Sitzung endet in {minutes} {minutes === 1 ? "Minute" : "Minuten"}.
      <button
        type="button"
        onClick={() => signIn()}
        className="ml-1.5 font-semibold text-[#e0a07c] underline underline-offset-[3px]"
      >
        Jetzt verlängern
      </button>
    </div>
  );
}

/** Covers the page rather than replacing it (7o), above any sheet that happens to be open. */
function SessionOver() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="admin-session-over"
      onCancel={(event) => event.preventDefault()}
      className="fixed inset-x-0 top-14 bottom-0 m-0 h-auto max-h-none w-full max-w-none items-center justify-center bg-ink/38 p-4 text-ink backdrop-blur-sm backdrop:bg-transparent open:flex"
    >
      <div className="w-full max-w-[452px] rounded-[14px] bg-surface p-[26px] shadow-[0_18px_48px_rgba(25,23,19,.18)]">
        <Clock size={22} strokeWidth={1.8} aria-hidden className="text-accent" />
        <h2 id="admin-session-over" className="mt-3 mb-1.5 font-serif text-[24px] leading-[1.15]">
          Sitzung abgelaufen
        </h2>
        <p className="mb-[18px] text-[13.5px] text-ink/64 leading-5">
          Eine Sitzung hält 8 Stunden. Melde dich neu an, danach bist du wieder genau hier.
        </p>
        <SignInButton icon={ShieldCheck} onClick={() => signIn()}>
          Mit Authentik anmelden
        </SignInButton>
      </div>
    </dialog>
  );
}

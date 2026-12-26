import { AccountPanels } from "@/features/admin/AccountPanels";
import { AlbumsTab } from "@/features/admin/AlbumsTab";
import { FriendsTab } from "@/features/admin/FriendsTab";
import { UploadsTab } from "@/features/admin/UploadsTab";
import { WishlistTab } from "@/features/admin/WishlistTab";
import type { AdminPersonDto, AdminUserRowDto } from "@/features/admin/adminApi";
import { formatCount } from "@/features/admin/adminFormat";
import { type AdminTab, TABS, rememberedList } from "@/features/admin/adminSearch";
import {
  Bar,
  CountBadge,
  DARK_BUTTON,
  LoadError,
  PANEL,
  PersonName,
  PersonPicture,
  RowSkeleton,
  StateBlock,
  personName,
} from "@/features/admin/parts";
import { type UserDetailLogic, useUserDetailLogic } from "@/features/admin/useUserDetailLogic";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, UserX } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";

const TAB_NAMES: Record<AdminTab, string> = {
  albums: "Alben",
  wishlist: "Wishlist",
  friends: "Freunde",
  uploads: "Uploads",
};

const CARD = "border-line bg-surface max-md:border-t md:rounded-xl md:border";

/** One account (3a): who it is, and everything in it by tab. */
export function UserDetailPage({ userId }: { readonly userId: string }) {
  const logic = useUserDetailLogic(userId);
  const { user } = logic;

  if (user.data === undefined) {
    return (
      <Page>
        <Breadcrumb
          origin={logic.origin}
          originId={logic.search.from}
          current={logic.missing ? "Unbekanntes Konto" : "…"}
        />
        {logic.missing ? (
          <div className={cn(PANEL, "max-md:mx-4")}>
            <StateBlock
              icon={UserX}
              title="Dieses Konto gibt es nicht"
              detail={`ID ${userId}`}
              action={
                <Link to="/admin" search={rememberedList()} className={DARK_BUTTON}>
                  <ArrowLeft size={14} strokeWidth={2} aria-hidden />
                  Zur Nutzerliste
                </Link>
              }
            >
              Es wurde gelöscht oder die Adresse stimmt nicht. Mit einem Konto verschwinden auch
              seine Alben, Wünsche, Freundschaften und Fotos.
            </StateBlock>
          </div>
        ) : user.isError ? (
          <div className={cn(PANEL, "max-md:mx-4")}>
            <LoadError
              title="Das Konto konnte nicht geladen werden"
              error={user.error}
              at={user.errorUpdatedAt}
              busy={user.isFetching}
              onRetry={() => void user.refetch()}
            >
              Die Angaben zu diesem Konto kamen nicht an.
            </LoadError>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 max-md:px-4">
              <span className="mc-shimmer h-[72px] w-[72px] rounded-full" />
              <Bar className="h-6 w-52" />
            </div>
            <div className={cn(CARD, "mt-6")}>
              <RowSkeleton rows={5} />
            </div>
          </>
        )}
      </Page>
    );
  }

  const summary = user.data.summary ?? {};
  const person = summary.person ?? {};
  return (
    <Page>
      <Breadcrumb origin={logic.origin} originId={logic.search.from} current={personName(person)} />
      <div className="grid items-start gap-4 max-md:px-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_400px_400px]">
        <div className="flex min-w-0 items-center gap-4 md:col-span-2 xl:col-span-1 xl:pt-1.5">
          <PersonPicture person={person} size={72} />
          <div className="min-w-0">
            <h1 className="flex font-serif text-[24px] leading-[1.15] md:text-[30px]">
              <PersonName person={person} className="whitespace-normal break-words" />
            </h1>
            {person.handle != null && (
              <p className="mt-1 truncate text-[14px] text-ink/64">@{person.handle}</p>
            )}
          </div>
        </div>
        <AccountPanels detail={user.data} />
      </div>

      <div className={cn(CARD, "mt-4 overflow-hidden md:mt-[22px]")}>
        <Tabs logic={logic} summary={summary} />
        <div role="tabpanel" id="admin-panel" aria-labelledby={`admin-tab-${logic.tab}`}>
          {logic.tab === "albums" && <AlbumsTab logic={logic} />}
          {logic.tab === "wishlist" && <WishlistTab logic={logic} />}
          {logic.tab === "friends" && <FriendsTab logic={logic} />}
          {logic.tab === "uploads" && <UploadsTab logic={logic} />}
        </div>
      </div>
    </Page>
  );
}

function Page({ children }: { readonly children: ReactNode }) {
  return <div className="pt-4 md:px-9 md:pt-[22px] md:pb-9">{children}</div>;
}

/** Opened from a friends list, the way back goes to that person first (3b). */
function Breadcrumb({
  origin,
  originId,
  current,
}: {
  readonly origin: AdminPersonDto | null | undefined;
  readonly originId: string | undefined;
  readonly current: string;
}) {
  const quiet = "text-ink/64 hover:text-ink hover:underline underline-offset-[3px]";
  return (
    <nav
      aria-label="Pfad"
      className="mb-4 flex min-w-0 items-center gap-2 text-[12.5px] max-md:px-4"
    >
      <ChevronLeft size={15} strokeWidth={2} aria-hidden className="-mr-1 flex-none md:hidden" />
      <Link to="/admin" search={rememberedList()} className={cn(quiet, "flex-none")}>
        Alle Nutzer
      </Link>
      {originId !== undefined && origin != null && (
        <>
          <span aria-hidden className="text-ink/58">
            ›
          </span>
          <Link
            to="/admin/users/$userId"
            params={{ userId: originId }}
            search={{ tab: "friends" }}
            className={cn(quiet, "truncate")}
          >
            {personName(origin)}
          </Link>
        </>
      )}
      <span aria-hidden className="text-ink/58">
        ›
      </span>
      <span aria-current="page" className="truncate font-semibold">
        {current}
      </span>
    </nav>
  );
}

function Tabs({
  logic,
  summary,
}: {
  readonly logic: UserDetailLogic;
  readonly summary: AdminUserRowDto;
}) {
  const counts: Record<AdminTab, number> = {
    albums: summary.copies ?? 0,
    wishlist: summary.wishes ?? 0,
    friends: summary.friends ?? 0,
    uploads: summary.photos ?? 0,
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = TABS[(TABS.indexOf(logic.tab) + step + TABS.length) % TABS.length];
    logic.show({ tab: next });
    document.getElementById(`admin-tab-${next}`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Inhalt des Kontos"
      onKeyDown={onKeyDown}
      className="flex gap-[18px] overflow-x-auto px-4 shadow-[inset_0_-1px_0_rgba(25,23,19,.09)] md:gap-6 md:px-[18px]"
    >
      {TABS.map((tab) => {
        const active = tab === logic.tab;
        return (
          <button
            key={tab}
            id={`admin-tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls="admin-panel"
            tabIndex={active ? 0 : -1}
            onClick={() => logic.show({ tab })}
            className={cn(
              "flex h-11 items-center gap-[7px] whitespace-nowrap text-[13.5px]",
              active
                ? "font-semibold shadow-[inset_0_-2px_0_#191713]"
                : "font-medium text-ink/64 hover:text-ink",
            )}
          >
            {TAB_NAMES[tab]}
            <CountBadge>{formatCount(counts[tab])}</CountBadge>
          </button>
        );
      })}
    </div>
  );
}

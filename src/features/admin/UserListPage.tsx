import type { AdminOverviewDto, AdminUserRowDto, AdminUserSort } from "@/features/admin/adminApi";
import { PAGE_SIZE } from "@/features/admin/adminApi";
import {
  counted,
  formatCount,
  formatDate,
  formatDateTime,
  formatSize,
  signupOrigin,
} from "@/features/admin/adminFormat";
import { SORTS, defaultDirection } from "@/features/admin/adminSearch";
import {
  Bar,
  CAPTION,
  LIGHT_BUTTON,
  LoadError,
  PersonName,
  PersonPicture,
  Pill,
  ROW_LINK,
  RowSkeleton,
  StateBlock,
  personName,
} from "@/features/admin/parts";
import { type UserListLogic, useUserListLogic } from "@/features/admin/useUserListLogic";
import { useWide } from "@/features/admin/useWide";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowUp,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Search,
  SearchX,
  Users,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

const SORT_NAMES: Record<AdminUserSort, readonly [desc: string, asc: string]> = {
  JOINED: ["Beitritt, neueste zuerst", "Beitritt, älteste zuerst"],
  NAME: ["Name, Z bis A", "Name, A bis Z"],
  COPIES: ["Alben, meiste zuerst", "Alben, wenigste zuerst"],
  WISHES: ["Wünsche, meiste zuerst", "Wünsche, wenigste zuerst"],
  FRIENDS: ["Freunde, meiste zuerst", "Freunde, wenigste zuerst"],
  STORAGE: ["Speicher, meister zuerst", "Speicher, wenigster zuerst"],
  LAST_ADDED: ["Zuletzt hinzugefügt, neueste zuerst", "Zuletzt hinzugefügt, älteste zuerst"],
};

/** Every account (2a), and the same as a list on a phone (6a). */
export function UserListPage() {
  const logic = useUserListLogic();
  const wide = useWide();
  const { users, overview } = logic;
  const rows = users.data?.users ?? [];
  const quota =
    overview.data === undefined
      ? 0
      : (overview.data.quotaBytes ?? 0) / Math.max(1, overview.data.users ?? 1);

  return (
    <div className="flex flex-col gap-3 pt-4 md:gap-[18px] md:px-9 md:pt-7 md:pb-9">
      <div className="flex items-baseline gap-3.5 px-4 md:px-0">
        <h1 className="font-serif text-[24px] leading-none md:text-[30px]">Nutzer</h1>
        {users.dataUpdatedAt > 0 && (
          <span className="text-[12.5px] text-ink/64">
            Stand {formatDateTime(users.dataUpdatedAt)}
          </span>
        )}
      </div>

      <Totals overview={overview.data} failed={overview.isError} />

      <div className="flex flex-col gap-2 px-4 md:flex-row md:items-center md:gap-2.5 md:px-0">
        <SearchField
          label="Nutzer suchen"
          placeholder="Name, @handle oder E-Mail suchen"
          value={logic.typed}
          onChange={logic.setTyped}
          className="h-10 md:h-[38px] md:w-[360px]"
        />
        <div className="flex items-center justify-between gap-3 md:flex-1">
          <SortField logic={logic} />
          {users.data !== undefined && (
            <span className="whitespace-nowrap font-medium text-[12.5px] text-ink/64">
              {logic.term === undefined
                ? `${formatCount(users.data.total ?? 0)} Nutzer`
                : counted(users.data.total ?? 0, "Treffer", "Treffer")}
            </span>
          )}
        </div>
      </div>

      <div
        className={cn(
          "overflow-hidden border-line border-t bg-surface md:rounded-xl md:border",
          users.isPlaceholderData && "opacity-60 transition-opacity",
        )}
      >
        {users.data === undefined ? (
          users.isError ? (
            <LoadError
              title="Nutzer konnten nicht geladen werden"
              error={users.error}
              at={users.errorUpdatedAt}
              busy={users.isFetching}
              onRetry={() => void users.refetch()}
            >
              Die Liste kam nicht vom Server zurück.
            </LoadError>
          ) : (
            <RowSkeleton rows={8} round />
          )
        ) : rows.length === 0 ? (
          <NothingFound logic={logic} />
        ) : wide ? (
          <UserTable rows={rows} quota={quota} logic={logic} />
        ) : (
          <ul>
            {rows.map((row) => (
              <UserCard key={row.person?.id} row={row} />
            ))}
          </ul>
        )}
        {rows.length > 0 && <Pager logic={logic} />}
      </div>
    </div>
  );
}

function Totals({
  overview,
  failed,
}: {
  readonly overview: AdminOverviewDto | undefined;
  readonly failed: boolean;
}) {
  // Not worth a block of its own: the list below says what is wrong, and works without this.
  if (failed && overview === undefined) return null;
  const users = overview?.users ?? 0;
  const spread = (total: number, most: number) =>
    users === 0
      ? ""
      : `Ø ${formatCount(Math.round(total / users))} · höchstens ${formatCount(most)}`;
  const tiles: readonly [string, string, string][] =
    overview === undefined
      ? []
      : [
          [
            "Nutzer",
            formatCount(users),
            `${formatCount(overview.usersWithHandle ?? 0)} mit Handle · ${formatCount(overview.usersWithAvatar ?? 0)} mit Profilbild`,
          ],
          [
            "Alben",
            formatCount(overview.copies ?? 0),
            spread(overview.copies ?? 0, overview.mostCopies ?? 0),
          ],
          [
            "Wünsche",
            formatCount(overview.wishes ?? 0),
            spread(overview.wishes ?? 0, overview.mostWishes ?? 0),
          ],
          [
            "Fotos",
            formatCount(overview.photos ?? 0),
            `von ${counted(overview.usersWithPhotos ?? 0, "Nutzer", "Nutzern")}`,
          ],
          [
            "Speicher",
            formatSize(overview.storageBytes ?? 0),
            `von ${formatSize(overview.quotaBytes ?? 0)} Kontingent`,
          ],
        ];

  return (
    <dl className="flex flex-none gap-2 overflow-x-auto px-4 pb-1 md:gap-0 md:overflow-hidden md:rounded-xl md:border md:border-line md:bg-surface md:p-0">
      {overview === undefined
        ? SORTS.slice(0, 5).map((key) => (
            <div key={key} className={TILE}>
              <Bar className="w-12" />
              <Bar className="mt-3 h-5 w-16 rounded" />
              <Bar className="mt-3 h-2 w-28 max-md:hidden" />
            </div>
          ))
        : tiles.map(([label, value, detail]) => (
            <div key={label} className={TILE}>
              <dt className={cn(CAPTION, "max-md:text-[9.5px]")}>{label}</dt>
              <dd className="mt-1 whitespace-nowrap font-serif text-[20px] tabular-nums leading-[1.1] md:mt-1.5 md:text-[28px]">
                {value}
              </dd>
              <dd className="mt-[3px] text-[11.5px] text-ink/64 leading-4 max-md:hidden">
                {detail}
              </dd>
            </div>
          ))}
    </dl>
  );
}

const TILE =
  "flex-none rounded-[10px] border border-line bg-surface px-3 py-2 md:min-w-0 md:flex-1 md:rounded-none md:border-0 md:border-l md:px-[18px] md:py-3.5 md:first:border-l-0";

export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  className,
}: {
  readonly label: string;
  readonly placeholder: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-2 rounded-lg border border-ink/16 bg-surface pr-1.5 pl-3 focus-within:border-ink",
        className,
      )}
    >
      <Search size={15} strokeWidth={1.8} aria-hidden className="flex-none text-ink/64" />
      <input
        type="text"
        inputMode="search"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value !== "") {
            event.preventDefault();
            onChange("");
          }
        }}
        // 16px on a phone, or Safari zooms the page in on focus.
        className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink/58 md:text-[13px]"
      />
      {value !== "" && (
        <button
          type="button"
          aria-label="Suche löschen"
          onClick={() => onChange("")}
          className="flex h-7 w-7 items-center justify-center rounded-md text-ink/64 hover:bg-ink/5"
        >
          <X size={14} strokeWidth={1.8} aria-hidden />
        </button>
      )}
    </div>
  );
}

/** A real select under the drawn one: every option on every device, for free. */
function SortField({ logic }: { readonly logic: UserListLogic }) {
  return (
    <div className="relative flex h-[34px] min-w-0 items-center gap-2 rounded-lg border border-ink/16 bg-surface pr-3 pl-3 font-medium text-[13px] focus-within:border-ink md:h-[38px]">
      <ArrowDownWideNarrow
        size={15}
        strokeWidth={1.8}
        aria-hidden
        className="flex-none text-ink/64"
      />
      <span aria-hidden className="whitespace-nowrap text-ink/64 max-md:hidden">
        Sortiert nach
      </span>
      <span aria-hidden className="truncate">
        {SORT_NAMES[logic.sort][logic.direction === "desc" ? 0 : 1]}
      </span>
      <ChevronDown size={14} strokeWidth={1.8} aria-hidden className="flex-none text-ink/64" />
      <select
        aria-label="Sortiert nach"
        value={`${logic.sort}:${logic.direction}`}
        onChange={(event) => {
          const [sort, direction] = event.target.value.split(":");
          logic.orderBy(sort as AdminUserSort, direction as "asc" | "desc");
        }}
        className="absolute inset-0 cursor-pointer text-[16px] opacity-0"
      >
        {SORTS.flatMap((sort) => {
          const first = defaultDirection(sort);
          return [first, first === "desc" ? "asc" : "desc"].map((direction) => (
            <option key={`${sort}:${direction}`} value={`${sort}:${direction}`}>
              {SORT_NAMES[sort][direction === "desc" ? 0 : 1]}
            </option>
          ));
        })}
      </select>
    </div>
  );
}

const TH =
  "h-[38px] whitespace-nowrap border-line border-b bg-paper px-3 font-semibold text-[11.5px] text-ink/64";
const TD = "h-[52px] px-3 font-medium text-[13px] tabular-nums";

function UserTable({
  rows,
  quota,
  logic,
}: {
  readonly rows: readonly AdminUserRowDto[];
  readonly quota: number;
  readonly logic: UserListLogic;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1080px] border-collapse text-left">
        <thead>
          <tr>
            <SortHeader column="NAME" logic={logic}>
              Nutzer
            </SortHeader>
            <th scope="col" className={TH}>
              E-Mail
            </th>
            <SortHeader column="JOINED" logic={logic}>
              Beigetreten
            </SortHeader>
            <SortHeader column="COPIES" logic={logic} right>
              Alben
            </SortHeader>
            <SortHeader column="WISHES" logic={logic} right>
              Wünsche
            </SortHeader>
            <SortHeader column="FRIENDS" logic={logic} right>
              Freunde
            </SortHeader>
            <th scope="col" className={cn(TH, "text-right")}>
              Fotos
            </th>
            <SortHeader column="STORAGE" logic={logic} right>
              Speicher
            </SortHeader>
            <SortHeader column="LAST_ADDED" logic={logic}>
              Zuletzt hinzugefügt
            </SortHeader>
            <th className={cn(TH, "w-7")} aria-hidden />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <UserRow key={row.person?.id} row={row} quota={quota} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SortHeader({
  column,
  logic,
  right = false,
  children,
}: {
  readonly column: AdminUserSort;
  readonly logic: UserListLogic;
  readonly right?: boolean;
  readonly children: ReactNode;
}) {
  const active = logic.sort === column;
  const Icon = !active ? ChevronsUpDown : logic.direction === "desc" ? ArrowDown : ArrowUp;
  return (
    <th
      scope="col"
      aria-sort={!active ? undefined : logic.direction === "desc" ? "descending" : "ascending"}
      className={cn(TH, right && "text-right")}
    >
      <button
        type="button"
        onClick={() => logic.toggle(column)}
        className={cn(
          "inline-flex h-full items-center gap-1 hover:text-ink",
          right && "flex-row-reverse",
          active && "text-ink",
        )}
      >
        {children}
        <Icon
          size={12}
          strokeWidth={active ? 2.2 : 1.8}
          aria-hidden
          className={active ? "text-accent" : "text-ink/30"}
        />
      </button>
    </th>
  );
}

function UserRow({ row, quota }: { readonly row: AdminUserRowDto; readonly quota: number }) {
  const person = row.person;
  const storage = row.storageBytes ?? 0;
  return (
    <tr className="relative border-line border-b transition-colors hover:bg-ink/3">
      <td className={cn(TD, "max-w-[260px]")}>
        <Link
          to="/admin/users/$userId"
          params={{ userId: person?.id ?? "" }}
          aria-label={`${personName(person)}, ${person?.email ?? ""} öffnen`}
          className={cn("flex min-w-0 items-center gap-2.5", ROW_LINK)}
        >
          <PersonPicture person={person} size={28} />
          <span className="flex min-w-0 flex-col">
            <PersonName person={person} className="font-semibold text-[13.5px] leading-[18px]" />
            {person?.handle != null && (
              <span className="truncate font-normal text-[12px] text-ink/64 leading-4">
                @{person.handle}
              </span>
            )}
          </span>
        </Link>
      </td>
      <td className={cn(TD, "max-w-[290px]")}>
        <Email row={row} />
      </td>
      <td className={cn(TD, "whitespace-nowrap text-ink/64")}>
        {row.joinedAt != null && formatDate(row.joinedAt)}
        <span className="block font-normal text-[12px] leading-4">{signupOrigin(row)}</span>
      </td>
      <Amount value={row.copies} />
      <Amount value={row.wishes} />
      <Amount value={row.friends} />
      <Amount value={row.photos} />
      <td className={cn(TD, "text-right", storage === 0 && "text-ink/45")}>
        {storage === 0 ? (
          "0"
        ) : (
          <div className="flex items-center justify-end gap-2 whitespace-nowrap">
            {formatSize(storage)}
            <Meter share={quota === 0 ? 0 : storage / quota} className="h-1 w-9" />
          </div>
        )}
      </td>
      <td className={cn(TD, "text-ink/64")}>
        {row.lastAddedAt != null && formatDate(row.lastAddedAt)}
      </td>
      <td className="pr-3">
        <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="text-ink/58" />
      </td>
    </tr>
  );
}

/** Most of the table is zeros, so they step back and what is there stands out. */
function Amount({ value }: { readonly value: number | null | undefined }) {
  return (
    <td className={cn(TD, "text-right", (value ?? 0) === 0 && "text-ink/45")}>
      {formatCount(value ?? 0)}
    </td>
  );
}

export function Meter({
  share,
  className,
}: { readonly share: number; readonly className?: string }) {
  return (
    <span aria-hidden className={cn("block overflow-hidden rounded-full bg-ink/7", className)}>
      <span
        className="block h-full bg-accent"
        // Two per cent at the least, or a first photo would not show at all.
        style={{ width: `${Math.min(100, Math.max(2, share * 100))}%` }}
      />
    </span>
  );
}

function Email({ row }: { readonly row: AdminUserRowDto }) {
  const email = row.person?.email ?? "";
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span title={email} className="truncate font-normal text-[12.5px] text-ink/64">
        {email}
      </span>
      {row.emailVerified === true ? (
        <span title="E-Mail bestätigt" className="flex-none text-ink/64">
          <BadgeCheck size={14} strokeWidth={1.8} role="img" aria-label="bestätigt" />
        </span>
      ) : (
        <Pill tone="accent">unbestätigt</Pill>
      )}
    </span>
  );
}

function UserCard({ row }: { readonly row: AdminUserRowDto }) {
  const person = row.person;
  const origin = signupOrigin(row);
  const facts = [
    counted(row.copies ?? 0, "Album", "Alben"),
    counted(row.wishes ?? 0, "Wunsch", "Wünsche"),
    counted(row.friends ?? 0, "Freund", "Freunde"),
    ...((row.storageBytes ?? 0) === 0 ? [] : [formatSize(row.storageBytes ?? 0)]),
    ...(origin === null ? [] : [origin]),
  ];
  return (
    <li className="relative flex gap-2.5 border-line border-b px-4 py-[11px]">
      <PersonPicture person={person} size={36} />
      <div className="min-w-0 flex-1">
        <Link
          to="/admin/users/$userId"
          params={{ userId: person?.id ?? "" }}
          className={cn("flex min-w-0 items-baseline gap-1.5", ROW_LINK)}
        >
          <PersonName person={person} className="font-semibold text-[13.5px] leading-[18px]" />
          {person?.handle != null && (
            <span className="max-w-[45%] flex-none truncate text-[12px] text-ink/64">
              @{person.handle}
            </span>
          )}
        </Link>
        <Email row={row} />
        <p className="mt-0.5 text-[11.5px] text-ink/64">{facts.join(" · ")}</p>
      </div>
      <div className="flex flex-none flex-col items-end gap-2.5 text-[11.5px] text-ink/64 tabular-nums">
        {row.joinedAt != null && formatDate(row.joinedAt)}
        <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="text-ink/58" />
      </div>
    </li>
  );
}

function NothingFound({ logic }: { readonly logic: UserListLogic }) {
  if ((logic.users.data?.total ?? 0) > 0) {
    return (
      <StateBlock
        icon={Users}
        title={`Seite ${logic.page} gibt es nicht`}
        action={
          <button type="button" className={LIGHT_BUTTON} onClick={() => logic.goToPage(1)}>
            Zur ersten Seite
          </button>
        }
      >
        Die Liste endet auf Seite {logic.pages}.
      </StateBlock>
    );
  }
  if (logic.term === undefined) {
    return (
      <StateBlock icon={Users} title="Noch keine Nutzer">
        Sobald sich jemand anmeldet, steht das Konto hier.
      </StateBlock>
    );
  }
  const overview = logic.overview.data;
  const without = (overview?.users ?? 0) - (overview?.usersWithHandle ?? 0);
  return (
    <StateBlock
      icon={SearchX}
      title={`Niemand passt zu „${logic.term}“`}
      action={
        <button type="button" className={LIGHT_BUTTON} onClick={logic.clear}>
          Suche löschen
        </button>
      }
    >
      Gesucht in Name, @handle und E-Mail.
      {without > 0 &&
        ` ${counted(without, "Nutzer hat", "Nutzer haben")} keinen Handle, die findest du über Name oder E-Mail.`}
    </StateBlock>
  );
}

function Pager({ logic }: { readonly logic: UserListLogic }) {
  const { page, pages, goToPage } = logic;
  const button =
    "flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-line disabled:cursor-default disabled:opacity-40 enabled:hover:bg-ink/5";
  return (
    <div className="flex h-[54px] items-center justify-between px-4 text-[12.5px] text-ink/64">
      <span>
        {counted(logic.users.data?.total ?? 0, "Nutzer", "Nutzer")} · {PAGE_SIZE} pro Seite
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Vorherige Seite"
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
          className={button}
        >
          <ChevronLeft size={15} strokeWidth={1.8} aria-hidden />
        </button>
        Seite {page} von {pages}
        <button
          type="button"
          aria-label="Nächste Seite"
          disabled={page >= pages}
          onClick={() => goToPage(page + 1)}
          className={button}
        >
          <ChevronRight size={15} strokeWidth={1.8} aria-hidden />
        </button>
      </span>
    </div>
  );
}

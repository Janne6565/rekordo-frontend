import { AlbumDrawer } from "@/features/admin/AlbumDrawer";
import { SearchField } from "@/features/admin/UserListPage";
import { type AdminCopyDto, copiesQuery } from "@/features/admin/adminApi";
import {
  counted,
  formatCount,
  formatDate,
  formatDateTime,
  formatLabel,
  formatSpan,
} from "@/features/admin/adminFormat";
import {
  ALBUM_FILTERS,
  ALBUM_ORDERS,
  type AlbumFilter,
  type AlbumOrder,
} from "@/features/admin/adminSearch";
import {
  conditionPair,
  isBeforeSignup,
  isPending,
  matchesFilter,
  matchesTerm,
  priceOf,
  sinceSignup,
  sortCopies,
  titleOf,
} from "@/features/admin/albumRows";
import {
  AdminCover,
  EarlyMark,
  LIGHT_BUTTON,
  LoadError,
  Pill,
  ROW_LINK,
  RowSkeleton,
  Stars,
  StateBlock,
} from "@/features/admin/parts";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import type { UserDetailLogic } from "@/features/admin/useUserDetailLogic";
import { useWide } from "@/features/admin/useWide";
import { cn } from "@/lib/utils";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  ChevronRight,
  Disc3,
  EyeOff,
  Pencil,
  ScanBarcode,
  SearchX,
  UserCheck,
} from "lucide-react";
import { Fragment, useState } from "react";

const FILTER_NAMES: Record<AlbumFilter, string> = {
  before: "vor der Registrierung",
  after: "danach",
  hidden: "verborgen",
  manual: "von Hand",
  barcode: "wartet auf Barcode",
};

const ORDER_NAMES: Record<AlbumOrder | "added-desc", string> = {
  "added-desc": "Hinzugefügt, neueste zuerst",
  "added-asc": "Hinzugefügt, älteste zuerst",
  title: "Titel, A bis Z",
  artist: "Künstler, A bis Z",
};

/** How many rows a list starts with, before somebody asks for the rest. */
export const FIRST_ROWS = 12;

interface AlbumSection {
  readonly key: string;
  readonly copies: readonly AdminCopyDto[];
  readonly shown: readonly AdminCopyDto[];
  readonly showAll: () => void;
  readonly one: string;
  readonly many: string;
}

interface SignupLine {
  readonly at: string;
  readonly note: string;
}

export function AlbumsTab({ logic }: { readonly logic: UserDetailLogic }) {
  const { search, show } = logic;
  const query = useAdminQuery(copiesQuery(logic.userId));
  const wide = useWide();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState<readonly string[]>([]);
  const joinedAt = logic.user.data?.summary?.joinedAt;

  if (query.data === undefined) {
    return query.isError ? (
      <LoadError
        title="Alben konnten nicht geladen werden"
        error={query.error}
        at={query.errorUpdatedAt}
        busy={query.isFetching}
        onRetry={() => void query.refetch()}
      >
        Die Liste der Alben kam nicht an. Die anderen Reiter sind davon nicht betroffen.
      </LoadError>
    ) : (
      <RowSkeleton rows={5} />
    );
  }

  const copies = query.data;
  if (copies.length === 0) {
    return (
      <StateBlock icon={Disc3} title="Noch keine Alben">
        Dieses Konto hat bisher nichts in seine Sammlung gelegt.
      </StateBlock>
    );
  }

  const early = copies.filter((copy) => isBeforeSignup(copy, joinedAt)).length;
  const filtered = sortCopies(copies, search.order).filter(
    (copy) => matchesFilter(copy, search.filter, joinedAt) && matchesTerm(copy, term),
  );
  const selected = copies.find((copy) => copy.id === search.album);
  // Reached from a photo, an album may well be outside the filter that is set.
  const around = selected !== undefined && filtered.includes(selected) ? filtered : copies;
  const openAlbum = (album: string | undefined, step?: "push" | "replace") =>
    show({ tab: search.tab, filter: search.filter, order: search.order, album }, step);

  // Signing up is a line through the list while the list runs along the calendar.
  const byDate = search.order === undefined || search.order === "added-asc";
  const divided = early > 0 && byDate && search.filter !== "before" && search.filter !== "after";
  const before = filtered.filter((copy) => isBeforeSignup(copy, joinedAt));
  const after = filtered.filter((copy) => !isBeforeSignup(copy, joinedAt));
  const sections: readonly AlbumSection[] = (
    !divided
      ? [{ key: "all", copies: filtered, one: "weiteres Album", many: "weitere Alben" }]
      : [
          {
            key: "after",
            copies: after,
            one: "weiteres Album nach der Registrierung",
            many: "weitere Alben nach der Registrierung",
          },
          {
            key: "before",
            copies: before,
            one: "weiteres Album vor der Registrierung",
            many: "weitere Alben vor der Registrierung",
          },
        ]
  ).map((section) => ({
    ...section,
    shown:
      open.includes(section.key) || section.copies.length <= FIRST_ROWS
        ? section.copies
        : section.copies.slice(0, divided ? FIRST_ROWS / 2 : FIRST_ROWS),
    showAll: () => setOpen([...open, section.key]),
  }));
  const ordered = search.order === "added-asc" ? [...sections].reverse() : sections;
  const where = search.order === "added-asc" ? ["darunter", "darüber"] : ["darüber", "darunter"];
  const line: SignupLine | null = divided
    ? {
        at: joinedAt ?? "",
        note: [
          after.length === 0 ? "danach nichts" : `${where[0]} ${formatCount(after.length)} danach`,
          before.length === 0
            ? "vorher nichts"
            : `${where[1]} ${formatCount(before.length)} vorher hinzugefügt`,
        ].join(" · "),
      }
    : null;
  // The distance means something next to albums from both sides, and is noise without.
  const measured = early > 0 ? joinedAt : null;

  return (
    <>
      <div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-[18px] md:py-3.5">
        <div className="flex flex-wrap gap-1.5">
          <Chip
            active={search.filter === undefined}
            count={copies.length}
            onClick={() => show({ tab: search.tab, order: search.order })}
          >
            Alle
          </Chip>
          {ALBUM_FILTERS.map((filter) => {
            const count = copies.filter((copy) => matchesFilter(copy, filter, joinedAt)).length;
            // "After" is every album there is unless some came before.
            const idle = count === 0 || (filter === "after" && early === 0);
            if (idle && search.filter !== filter) return null;
            return (
              <Chip
                key={filter}
                active={search.filter === filter}
                count={count}
                onClick={() => show({ tab: search.tab, order: search.order, filter })}
              >
                {FILTER_NAMES[filter]}
              </Chip>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 md:flex-row">
          <SearchField
            label="In Alben suchen"
            placeholder="In Alben suchen"
            value={term}
            onChange={setTerm}
            className="h-10 md:h-8 md:w-52"
          />
          <OrderField
            value={search.order}
            onChange={(order) => show({ tab: search.tab, filter: search.filter, order })}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <StateBlock icon={SearchX} title="Kein Album passt dazu">
          Gesucht in Titel, Künstler, Label, Katalognummer und Barcode.
        </StateBlock>
      ) : wide ? (
        <AlbumTable
          sections={ordered}
          line={line}
          joinedAt={measured}
          onOpen={(id) => openAlbum(id, "push")}
        />
      ) : (
        <ul className="border-line border-t">
          {ordered.map((section, index) => (
            <Fragment key={section.key}>
              {index > 0 && line !== null && (
                <li>
                  <SignupDivider line={line} />
                </li>
              )}
              {section.shown.map((copy) => (
                <AlbumCard
                  key={copy.id}
                  copy={copy}
                  joinedAt={measured}
                  onOpen={(id) => openAlbum(id, "push")}
                />
              ))}
              {section.copies.length > section.shown.length && (
                <li className="border-line border-b last:border-b-0">
                  <MoreInSection section={section} />
                </li>
              )}
            </Fragment>
          ))}
        </ul>
      )}
      {line !== null && (
        <p className="px-4 py-3 text-[11.5px] text-ink/64 md:px-[18px]">
          Zeitpunkte vor der Registrierung kommen von der Uhr des Geräts.
        </p>
      )}

      {selected !== undefined && (
        <AlbumDrawer
          userId={logic.userId}
          joinedAt={joinedAt}
          copy={selected}
          copies={around}
          onSelect={(id) => openAlbum(id)}
          onClose={() => openAlbum(undefined)}
          onPhoto={(photo) => show({ tab: "uploads", photo }, "push")}
        />
      )}
    </>
  );
}

function MoreInSection({ section }: { readonly section: AlbumSection }) {
  return (
    <MoreRows
      rest={section.copies.length - section.shown.length}
      one={section.one}
      many={section.many}
      onClick={section.showAll}
    />
  );
}

function SignupDivider({ line }: { readonly line: SignupLine }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-line border-b bg-accent/10 px-4 py-[9px] text-[12px] text-accent-strong md:px-[18px]">
      <UserCheck size={15} strokeWidth={2} aria-hidden className="flex-none" />
      <span className="font-bold text-[12.5px]">Registrierung · {formatDateTime(line.at)}</span>
      <span aria-hidden className="h-0 flex-1 border-accent border-t-2" />
      <span className="font-medium max-md:w-full">{line.note}</span>
    </div>
  );
}

function OrderField({
  value,
  onChange,
}: {
  readonly value: AlbumOrder | undefined;
  readonly onChange: (order: AlbumOrder | undefined) => void;
}) {
  const orders = ["added-desc", ...ALBUM_ORDERS] as const;
  return (
    <div className="relative flex h-10 items-center gap-2 rounded-lg border border-ink/16 bg-surface px-3 font-medium text-[12.5px] focus-within:border-ink md:h-8">
      <ArrowDownWideNarrow
        size={14}
        strokeWidth={1.8}
        aria-hidden
        className="flex-none text-ink/64"
      />
      <span aria-hidden className="flex-1 whitespace-nowrap">
        {ORDER_NAMES[value ?? "added-desc"]}
      </span>
      <ChevronDown size={14} strokeWidth={1.8} aria-hidden className="flex-none text-ink/64" />
      <select
        aria-label="Alben sortiert nach"
        value={value ?? "added-desc"}
        onChange={(event) =>
          onChange(ALBUM_ORDERS.find((candidate) => candidate === event.target.value))
        }
        className="absolute inset-0 cursor-pointer text-[16px] opacity-0"
      >
        {orders.map((order) => (
          <option key={order} value={order}>
            {ORDER_NAMES[order]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** "14 Min. vorher" under a date, where there is an account to measure against. */
function Distance({
  copy,
  joinedAt,
}: {
  readonly copy: AdminCopyDto;
  readonly joinedAt: string | null | undefined;
}) {
  const since = sinceSignup(copy, joinedAt);
  if (since === null) return null;
  return (
    <span className={cn("block text-[11.5px] leading-4", since < 0 && "text-accent-strong")}>
      {formatSpan(since, true)} {since < 0 ? "vorher" : "danach"}
    </span>
  );
}

export function MoreRows({
  rest,
  one,
  many,
  onClick,
}: {
  readonly rest: number;
  readonly one: string;
  readonly many: string;
  readonly onClick: () => void;
}) {
  if (rest <= 0) return null;
  return (
    <div className="flex justify-center py-3.5">
      <button type="button" className={LIGHT_BUTTON} onClick={onClick}>
        <ChevronDown size={14} strokeWidth={1.8} aria-hidden />
        {counted(rest, one, many)}
      </button>
    </div>
  );
}

export function Chip({
  active,
  count,
  onClick,
  children,
}: {
  readonly active: boolean;
  readonly count: number;
  readonly onClick: () => void;
  readonly children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-7 items-center gap-[5px] whitespace-nowrap rounded-full border px-2.5 font-semibold text-[12px]",
        active
          ? "border-ink bg-ink text-paper"
          : "border-ink/16 bg-surface text-ink/64 hover:text-ink",
      )}
    >
      {children}
      <span className="font-medium opacity-80">{formatCount(count)}</span>
    </button>
  );
}

function Marks({ copy }: { readonly copy: AdminCopyDto }) {
  return (
    <>
      {copy.hidden === true && <Pill icon={EyeOff}>verborgen</Pill>}
      {copy.manual === true && <Pill icon={Pencil}>von Hand eingetragen</Pill>}
      {isPending(copy) && (
        <Pill icon={ScanBarcode} tone="accent">
          wartet auf Barcode
        </Pill>
      )}
    </>
  );
}

export const ALBUM_TH =
  "h-[38px] whitespace-nowrap border-line border-y bg-paper px-3 text-left font-semibold text-[11.5px] text-ink/64 first:pl-[18px]";
export const ALBUM_TD = "px-3 py-2 font-medium text-[12.5px] tabular-nums first:pl-[18px]";

function AlbumTable({
  sections,
  line,
  joinedAt,
  onOpen,
}: {
  readonly sections: readonly AlbumSection[];
  readonly line: SignupLine | null;
  readonly joinedAt: string | null | undefined;
  readonly onOpen: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] border-collapse">
        <thead>
          <tr>
            {["Album", "Jahr", "Format", "Zustand", "Bewertung"].map((name) => (
              <th key={name} scope="col" className={ALBUM_TH}>
                {name}
              </th>
            ))}
            <th scope="col" className={cn(ALBUM_TH, "text-right")}>
              Preis
            </th>
            <th scope="col" className={ALBUM_TH}>
              Hinzugefügt
            </th>
            <th className={cn(ALBUM_TH, "w-8")} aria-hidden />
          </tr>
        </thead>
        <tbody>
          {sections.map((section, index) => (
            <Fragment key={section.key}>
              {index > 0 && line !== null && (
                <tr>
                  <td colSpan={8} className="p-0">
                    <SignupDivider line={line} />
                  </td>
                </tr>
              )}
              {section.shown.map((copy) => (
                <tr
                  key={copy.id}
                  className="relative border-line border-b transition-colors last:border-b-0 hover:bg-ink/3"
                >
                  <td className={ALBUM_TD}>
                    <button
                      type="button"
                      aria-label={`${titleOf(copy)} öffnen`}
                      onClick={() => onOpen(copy.id ?? "")}
                      className={cn("flex min-w-0 items-center gap-3 text-left", ROW_LINK)}
                    >
                      <AdminCover
                        url={copy.coverArtUrl}
                        format={copy.format}
                        pendingBarcode={copy.pendingBarcode}
                        size={40}
                      />
                      <span className="flex min-w-0 max-w-[420px] flex-col items-start">
                        <RecordTitle record={copy} />
                        <span className="mt-0.5 flex flex-wrap gap-1 empty:hidden">
                          <Marks copy={copy} />
                        </span>
                      </span>
                    </button>
                  </td>
                  <td className={cn(ALBUM_TD, "text-ink/64")}>{copy.year}</td>
                  <td className={ALBUM_TD}>{formatLabel(copy.format)}</td>
                  <td className={cn(ALBUM_TD, "whitespace-nowrap text-ink/64")}>
                    {conditionPair(copy)}
                  </td>
                  <td className={ALBUM_TD}>
                    {copy.rating != null && <Stars rating={copy.rating} />}
                  </td>
                  <td className={cn(ALBUM_TD, "whitespace-nowrap text-right")}>{priceOf(copy)}</td>
                  <td className={cn(ALBUM_TD, "whitespace-nowrap text-ink/64")}>
                    {copy.createdAt != null &&
                      (joinedAt == null ? (
                        formatDate(copy.createdAt)
                      ) : (
                        <span className="flex items-center gap-1.5">
                          {formatDateTime(copy.createdAt)}
                          {isBeforeSignup(copy, joinedAt) && (
                            <EarlyMark label="vor der Registrierung hinzugefügt" />
                          )}
                        </span>
                      ))}
                    <Distance copy={copy} joinedAt={joinedAt} />
                  </td>
                  <td className="pr-3">
                    <ChevronRight
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden
                      className="text-ink/58"
                    />
                  </td>
                </tr>
              ))}
              {section.copies.length > section.shown.length && (
                <tr className="border-line border-b last:border-b-0">
                  <td colSpan={8} className="p-0">
                    <MoreInSection section={section} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Title over artist, or the bare number while that is all there is. */
export function RecordTitle({
  record,
}: {
  readonly record: {
    readonly title?: string | null;
    readonly artistName?: string | null;
    readonly pendingBarcode?: string | null;
  };
}) {
  const title = titleOf(record);
  const pending = isPending(record);
  const under = pending ? "Noch kein Titel, nur Barcode" : record.artistName;
  return (
    <>
      <span
        title={title}
        className={cn(
          "block max-w-full truncate",
          pending
            ? "font-mono text-[13px] leading-[18px]"
            : "font-serif text-[15.5px] leading-[19px]",
        )}
      >
        {title}
      </span>
      {under != null && under !== "" && (
        <span
          title={under}
          className="block max-w-full truncate font-medium text-[12px] text-ink/64 leading-4"
        >
          {under}
        </span>
      )}
    </>
  );
}

function AlbumCard({
  copy,
  joinedAt,
  onOpen,
}: {
  readonly copy: AdminCopyDto;
  readonly joinedAt: string | null | undefined;
  readonly onOpen: (id: string) => void;
}) {
  const facts = [formatLabel(copy.format), copy.year, priceOf(copy)].filter((fact) => fact != null);
  return (
    <li className="relative flex items-center gap-3 border-line border-b px-4 py-2.5">
      <AdminCover
        url={copy.coverArtUrl}
        format={copy.format}
        pendingBarcode={copy.pendingBarcode}
        size={44}
      />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpen(copy.id ?? "")}
          className={cn("block w-full min-w-0 text-left", ROW_LINK)}
        >
          <RecordTitle record={copy} />
        </button>
        <div className="mt-[3px] flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink/64">
          {facts.length > 0 && <span>{facts.join(" · ")}</span>}
          <Marks copy={copy} />
        </div>
      </div>
      {joinedAt != null && copy.createdAt != null && (
        <div
          className={cn(
            "flex-none text-right text-[11.5px] text-ink/64 tabular-nums leading-4",
            isBeforeSignup(copy, joinedAt) && "text-accent-strong",
          )}
        >
          {formatDate(copy.createdAt)}
          <Distance copy={copy} joinedAt={joinedAt} />
        </div>
      )}
      <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="flex-none text-ink/58" />
    </li>
  );
}

export { Marks as AlbumMarks };

import { AlbumDrawer } from "@/features/admin/AlbumDrawer";
import { SearchField } from "@/features/admin/UserListPage";
import { type AdminCopyDto, copiesQuery } from "@/features/admin/adminApi";
import { counted, formatCount, formatDate, formatLabel } from "@/features/admin/adminFormat";
import { ALBUM_FILTERS, type AlbumFilter } from "@/features/admin/adminSearch";
import {
  conditionPair,
  isPending,
  matchesFilter,
  matchesTerm,
  priceOf,
  titleOf,
} from "@/features/admin/albumRows";
import {
  AdminCover,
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
  ChevronDown,
  ChevronRight,
  Disc3,
  EyeOff,
  Pencil,
  ScanBarcode,
  SearchX,
} from "lucide-react";
import { useState } from "react";

const FILTER_NAMES: Record<AlbumFilter, string> = {
  hidden: "verborgen",
  manual: "von Hand",
  barcode: "wartet auf Barcode",
};

/** How many rows a list starts with, before somebody asks for the rest. */
export const FIRST_ROWS = 12;

export function AlbumsTab({ logic }: { readonly logic: UserDetailLogic }) {
  const { search, show } = logic;
  const query = useAdminQuery(copiesQuery(logic.userId));
  const wide = useWide();
  const [term, setTerm] = useState("");
  const [all, setAll] = useState(false);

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

  const filtered = copies.filter(
    (copy) => matchesFilter(copy, search.filter) && matchesTerm(copy, term),
  );
  const shown = all ? filtered : filtered.slice(0, FIRST_ROWS);
  const open = copies.find((copy) => copy.id === search.album);
  // Reached from a photo, an album may well be outside the filter that is set.
  const around = open !== undefined && filtered.includes(open) ? filtered : copies;
  const openAlbum = (album: string | undefined, step?: "push" | "replace") =>
    show({ tab: search.tab, filter: search.filter, album }, step);

  return (
    <>
      <div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-[18px] md:py-3.5">
        <div className="flex flex-wrap gap-1.5">
          <Chip
            active={search.filter === undefined}
            count={copies.length}
            onClick={() => show({ tab: search.tab })}
          >
            Alle
          </Chip>
          {ALBUM_FILTERS.map((filter) => {
            const count = copies.filter((copy) => matchesFilter(copy, filter)).length;
            if (count === 0 && search.filter !== filter) return null;
            return (
              <Chip
                key={filter}
                active={search.filter === filter}
                count={count}
                onClick={() => show({ tab: search.tab, filter })}
              >
                {FILTER_NAMES[filter]}
              </Chip>
            );
          })}
        </div>
        <SearchField
          label="In Alben suchen"
          placeholder="In Alben suchen"
          value={term}
          onChange={setTerm}
          className="h-10 md:h-8 md:w-60"
        />
      </div>

      {filtered.length === 0 ? (
        <StateBlock icon={SearchX} title="Kein Album passt dazu">
          Gesucht in Titel, Künstler, Label, Katalognummer und Barcode.
        </StateBlock>
      ) : wide ? (
        <AlbumTable copies={shown} onOpen={(id) => openAlbum(id, "push")} />
      ) : (
        <ul className="border-line border-t">
          {shown.map((copy) => (
            <AlbumCard key={copy.id} copy={copy} onOpen={(id) => openAlbum(id, "push")} />
          ))}
        </ul>
      )}
      <MoreRows
        rest={filtered.length - shown.length}
        one="weiteres Album"
        many="weitere Alben"
        onClick={() => setAll(true)}
      />

      {open !== undefined && (
        <AlbumDrawer
          userId={logic.userId}
          copy={open}
          copies={around}
          onSelect={(id) => openAlbum(id)}
          onClose={() => openAlbum(undefined)}
          onPhoto={(photo) => show({ tab: "uploads", photo }, "push")}
        />
      )}
    </>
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
  copies,
  onOpen,
}: {
  readonly copies: readonly AdminCopyDto[];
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
          {copies.map((copy) => (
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
              <td className={ALBUM_TD}>{copy.rating != null && <Stars rating={copy.rating} />}</td>
              <td className={cn(ALBUM_TD, "whitespace-nowrap text-right")}>{priceOf(copy)}</td>
              <td className={cn(ALBUM_TD, "text-ink/64")}>
                {copy.createdAt != null && formatDate(copy.createdAt)}
              </td>
              <td className="pr-3">
                <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="text-ink/58" />
              </td>
            </tr>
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
  onOpen,
}: {
  readonly copy: AdminCopyDto;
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
      <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="flex-none text-ink/58" />
    </li>
  );
}

export { Marks as AlbumMarks };

import {
  ALBUM_TD,
  ALBUM_TH,
  Chip,
  FIRST_ROWS,
  MoreRows,
  RecordTitle,
} from "@/features/admin/AlbumsTab";
import { type AdminWishDto, wishesQuery } from "@/features/admin/adminApi";
import { formatDate, formatLabel } from "@/features/admin/adminFormat";
import { isPending } from "@/features/admin/albumRows";
import { AdminCover, LoadError, Pill, RowSkeleton, StateBlock } from "@/features/admin/parts";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import type { UserDetailLogic } from "@/features/admin/useUserDetailLogic";
import { useWide } from "@/features/admin/useWide";
import { cn } from "@/lib/utils";
import { Heart, ScanBarcode } from "lucide-react";
import { useCallback, useState } from "react";

export function WishlistTab({ logic }: { readonly logic: UserDetailLogic }) {
  const { search } = logic;
  const query = useAdminQuery(wishesQuery(logic.userId));
  const wide = useWide();
  // Coming from a photo, the wish it belongs to may be further down than the first rows.
  const [all, setAll] = useState(search.wish !== undefined);
  const [pendingOnly, setPendingOnly] = useState(false);

  if (query.data === undefined) {
    return query.isError ? (
      <LoadError
        title="Wünsche konnten nicht geladen werden"
        error={query.error}
        at={query.errorUpdatedAt}
        busy={query.isFetching}
        onRetry={() => void query.refetch()}
      >
        Die Wishlist kam nicht an. Die anderen Reiter sind davon nicht betroffen.
      </LoadError>
    ) : (
      <RowSkeleton rows={4} />
    );
  }

  const wishes = query.data;
  if (wishes.length === 0) {
    return (
      <StateBlock icon={Heart} title="Keine Wünsche">
        Auf der Wishlist steht nichts.
      </StateBlock>
    );
  }
  const pending = wishes.filter(isPending);
  const listed = pendingOnly ? pending : wishes;
  const shown = all ? listed : listed.slice(0, FIRST_ROWS);

  return (
    <>
      {pending.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 py-3 md:px-[18px] md:py-3.5">
          <Chip active={!pendingOnly} count={wishes.length} onClick={() => setPendingOnly(false)}>
            Alle
          </Chip>
          <Chip active={pendingOnly} count={pending.length} onClick={() => setPendingOnly(true)}>
            wartet auf Barcode
          </Chip>
        </div>
      )}
      {wide ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr>
                {["Wunsch", "Jahr", "Gewünschtes Format", "Notiz", "Hinzugefügt"].map((name) => (
                  <th key={name} scope="col" className={ALBUM_TH}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((wish) => (
                <WishRow key={wish.id} wish={wish} marked={wish.id === search.wish} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="border-line border-t">
          {shown.map((wish) => (
            <WishCard key={wish.id} wish={wish} marked={wish.id === search.wish} />
          ))}
        </ul>
      )}
      <MoreRows
        rest={listed.length - shown.length}
        one="weiterer Wunsch"
        many="weitere Wünsche"
        onClick={() => setAll(true)}
      />
    </>
  );
}

/** Brings the wish somebody jumped to into view, once, when it is first drawn. */
function useScrollTo(marked: boolean) {
  return useCallback(
    (element: HTMLElement | null) => {
      if (marked) element?.scrollIntoView?.({ block: "center" });
    },
    [marked],
  );
}

interface WishProps {
  readonly wish: AdminWishDto;
  readonly marked: boolean;
}

function WishRow({ wish, marked }: WishProps) {
  const ref = useScrollTo(marked);
  return (
    <tr
      ref={ref}
      aria-current={marked || undefined}
      className={cn("border-line border-b last:border-b-0", marked && "bg-accent/10")}
    >
      <td className={ALBUM_TD}>
        <div className="flex min-w-0 items-center gap-3">
          <WishCover wish={wish} size={40} />
          <div className="flex min-w-0 max-w-[420px] flex-col items-start">
            <RecordTitle record={wish} />
            <PendingMark wish={wish} />
          </div>
        </div>
      </td>
      <td className={cn(ALBUM_TD, "text-ink/64")}>{wish.year}</td>
      <td className={ALBUM_TD}>{formatLabel(wish.desiredFormat) ?? <AnyFormat />}</td>
      <td className={cn(ALBUM_TD, "max-w-[360px] whitespace-pre-wrap break-words text-ink/64")}>
        {wish.note}
      </td>
      <td className={cn(ALBUM_TD, "text-ink/64")}>
        {wish.createdAt != null && formatDate(wish.createdAt)}
      </td>
    </tr>
  );
}

function WishCard({ wish, marked }: WishProps) {
  const ref = useScrollTo(marked);
  const facts = [
    `Format: ${formatLabel(wish.desiredFormat) ?? "egal"}`,
    wish.year,
    wish.createdAt == null ? null : formatDate(wish.createdAt),
  ].filter((fact) => fact != null);
  return (
    <li
      ref={ref}
      aria-current={marked || undefined}
      className={cn("flex gap-3 border-line border-b px-4 py-2.5", marked && "bg-accent/10")}
    >
      <WishCover wish={wish} size={44} />
      <div className="min-w-0 flex-1">
        <RecordTitle record={wish} />
        <p className="mt-[3px] text-[11.5px] text-ink/64">{facts.join(" · ")}</p>
        <PendingMark wish={wish} />
        {wish.note != null && wish.note !== "" && (
          <p className="mt-1 whitespace-pre-wrap break-words text-[12.5px] leading-[18px]">
            {wish.note}
          </p>
        )}
      </div>
    </li>
  );
}

function WishCover({ wish, size }: { readonly wish: AdminWishDto; readonly size: number }) {
  return (
    <AdminCover
      url={wish.coverArtUrl}
      format={wish.desiredFormat}
      pendingBarcode={wish.pendingBarcode}
      size={size}
    />
  );
}

function PendingMark({ wish }: { readonly wish: AdminWishDto }) {
  if (!isPending(wish)) return null;
  return (
    <span className="mt-0.5 block">
      <Pill icon={ScanBarcode} tone="accent">
        wartet auf Barcode
      </Pill>
    </span>
  );
}

function AnyFormat() {
  return <span className="text-ink/64">egal</span>;
}

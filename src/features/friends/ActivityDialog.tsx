import type { ActivityEntryDto, ActivityItemDto } from "@/api/generated/rekordoAPI.schemas";
import { ReleaseArt } from "@/components/ReleaseArt";
import { Modal, useModalDismiss } from "@/components/ui";
import { Avatar } from "@/features/friends/Avatar";
import { formatBreakdown, itemsOf, totalOf } from "@/features/friends/activityItems";
import { FORMAT_LABELS } from "@janne6565/rekordo-shared";
import { useNavigate } from "@tanstack/react-router";
import i18n from "i18next";
import { Check, ChevronRight, EyeOff, Heart, LibraryBig, X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";

/**
 * The friend activity dialog: what a feed line was about, in full.
 *
 * One dialog for every line about a record. A grouped line (several copies added by hand
 * within two hours) lists each record; a single line shows one large cover. Header and
 * footer are the same in both. 520px and centred on the web; a bottom sheet on a phone.
 * Everything comes from the feed entry itself, so there is nothing to wait for.
 */
export function ActivityDialog({
  entry,
  sentence,
  dayLabel,
  onClose,
}: {
  readonly entry: ActivityEntryDto;
  /** The feed line's own sentence, so the dialog and the line can never disagree. */
  readonly sentence: ReactNode;
  /** "Today", "Yesterday" or a date, worded the way the feed's day headings are. */
  readonly dayLabel: (at: Date) => string;
  readonly onClose: () => void;
}) {
  const titleId = useId();
  return (
    <Modal onClose={onClose} labelledBy={titleId} width="520px" align="center" phoneSheet>
      <Body
        entry={entry}
        sentence={sentence}
        dayLabel={dayLabel}
        titleId={titleId}
        onClose={onClose}
      />
    </Modal>
  );
}

function Body({
  entry,
  sentence,
  dayLabel,
  titleId,
  onClose,
}: {
  readonly entry: ActivityEntryDto;
  readonly sentence: ReactNode;
  readonly dayLabel: (at: Date) => string;
  readonly titleId: string;
  readonly onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dismiss = useModalDismiss(onClose);

  const name = entry.actor?.displayName ?? entry.actor?.handle ?? "";
  const handle = entry.actor?.handle ?? "";
  const grouped = totalOf(entry) > 1;
  const items = itemsOf(entry);
  const wish = entry.type === "WISH_ADDED";
  const clock = (at: string) =>
    new Date(at).toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" });

  /* Leaving goes through the dialog's own exit first, then to the record. */
  const go = (to: () => void) => {
    dismiss();
    to();
  };
  const toShelf = (copy?: string) =>
    go(() => void navigate({ to: "/friends/$handle", params: { handle }, search: { copy } }));
  const toWishlist = (wishId?: string) =>
    go(
      () =>
        void navigate({
          to: "/friends/$handle/wishlist",
          params: { handle },
          search: { wish: wishId },
        }),
    );

  const first = items[0];

  return (
    <>
      <div className="flex-none px-6 pt-[22px] pb-3.5 max-sm:px-5 max-sm:pt-3">
        <div className="flex items-start gap-3">
          <Avatar name={name} src={entry.actor?.avatarUrl} size={40} />
          <div className="min-w-0 flex-1 pt-px">
            <h2
              id={titleId}
              className="text-[15px] leading-[21px] font-normal text-pretty text-ink"
            >
              {sentence}
            </h2>
            <p className="mt-[3px] text-[12px] leading-4 text-ink-muted">
              {whenOf(entry, items, dayLabel, clock)}
            </p>
          </div>
          <button
            type="button"
            aria-label={t("friends.sheet.close")}
            onClick={dismiss}
            className="-mt-0.5 -mr-1 ml-1 flex h-8 w-8 flex-none items-center justify-center rounded-full border border-line text-ink-muted transition-colors hover:bg-canvas"
          >
            <X size={15} strokeWidth={1.8} />
          </button>
        </div>
        {grouped && items.length > 0 && (
          <div className="mt-3 ml-[52px] flex flex-wrap gap-1.5">
            {formatBreakdown(items).map(([format, count]) => (
              <span
                key={format}
                className="inline-flex h-6 items-center gap-1 rounded-full border border-line px-[9px] text-[11.5px] text-ink-muted"
              >
                <b className="font-bold text-ink">{count}</b>
                {formatLabel(format)}
              </span>
            ))}
          </div>
        )}
      </div>

      {grouped ? (
        <div className="min-h-0 flex-1 overflow-y-auto pt-1 pb-2.5">
          {items.map((item, index) => (
            <Row
              key={item.subjectId ?? index}
              item={item}
              last={index === items.length - 1}
              time={item.occurredAt ? clock(item.occurredAt) : null}
              onOpen={
                handle !== "" && item.subjectId
                  ? () => toShelf(item.subjectId ?? undefined)
                  : undefined
              }
            />
          ))}
          {(entry.hiddenCount ?? 0) > 0 && (
            <div className="flex items-center gap-2.5 px-6 pt-3.5 pb-1.5 max-sm:px-5">
              <span className="flex w-12 flex-none justify-center text-ink-muted">
                <EyeOff size={15} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="text-[12.5px] leading-[17px] text-ink-muted">
                {t("friends.sheet.hidden", { count: entry.hiddenCount ?? 0 })}
              </span>
            </div>
          )}
        </div>
      ) : (
        first !== undefined && <Single entry={entry} item={first} />
      )}

      {handle !== "" && (
        <div className="flex-none border-t border-line px-6 pt-3.5 pb-6 max-sm:px-5">
          {grouped ? (
            <button
              type="button"
              onClick={() => toShelf()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-ink/15 bg-surface text-[14.5px] font-semibold text-ink transition-colors hover:bg-canvas"
            >
              <LibraryBig size={16} strokeWidth={1.8} aria-hidden />
              {t("friends.sheet.openShelf", { name })}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  wish
                    ? toWishlist(first?.subjectId ?? undefined)
                    : toShelf(first?.subjectId ?? undefined)
                }
                className="flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-[14.5px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-accent-hover"
              >
                {wish ? (
                  <Heart size={16} strokeWidth={1.9} aria-hidden />
                ) : (
                  <LibraryBig size={16} strokeWidth={1.9} aria-hidden />
                )}
                {wish
                  ? t("friends.sheet.viewWishlist", { name })
                  : t("friends.sheet.viewShelf", { name })}
              </button>
              <button
                type="button"
                onClick={() => toShelf()}
                className="mx-auto mt-3 block py-1.5 text-[13px] font-semibold text-ink underline decoration-ink/15 underline-offset-[3px]"
              >
                {t("friends.sheet.openProfile", { name })}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

/** One record of a grouped line: the whole row opens that copy on their shelf. */
function Row({
  item,
  last,
  time,
  onOpen,
}: {
  readonly item: ActivityItemDto;
  readonly last: boolean;
  readonly time: string | null;
  readonly onOpen?: () => void;
}) {
  const body = (
    <>
      <ReleaseArt
        release={{ coverArtUrl: item.coverArtUrl ?? null, format: item.format ?? undefined }}
        className="h-12 w-12 flex-none rounded-[3px]"
        loading="lazy"
      />
      <span
        className={`flex min-w-0 flex-1 items-center gap-2 self-stretch ${last ? "" : "border-b border-line"}`}
      >
        <span className="min-w-0 flex-1 py-2.5">
          <span className="block truncate font-serif text-[16.5px] leading-5 text-ink">
            {item.title}
          </span>
          {item.artistName && (
            <span className="block truncate text-[12.5px] leading-[17px] font-medium text-ink/85">
              {item.artistName}
            </span>
          )}
          <span className="block text-[11.5px] leading-[15px] text-ink-muted">{metaOf(item)}</span>
        </span>
        {time && <span className="flex-none font-mono text-[11px] text-ink-muted">{time}</span>}
        {onOpen && (
          <ChevronRight
            size={16}
            strokeWidth={1.75}
            className="flex-none text-ink/60"
            aria-hidden
          />
        )}
      </span>
    </>
  );
  const shell = "flex min-h-[68px] w-full items-center gap-3 pr-3.5 pl-6 text-left max-sm:pl-5";
  if (!onOpen) return <div className={shell}>{body}</div>;
  return (
    <button type="button" onClick={onOpen} className={`${shell} transition-colors hover:bg-canvas`}>
      {body}
    </button>
  );
}

/** A single line: one large cover, and for a wish the format it is hunted in. */
function Single({
  entry,
  item,
}: { readonly entry: ActivityEntryDto; readonly item: ActivityItemDto }) {
  const { t, i18n } = useTranslation();
  const fulfilled = entry.type === "WISH_FULFILLED";
  const wish = entry.type === "WISH_ADDED";
  const meta = wish ? (item.year?.toString() ?? "") : metaOf(item);

  return (
    <div className="flex flex-none flex-col items-center px-5 pt-2.5 pb-[26px] text-center">
      <div className="relative">
        <ReleaseArt
          release={{ coverArtUrl: item.coverArtUrl ?? null, format: item.format ?? undefined }}
          className="h-[184px] w-[184px] rounded-[5px]"
        />
        {fulfilled && (
          <span
            aria-hidden
            className="absolute -right-[9px] -bottom-[9px] flex h-[30px] w-[30px] items-center justify-center rounded-full bg-accent text-white shadow-[0_0_0_3px_var(--color-paper)]"
          >
            <Check size={15} strokeWidth={2.4} />
          </span>
        )}
      </div>
      <p className="mt-5 font-serif text-[26px] leading-[1.15] text-balance text-ink">
        {item.title}
      </p>
      {item.artistName && (
        <p className="mt-1 text-[14px] leading-5 font-medium text-ink/85">{item.artistName}</p>
      )}
      {meta !== "" && <p className="mt-0.5 text-[12.5px] leading-[18px] text-ink-muted">{meta}</p>}
      {wish && (
        <span className="mt-3.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-ink/15 px-3 text-[12px] font-medium text-ink-muted">
          <Heart size={13} strokeWidth={1.9} aria-hidden />
          {item.format
            ? t("friends.sheet.wantedOn", { format: formatLabel(item.format) })
            : t("friends.sheet.anyFormat")}
        </span>
      )}
      {fulfilled && (
        <span className="mt-3.5 inline-flex h-7 items-center gap-1.5 rounded-full bg-accent/10 px-3 text-[12px] font-semibold text-accent-strong">
          <Heart size={13} strokeWidth={2.1} fill="currentColor" aria-hidden />
          {t("friends.sheet.wasWished")}
          {entry.wishedSince && (
            <span className="font-normal opacity-85">
              {t("friends.sheet.wishedSince", {
                date: new Date(entry.wishedSince).toLocaleDateString(i18n.language, {
                  day: "numeric",
                  month: "long",
                }),
              })}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function formatLabel(format: string): string {
  return FORMAT_LABELS[format as keyof typeof FORMAT_LABELS] ?? format;
}

function metaOf(item: ActivityItemDto): string {
  return [item.format ? formatLabel(item.format) : undefined, item.year?.toString()]
    .filter(Boolean)
    .join(" · ");
}

/** "Today, 14:02" for one record, "Today, 14:02–15:40" for a burst. */
function whenOf(
  entry: ActivityEntryDto,
  items: readonly ActivityItemDto[],
  dayLabel: (at: Date) => string,
  clock: (at: string) => string,
): string {
  const times = items
    .map((item) => item.occurredAt)
    .filter((at): at is string => Boolean(at))
    .map((at) => new Date(at).getTime());
  if (times.length === 0 && entry.occurredAt) times.push(new Date(entry.occurredAt).getTime());
  if (times.length === 0) return "";
  const latest = new Date(Math.max(...times));
  const earliest = new Date(Math.min(...times));
  const day = dayLabel(latest);
  const to = clock(latest.toISOString());
  if (earliest.getTime() === latest.getTime()) return i18n.t("friends.sheet.at", { day, time: to });
  return i18n.t("friends.sheet.span", { day, from: clock(earliest.toISOString()), to });
}

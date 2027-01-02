import { STARS, starFill } from "@/domain/rating";
import { describeFailure } from "@/features/admin/adminApi";
import type { AdminPersonDto } from "@/features/admin/adminApi";
import { Avatar } from "@/features/friends/Avatar";
import { cn } from "@/lib/utils";
import {
  CassetteTape,
  Disc,
  Disc3,
  History,
  ImageOff,
  type LucideIcon,
  RotateCw,
  ScanBarcode,
  TriangleAlert,
  User,
} from "lucide-react";
import { type ReactNode, useState } from "react";

/** The small capitals over a group of values. */
export const CAPTION =
  "font-mono text-[10.5px] font-semibold uppercase tracking-[.08em] text-ink/58";

export const PANEL = "rounded-xl border border-line bg-surface";

/** A row's link stretched over the whole row, which needs `relative` to hold it. */
export const ROW_LINK =
  "after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink";

export function CountBadge({ children }: { readonly children: ReactNode }) {
  return (
    <span className="rounded-full bg-ink/7 px-1.5 py-0.5 font-medium font-mono text-[11px] text-ink/64 leading-none">
      {children}
    </span>
  );
}

export function Pill({
  icon: Icon,
  tone = "quiet",
  children,
}: {
  readonly icon?: LucideIcon;
  readonly tone?: "quiet" | "accent";
  readonly children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 flex-none items-center gap-1 whitespace-nowrap rounded-full px-2 font-semibold text-[11px]",
        tone === "accent"
          ? "bg-accent/10 text-accent-strong"
          : "border border-ink/16 bg-surface text-ink/64",
      )}
    >
      {Icon !== undefined && <Icon size={11} strokeWidth={2} aria-hidden />}
      {children}
    </span>
  );
}

/** On a date that is older than the account it belongs to, or stands for one. */
export function EarlyMark({ label }: { readonly label: string }) {
  return (
    <span title={label} className="inline-flex flex-none text-accent">
      <History size={13} strokeWidth={2} role="img" aria-label={label} />
    </span>
  );
}

/** Their picture, their initials, or a figure for an account that never gave a name. */
export function PersonPicture({
  person,
  size,
}: {
  readonly person: AdminPersonDto | null | undefined;
  readonly size: number;
}) {
  const name = person?.displayName ?? person?.handle;
  if (name == null && person?.avatarUrl == null) {
    return (
      <div
        aria-hidden
        className="flex flex-none items-center justify-center rounded-full bg-[#ebe7e0] text-ink/45 shadow-[inset_0_0_0_1px_rgba(25,23,19,.08)]"
        style={{ width: size, height: size }}
      >
        <User size={Math.round(size * 0.5)} strokeWidth={1.7} />
      </div>
    );
  }
  return <Avatar name={name ?? ""} src={person?.avatarUrl} size={size} />;
}

export const NO_NAME = "Ohne Namen";

export function personName(person: AdminPersonDto | null | undefined): string {
  return person?.displayName ?? (person?.handle == null ? NO_NAME : `@${person.handle}`);
}

export function PersonName({
  person,
  className,
}: {
  readonly person: AdminPersonDto | null | undefined;
  readonly className?: string;
}) {
  const name = person?.displayName;
  return (
    <span
      title={name ?? undefined}
      className={cn("truncate", name == null && "pr-0.5 font-normal text-ink/64 italic", className)}
    >
      {name ?? NO_NAME}
    </span>
  );
}

export function Stars({ rating, size = 12 }: { readonly rating: number; readonly size?: number }) {
  return (
    <span
      role="img"
      aria-label={`${rating.toLocaleString("de-DE")} von 5 Sternen`}
      className="inline-flex items-center gap-px"
    >
      {STARS.map((star) => (
        <Star key={star} fill={starFill(star, rating)} size={size} />
      ))}
    </span>
  );
}

const STAR = "M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z";

function Star({
  fill,
  size,
}: { readonly fill: ReturnType<typeof starFill>; readonly size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <path d={STAR} className={fill === "full" ? "fill-ink" : "fill-ink/16"} />
      {fill === "half" && <path d={STAR} className="fill-ink [clip-path:inset(0_50%_0_0)]" />}
    </svg>
  );
}

/**
 * A sleeve, or a statement of why there is none.
 *
 * Unlike on the shelf, "there is no cover" and "the cover did not load" look different here:
 * the second is something to go and fix.
 */
export function AdminCover({
  url,
  format,
  pendingBarcode,
  size,
}: {
  readonly url: string | null | undefined;
  readonly format: string | null | undefined;
  readonly pendingBarcode: string | null | undefined;
  readonly size: number;
}) {
  const [state, setState] = useState<{ url: string; ok: boolean } | null>(null);
  const missing = url == null || url === "";
  const settled = state !== null && state.url === url ? state.ok : null;
  const icon = Math.round(size * (size > 60 ? 0.38 : 0.45));

  const [Icon, label] =
    missing && pendingBarcode != null
      ? ([ScanBarcode, "Wartet auf Barcode"] as const)
      : missing
        ? ([
            format === "CD" ? Disc : format === "CASSETTE" ? CassetteTape : Disc3,
            "Kein Cover",
          ] as const)
        : ([ImageOff, "Cover lädt nicht"] as const);

  return (
    <div
      className={cn(
        "relative flex flex-none items-center justify-center overflow-hidden bg-[#ebe7e0] text-ink/34",
        size > 60 ? "rounded-[5px]" : "rounded-[3px]",
        !missing && settled === null && "mc-shimmer",
      )}
      style={{ width: size, height: size }}
      title={missing || settled === false ? label : undefined}
    >
      {missing || settled === false ? (
        <Icon size={icon} strokeWidth={size > 60 ? 1.3 : 1.6} aria-label={label} role="img" />
      ) : (
        <img
          key={url}
          src={url}
          alt=""
          loading="lazy"
          onLoad={() => setState({ url, ok: true })}
          onError={() => setState({ url, ok: false })}
          className="h-full w-full object-cover"
        />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(25,23,19,.1)]" />
    </div>
  );
}

/** An empty list, a search without hits, a section that did not load. */
export function StateBlock({
  icon: Icon,
  title,
  tone = "quiet",
  detail,
  action,
  children,
}: {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly tone?: "quiet" | "accent";
  /** Set in type a machine would use: a status, an id. */
  readonly detail?: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 pt-9 pb-10 text-center">
      <div
        className={cn(
          "flex h-11 w-11 items-center justify-center rounded-full",
          tone === "accent" ? "bg-accent/10 text-accent-strong" : "bg-[#ebe7e0] text-ink/64",
        )}
      >
        <Icon size={20} strokeWidth={1.7} aria-hidden />
      </div>
      <h2 className="mt-3 font-serif text-[19px] leading-tight">{title}</h2>
      <p className="mt-1 max-w-[380px] text-[12.5px] text-ink/64 leading-[18px]">{children}</p>
      {detail !== undefined && (
        <p className="mt-2 max-w-full break-all font-mono text-[11.5px] text-ink/64">{detail}</p>
      )}
      {action !== undefined && <div className="mt-3.5">{action}</div>}
    </div>
  );
}

export const DARK_BUTTON =
  "inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 font-semibold text-[13px] text-paper transition-colors hover:bg-ink/85 disabled:opacity-50";
export const LIGHT_BUTTON =
  "inline-flex h-[34px] items-center gap-1.5 rounded-full border border-ink/16 bg-surface px-3.5 font-semibold text-[12.5px] transition-colors hover:bg-ink/5";

export function LoadError({
  title,
  error,
  at,
  busy,
  onRetry,
  children,
}: {
  readonly title: string;
  readonly error: unknown;
  readonly at: number;
  readonly busy: boolean;
  readonly onRetry: () => void;
  readonly children: ReactNode;
}) {
  return (
    <div role="alert">
      <StateBlock
        icon={TriangleAlert}
        tone="accent"
        title={title}
        detail={describeFailure(error, at)}
        action={
          <button type="button" className={DARK_BUTTON} onClick={onRetry} disabled={busy}>
            <RotateCw
              size={14}
              strokeWidth={2}
              aria-hidden
              className={cn(busy && "animate-spin")}
            />
            Erneut versuchen
          </button>
        }
      >
        {children}
      </StateBlock>
    </div>
  );
}

export function Bar({ className }: { readonly className?: string }) {
  return <span className={cn("mc-shimmer block h-2.5 rounded-full", className)} />;
}

/** Rows the height of the real ones. `round` for people, square for records. */
export function RowSkeleton({ rows, round }: { readonly rows: number; readonly round?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Lädt">
      {Array.from({ length: rows }, (_, row) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have nothing else to go by
          key={row}
          className="flex h-[57px] items-center gap-3 border-line border-b px-[18px] last:border-b-0"
        >
          <span
            className={cn(
              "mc-shimmer h-9 w-9 flex-none",
              round === true ? "rounded-full" : "rounded-[3px]",
            )}
          />
          <span className="flex flex-1 flex-col gap-1.5">
            <Bar className={row % 2 === 0 ? "w-44" : "w-32"} />
            <Bar className={cn("h-2", row % 2 === 0 ? "w-24" : "w-36")} />
          </span>
          <Bar className="w-14" />
        </div>
      ))}
    </div>
  );
}

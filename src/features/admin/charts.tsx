import { formatCount } from "@/features/admin/adminFormat";
import type { AdminUserGroup } from "@/features/admin/adminGroups";
import { type Week, percent, weekLabel, weekName } from "@/features/admin/statistics";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

/**
 * The statistics page's charts. Ink throughout, the accent only for what came before signing
 * up, and a hatching for what is unfinished, unknown or empty, so no reading rests on colour.
 */

const SOLID = "bg-ink/78";
const HATCHED =
  "bg-[repeating-linear-gradient(135deg,rgba(25,23,19,.18)_0_3px,rgba(25,23,19,.05)_3px_6px)] shadow-[inset_0_0_0_1px_rgba(25,23,19,.45)]";
const ACCENT = "bg-accent";
const ACCENT_HATCHED =
  "bg-[repeating-linear-gradient(135deg,rgba(162,87,58,.55)_0_3px,rgba(162,87,58,.16)_3px_6px)] shadow-[inset_0_0_0_1px_#a2573a]";

export const FILLS = {
  solid: SOLID,
  hatched: HATCHED,
  accent: ACCENT,
  accentHatched: ACCENT_HATCHED,
} as const;
export type Fill = keyof typeof FILLS;

/** One bar a week. A press or the pointer on one says exactly what it stands for. */
export function WeekChart({
  weeks,
  value,
  describe,
  people = false,
}: {
  readonly weeks: readonly Week[];
  readonly value: (week: Week) => number;
  /** The lines under the week's dates. */
  readonly describe: (week: Week) => readonly string[];
  /** Print under each week how many people it was. */
  readonly people?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const highest = Math.max(1, ...weeks.map(value));
  const count = weeks.length;

  // The latest weeks are the ones looked for, when not all of them fit.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another range is another chart
  useEffect(() => {
    scroller.current?.scrollTo?.({ left: scroller.current.scrollWidth });
  }, [count]);

  return (
    <div ref={scroller} className="-mt-9 pointer-events-none overflow-x-auto pt-16">
      <ul
        className="pointer-events-auto relative flex gap-1 md:gap-1.5"
        onPointerLeave={() => setActive(null)}
      >
        {weeks.map((week, index) => {
          const amount = value(week);
          const lines = describe(week);
          return (
            <li key={week.start.getTime()} className="relative min-w-[18px] flex-1">
              <button
                type="button"
                aria-label={`${weekName(week)}: ${lines.join(", ")}${week.running ? ", Woche läuft noch" : ""}`}
                onPointerEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(index)}
                className="block w-full cursor-default focus-visible:outline-2 focus-visible:outline-ink"
              >
                <span
                  className={cn(
                    "flex h-[138px] flex-col items-stretch justify-end border-ink/16 border-b",
                    active === index && "bg-ink/4",
                  )}
                >
                  <span
                    className={cn(
                      "mb-[3px] text-center font-mono font-semibold text-[9.5px] tabular-nums md:text-[10.5px]",
                      amount === 0 && "text-ink/58",
                    )}
                  >
                    {formatCount(amount)}
                  </span>
                  <span
                    className={cn(
                      "block rounded-t-[2px]",
                      amount === 0 ? "bg-ink/22" : week.running ? HATCHED : SOLID,
                    )}
                    style={{ height: amount === 0 ? 1 : Math.max(3, (amount / highest) * 120) }}
                  />
                </span>
                <span
                  className={cn(
                    "mt-1.5 flex h-4 justify-center whitespace-nowrap font-medium text-[10.5px]",
                    week.running ? "text-ink" : "text-ink/64",
                  )}
                >
                  {weekLabel(weeks, index)}
                </span>
                {people && (
                  <span className="block text-center font-mono text-[10px] text-ink/64 tabular-nums">
                    {formatCount(week.contributors)}
                  </span>
                )}
              </button>
              {active === index && (
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-ink px-2.5 py-2 text-[12px] text-paper leading-[17px] shadow-[0_8px_20px_rgba(25,23,19,.2)]",
                    index < count / 3
                      ? "left-0"
                      : index > (count * 2) / 3
                        ? "right-0"
                        : "-translate-x-1/2 left-1/2",
                  )}
                  style={{
                    bottom: `calc(100% - ${118 - Math.min(118, (amount / highest) * 120)}px)`,
                  }}
                >
                  <b className="block">{weekName(week)}</b>
                  {lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                  {week.running && <span className="block opacity-70">Woche läuft noch</span>}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** How the total got to where it is, as a shape. The number itself stands beside it. */
export function TotalLine({ weeks }: { readonly weeks: readonly Week[] }) {
  if (weeks.length < 2) return null;
  const highest = Math.max(1, ...weeks.map((week) => week.total));
  const points = weeks.map(
    (week, index) =>
      [4 + (index / (weeks.length - 1)) * 172, 42 - (week.total / highest) * 36] as const,
  );
  const [x, y] = points[points.length - 1];
  return (
    <div className="ml-auto text-right max-md:hidden">
      <svg aria-hidden="true" width={180} height={46} className="block">
        <polyline
          points={points.map((point) => point.map((part) => part.toFixed(1)).join(",")).join(" ")}
          className="fill-none stroke-ink"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <circle cx={x} cy={y} r={3} className="fill-ink" />
      </svg>
      <span className="font-medium text-[10.5px] text-ink/64">Gesamtzahl im Verlauf</span>
    </div>
  );
}

export interface GroupBar {
  readonly name: string;
  readonly group: AdminUserGroup;
  readonly users: number;
  readonly fill: Fill;
}

/** Bars that lie down, each one the way to the people in it. */
export function GroupBars({
  bars,
  of,
  scale,
}: {
  readonly bars: readonly GroupBar[];
  /** What the share is a share of. Left out, no share is printed. */
  readonly of?: number;
  /** The number the full width stands for. */
  readonly scale: number;
}) {
  return (
    <ul className="max-w-[640px]">
      {bars.map(({ name, group, users, fill }) => (
        <li key={group}>
          <Link
            to="/admin"
            search={{ group }}
            aria-label={`${name}: ${formatCount(users)} Nutzer, gefilterte Liste öffnen`}
            className="-mx-1.5 flex min-h-[30px] items-center gap-2.5 rounded py-1 max-md:min-h-9 px-1.5 text-[12.5px] hover:bg-ink/4"
          >
            <span className="w-[136px] flex-none font-medium leading-4">{name}</span>
            <span className="flex min-w-0 flex-1 items-center gap-2.5">
              <span
                className={cn("block h-3.5 flex-none rounded-[2px]", FILLS[fill])}
                // Room is kept for the number, which stands right behind its bar.
                style={{
                  width: `calc((100% - 76px) * ${scale === 0 ? 0 : users / scale})`,
                  minWidth: users === 0 ? 1 : 4,
                }}
              />
              <span className="whitespace-nowrap font-semibold tabular-nums">
                {formatCount(users)}{" "}
                {of !== undefined && (
                  <span className="font-normal text-ink/64">{percent(users, of)}</span>
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One bar that stands, in the chart around the moment of signing up. */
export function GroupColumn({
  bar,
  highest,
}: { readonly bar: GroupBar; readonly highest: number }) {
  const { name, group, users, fill } = bar;
  return (
    <Link
      to="/admin"
      search={{ group }}
      aria-label={`${name}: ${formatCount(users)} Nutzer, gefilterte Liste öffnen`}
      className="group flex min-w-0 flex-1 flex-col items-center rounded hover:bg-ink/4"
    >
      <span className="flex h-[176px] w-full flex-col items-center justify-end">
        <span className="mb-[5px] font-serif text-[20px] tabular-nums leading-none">
          {formatCount(users)}
        </span>
        <span
          className={cn(
            "block w-[72%] max-w-[74px] rounded-t-[3px]",
            users === 0 ? "bg-ink/22" : FILLS[fill],
          )}
          style={{ height: users === 0 ? 1 : Math.max(4, (users / Math.max(1, highest)) * 148) }}
        />
      </span>
      <span className="w-full text-balance border-ink/16 border-t px-0.5 pt-[7px] text-center font-medium text-[11.5px] text-ink/64 leading-[15px] group-hover:text-ink">
        {name}
      </span>
    </Link>
  );
}

import type { AdminOverviewDto, AdminStatisticsDto, AdminWeekDto } from "@/features/admin/adminApi";
import { counted, formatCount, formatDate, formatSpan } from "@/features/admin/adminFormat";
import type { AdminUserGroup } from "@/features/admin/adminGroups";
import type { StatisticsRange } from "@/features/admin/adminSearch";

/** What the statistics page works out of the numbers, and how it says it. */

export type Counts = (group: AdminUserGroup) => number;

export function countsOf(statistics: AdminStatisticsDto): Counts {
  const counts = new Map(
    (statistics.groups ?? []).map(({ group, users }) => [group, users ?? 0] as const),
  );
  return (group) => counts.get(group) ?? 0;
}

export interface Week {
  readonly start: Date;
  /** Its Sunday. */
  readonly end: Date;
  readonly newUsers: number;
  readonly copies: number;
  readonly contributors: number;
  /** Everybody there was by the end of it. */
  readonly total: number;
  /** Not over yet, so its numbers are not comparable with the others. */
  readonly running: boolean;
}

export function readWeeks(weeks: readonly AdminWeekDto[]): readonly Week[] {
  let total = 0;
  return weeks.map((week, index) => {
    total += week.newUsers ?? 0;
    // Read by its parts: "2026-10-05" alone would be midnight in London.
    const [year, month, day] = (week.start ?? "").split("-").map(Number);
    return {
      start: new Date(year, month - 1, day),
      end: new Date(year, month - 1, day + 6),
      newUsers: week.newUsers ?? 0,
      copies: week.copies ?? 0,
      contributors: week.contributors ?? 0,
      total,
      running: index === weeks.length - 1,
    };
  });
}

const WEEKS: Record<StatisticsRange, number> = {
  "30": 5,
  "90": 13,
  all: Number.POSITIVE_INFINITY,
};

/** Whole weeks, the running one included, as many as it takes to cover the days. */
export function inRange(weeks: readonly Week[], range: StatisticsRange): readonly Week[] {
  return weeks.slice(-WEEKS[range]);
}

export function sum(weeks: readonly Week[], value: (week: Week) => number): number {
  return weeks.reduce((total, week) => total + value(week), 0);
}

export function weekName(week: Week): string {
  const short = week.start.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  return `${short} bis ${formatDate(week.end.getTime())}`;
}

/** The month under the first week that starts in it, and a word under the one still running. */
export function weekLabel(weeks: readonly Week[], index: number): string {
  const week = weeks[index];
  if (week.running) return "läuft";
  const previous = weeks[index - 1];
  if (previous !== undefined && previous.start.getMonth() === week.start.getMonth()) return "";
  return week.start.toLocaleDateString("de-DE", { month: "short" }).replace(".", "");
}

export function percent(part: number, whole: number): string {
  return whole === 0 ? "" : `${Math.round((part / whole) * 100)} %`;
}

function highest(weeks: readonly Week[], value: (week: Week) => number): Week | undefined {
  return weeks.reduce<Week | undefined>(
    (best, week) => (value(week) > (best === undefined ? 0 : value(best)) ? week : best),
    undefined,
  );
}

const RANGE_WORDS: Record<StatisticsRange, string> = {
  "30": "In den letzten 30 Tagen",
  "90": "In den letzten 90 Tagen",
  all: "Seit dem Start",
};

export function growthAnswer(weeks: readonly Week[], range: StatisticsRange): string {
  const shown = inRange(weeks, range);
  const added = sum(shown, (week) => week.newUsers);
  const when = RANGE_WORDS[range];
  if (added === 0) return `${when} kam kein Konto dazu.`;
  const best = highest(shown, (week) => week.newUsers);
  const answer = `${when} ${added === 1 ? "kam 1 Konto" : `kamen ${formatCount(added)} Konten`} dazu.`;
  return best === undefined || added < 2
    ? answer
    : `${answer} Die stärkste Woche war ${weekName(best)} mit ${formatCount(best.newUsers)}.`;
}

export function beforeAnswer(statistics: AdminStatisticsDto, count: Counts): string {
  const early = count("BEFORE_SIGNUP");
  const owners = statistics.usersWithCopies ?? 0;
  if (owners === 0) return "Noch hat niemand ein Album hinzugefügt.";
  if (early === 0) {
    return `Bisher nicht. Alle ${formatCount(owners)} Nutzer mit Alben haben erst nach der Registrierung angefangen.`;
  }
  const long = count("FIRST_DAYS_BEFORE") + count("FIRST_HOURS_BEFORE");
  const short = count("FIRST_MINUTES_BEFORE");
  const answer = `Ja, ${formatCount(early)} von ${counted(owners, "Nutzer", "Nutzern")} mit Alben, zusammen ${counted(statistics.copiesBeforeSignup ?? 0, "Album", "Alben")}.`;
  if (long === 0) return `${answer} Alle fingen erst Minuten vor der Registrierung an.`;
  if (short === 0) return `${answer} Alle sammelten Stunden bis Tage ohne Konto.`;
  return `${answer} Aber auf zwei Arten: ${formatCount(long)} ${long === 1 ? "sammelte" : "sammelten"} Stunden bis Tage ohne Konto, ${formatCount(short)} ${short === 1 ? "fing" : "fingen"} erst Minuten vor der Registrierung an.`;
}

export function earliest(statistics: AdminStatisticsDto): string | null {
  const seconds = statistics.earliestFirstCopySeconds;
  return seconds == null ? null : formatSpan(seconds * 1000);
}

export function activityAnswer(count: Counts): string {
  const week = count("ACTIVE_7_DAYS");
  const month = count("ACTIVE_30_DAYS");
  if (month === 0) return "In den letzten 30 Tagen hat niemand etwas hinzugefügt.";
  return `${counted(week, "Nutzer war", "Nutzer waren")} in den letzten 7 Tagen aktiv, ${formatCount(month)} in 30 Tagen.`;
}

/** Null when nothing stands out enough to need an explanation. */
export function busiestWeek(weeks: readonly Week[]): string | null {
  const best = highest(weeks, (week) => week.copies);
  return best === undefined
    ? null
    : `Die stärkste Woche im Zeitraum war ${weekName(best)}: ${counted(best.copies, "Album", "Alben")} von ${counted(best.contributors, "Nutzer", "Nutzern")}.`;
}

export function sizeAnswer(count: Counts, overview: AdminOverviewDto | undefined): string {
  const many = count("COPIES_50_TO_99") + count("COPIES_100_UP");
  const most = overview?.mostCopies ?? 0;
  const empty = count("NO_COPIES");
  return [
    `${empty === 1 ? "1 Konto ist" : `${formatCount(empty)} Konten sind`} leer, ${formatCount(count("COPIES_1_TO_9"))} haben 1 bis 9 Alben und ${formatCount(count("COPIES_10_TO_49"))} haben 10 bis 49.`,
    `${counted(many, "Nutzer hat", "Nutzer haben")} 50 oder mehr.`,
    ...(most === 0 ? [] : [`Die größte Sammlung zählt ${formatCount(most)}.`]),
  ].join(" ");
}

export type Share = readonly [name: string, group: AdminUserGroup];

export const METHODS: readonly Share[] = [
  ["Google", "METHOD_GOOGLE"],
  ["Apple", "METHOD_APPLE"],
  ["E-Mail", "METHOD_EMAIL"],
  ["unbekannt", "METHOD_UNKNOWN"],
];

export const PLATFORMS: readonly Share[] = [
  ["Android", "PLATFORM_ANDROID"],
  ["iOS", "PLATFORM_IOS"],
  ["Web", "PLATFORM_WEB"],
];

export const FEATURES: readonly Share[] = [
  ["Handle", "WITH_HANDLE"],
  ["Wishlist", "WITH_WISHES"],
  ["Freunde", "WITH_FRIENDS"],
  ["Push", "WITH_PUSH"],
  ["Eigene Fotos", "WITH_PHOTOS"],
];

export function byCount(shares: readonly Share[], count: Counts): readonly Share[] {
  return [...shares].sort(([, a], [, b]) => count(b) - count(a));
}

export function originAnswer(users: number, count: Counts): string {
  if (users === 0) return "Noch gibt es keine Konten.";
  const [name, group] = byCount(METHODS.slice(0, 3), count)[0];
  const known = users - count("PLATFORM_UNKNOWN");
  const platforms = byCount(PLATFORMS, count)
    .filter(([, platform]) => count(platform) > 0)
    .map(([platform, key]) => `${formatCount(count(key))} ${platform}`);
  return `Am häufigsten über ${name}: ${formatCount(count(group))} von ${formatCount(users)}. ${
    known === 0
      ? "Die Plattform ist noch bei keinem Konto bekannt."
      : `Die Plattform ist bei ${counted(known, "Konto", "Konten")} bekannt: ${platforms.join(", ")}.`
  }`;
}

export function featureAnswer(count: Counts): string {
  const ranked = byCount(FEATURES, count);
  const [first] = ranked;
  const last = ranked[ranked.length - 1];
  return `Am meisten genutzt: ${first[0]} (${formatCount(count(first[1]))}). Am wenigsten: ${last[0]} (${formatCount(count(last[1]))}).`;
}

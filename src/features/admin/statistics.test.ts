import type { AdminCopyDto, AdminStatisticsDto, AdminWeekDto } from "@/features/admin/adminApi";
import { formatSpan } from "@/features/admin/adminFormat";
import { type AdminUserGroup, FAMILIES, toggleGroup } from "@/features/admin/adminGroups";
import { parseListSearch, parseStatisticsSearch } from "@/features/admin/adminSearch";
import { factsOf, isBeforeSignup, matchesFilter, sortCopies } from "@/features/admin/albumRows";
import {
  activityAnswer,
  beforeAnswer,
  busiestWeek,
  countsOf,
  growthAnswer,
  inRange,
  originAnswer,
  readWeeks,
  weekLabel,
  weekName,
} from "@/features/admin/statistics";
import { describe, expect, it } from "vitest";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function statistics(
  groups: Partial<Record<AdminUserGroup, number>>,
  rest: AdminStatisticsDto = {},
): AdminStatisticsDto {
  return {
    ...rest,
    groups: Object.entries(groups).map(([group, users]) => ({
      group: group as AdminUserGroup,
      users,
    })),
  };
}

function weeks(newUsers: readonly number[], copies: readonly number[] = []): AdminWeekDto[] {
  return newUsers.map((users, index) => {
    const start = new Date(Date.UTC(2026, 7, 24 + index * 7));
    return {
      start: start.toISOString().slice(0, 10),
      newUsers: users,
      copies: copies[index] ?? 0,
      contributors: (copies[index] ?? 0) > 0 ? 2 : 0,
    };
  });
}

describe("the filters in the address", () => {
  it("keeps the groups it knows, once each", () => {
    expect(parseListSearch({ group: "NO_COPIES,nonsense,NO_COPIES,WITH_PUSH" }).group).toBe(
      "NO_COPIES,WITH_PUSH",
    );
    expect(parseListSearch({ group: "nonsense" }).group).toBeUndefined();
  });

  it("does not combine groups nobody can be in at once", () => {
    expect(toggleGroup(["NO_COPIES", "WITH_HANDLE"], "COPIES_100_UP")).toEqual([
      "WITH_HANDLE",
      "COPIES_100_UP",
    ]);
    expect(toggleGroup(["WITH_HANDLE"], "WITH_PUSH")).toEqual(["WITH_HANDLE", "WITH_PUSH"]);
    expect(toggleGroup(["WITH_HANDLE"], "WITH_HANDLE")).toEqual([]);
  });

  it("names every group exactly once", () => {
    const groups = FAMILIES.flatMap((family) => family.groups.map(([group]) => group));
    expect(new Set(groups).size).toBe(groups.length);
  });

  it("reads a range the router took for a number", () => {
    expect(parseStatisticsSearch({ range: 30 }).range).toBe("30");
    expect(parseStatisticsSearch({ range: "90" }).range).toBeUndefined();
    expect(parseStatisticsSearch({ range: "7" }).range).toBeUndefined();
  });
});

describe("the distance to signing up", () => {
  it("moves on to the next unit instead of saying 60 minutes or 24 hours", () => {
    expect(formatSpan(20_000)).toBe("weniger als 1 Minute");
    expect(formatSpan(-35 * MINUTE)).toBe("35 Minuten");
    expect(formatSpan(59.7 * MINUTE)).toBe("1 Stunde");
    expect(formatSpan(23.8 * HOUR)).toBe("1 Tag");
    expect(formatSpan(-11.8 * DAY)).toBe("12 Tage");
    expect(formatSpan(4 * HOUR, true)).toBe("4 Std.");
  });

  const joinedAt = "2027-01-02T01:31:49.688Z";
  const at = (since: number): AdminCopyDto => ({
    id: String(since),
    title: "Dummy",
    createdAt: Date.parse(joinedAt) + since,
  });

  it("tells albums from before and after apart", () => {
    expect(isBeforeSignup(at(-1), joinedAt)).toBe(true);
    expect(isBeforeSignup(at(0), joinedAt)).toBe(false);
    expect(isBeforeSignup(at(-DAY), null)).toBe(false);
    expect(matchesFilter(at(-DAY), "before", joinedAt)).toBe(true);
    expect(matchesFilter(at(-DAY), "after", joinedAt)).toBe(false);
  });

  it("explains an early album, and only an early one, in its facts", () => {
    const uploadedAt = "2027-01-02T01:32:00Z";
    const labels = (copy: AdminCopyDto) => factsOf(copy, joinedAt).rows.map(([label]) => label);
    const early = { ...at(-12 * DAY), uploadedAt };
    expect(labels(early)).toContain("Hochgeladen");
    expect(labels({ ...at(DAY), uploadedAt })).not.toContain("Hochgeladen");
    expect(labels(at(-12 * DAY))).not.toContain("Hochgeladen");
    expect(Object.fromEntries(factsOf(early, joinedAt).rows).Hinzugefügt).toContain(
      "12 Tage vor der Registrierung",
    );
  });

  it("orders without touching the list it was given", () => {
    const copies = [at(DAY), at(-DAY)];
    expect(sortCopies(copies, "added-asc").map((copy) => copy.id)).toEqual([
      String(-DAY),
      String(DAY),
    ]);
    expect(copies[0].id).toBe(String(DAY));
  });
});

describe("the weeks", () => {
  it("adds up the total and knows which one is still running", () => {
    const read = readWeeks(weeks([2, 3, 1]));
    expect(read.map((week) => week.total)).toEqual([2, 5, 6]);
    expect(read.map((week) => week.running)).toEqual([false, false, true]);
    expect(weekName(read[0])).toBe("24.08. bis 30.08.2026");
    expect(read.map((_, index) => weekLabel(read, index))).toEqual(["Aug", "", "läuft"]);
  });

  it("keeps to the range", () => {
    const read = readWeeks(weeks(Array.from({ length: 19 }, () => 1)));
    expect(inRange(read, "30")).toHaveLength(5);
    expect(inRange(read, "90")).toHaveLength(13);
    expect(inRange(read, "all")).toHaveLength(19);
  });

  it("answers for a quiet stretch and a busy one", () => {
    expect(growthAnswer(readWeeks(weeks([5, 0, 0, 0, 0, 0])), "30")).toBe(
      "In den letzten 30 Tagen kam kein Konto dazu.",
    );
    expect(growthAnswer(readWeeks(weeks([0, 4, 1])), "90")).toBe(
      "In den letzten 90 Tagen kamen 5 Konten dazu. Die stärkste Woche war 31.08. bis 06.09.2026 mit 4.",
    );
    expect(busiestWeek(readWeeks(weeks([0, 0], [0, 171])))).toContain("171 Alben von 2 Nutzern");
    expect(busiestWeek(readWeeks(weeks([0, 0])))).toBeNull();
  });
});

describe("the answers", () => {
  it("tells collecting for days from starting minutes early", () => {
    const before = statistics(
      {
        BEFORE_SIGNUP: 17,
        FIRST_DAYS_BEFORE: 5,
        FIRST_HOURS_BEFORE: 3,
        FIRST_MINUTES_BEFORE: 9,
      },
      { usersWithCopies: 42, copiesBeforeSignup: 316 },
    );
    expect(beforeAnswer(before, countsOf(before))).toBe(
      "Ja, 17 von 42 Nutzern mit Alben, zusammen 316 Alben. Aber auf zwei Arten: 8 sammelten Stunden bis Tage ohne Konto, 9 fingen erst Minuten vor der Registrierung an.",
    );
  });

  it("does not claim what is not there", () => {
    const nobody = statistics({}, { users: 3, usersWithCopies: 3 });
    expect(beforeAnswer(nobody, countsOf(nobody))).toMatch(/^Bisher nicht/);
    expect(activityAnswer(countsOf(nobody))).toContain("niemand");
    expect(originAnswer(0, countsOf(nobody))).toBe("Noch gibt es keine Konten.");
  });
});

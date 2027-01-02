import {
  type AdminOverviewDto,
  type AdminStatisticsDto,
  overviewQuery,
  statisticsQuery,
  weeksQuery,
} from "@/features/admin/adminApi";
import {
  counted,
  formatCount,
  formatDate,
  formatDateTime,
  formatSize,
} from "@/features/admin/adminFormat";
import type { AdminUserGroup } from "@/features/admin/adminGroups";
import type { StatisticsRange } from "@/features/admin/adminSearch";
import {
  type GroupBar,
  GroupBars,
  GroupColumn,
  TotalLine,
  WeekChart,
} from "@/features/admin/charts";
import { Bar, CAPTION, LIGHT_BUTTON, LoadError, PANEL } from "@/features/admin/parts";
import {
  type Counts,
  FEATURES,
  METHODS,
  PLATFORMS,
  type Share,
  type Week,
  activityAnswer,
  beforeAnswer,
  busiestWeek,
  countsOf,
  earliest,
  featureAnswer,
  growthAnswer,
  inRange,
  originAnswer,
  percent,
  readWeeks,
  sizeAnswer,
  sum,
} from "@/features/admin/statistics";
import { useAdminQuery } from "@/features/admin/useAdminQuery";
import { useWide } from "@/features/admin/useWide";
import { cn } from "@/lib/utils";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowUpRight,
  CalendarCheck,
  Clock,
  EyeOff,
  History,
  Info,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode, useMemo } from "react";

const QUESTIONS = [
  ["wachstum", "Wachstum", "Wächst Rekordo?"],
  ["vorher", "Vor der Registrierung", "Probieren die Leute es vor der Registrierung aus?"],
  ["nutzung", "Nutzung", "Wird es benutzt?"],
  ["groesse", "Sammlungsgröße", "Wie groß sind die Sammlungen?"],
  ["herkunft", "Herkunft", "Woher kommen sie?"],
  ["funktionen", "Funktionen", "Welche Funktionen werden genutzt?"],
] as const;

const RANGE_NAMES = [
  ["30", "30 Tage"],
  ["90", "90 Tage"],
  ["all", "Alles"],
] as const satisfies readonly (readonly [StatisticsRange, string])[];

/** How the app is used, as six questions, each with its answer before the chart (1b). */
export function StatisticsPage() {
  const search = useSearch({ from: "/admin/statistics" });
  const navigate = useNavigate({ from: "/admin/statistics" });
  const range = search.range ?? "90";
  const statistics = useAdminQuery(statisticsQuery);
  const weekly = useAdminQuery(weeksQuery);
  const overview = useAdminQuery(overviewQuery).data;

  const all = useMemo(
    () => (weekly.data === undefined ? undefined : readWeeks(weekly.data)),
    [weekly.data],
  );
  const setRange = (next: StatisticsRange) =>
    void navigate({
      search: { range: next === "90" ? undefined : next },
      replace: true,
      resetScroll: false,
    });
  const data = statistics.data;
  const ranges = <RangeSwitch value={range} onChange={setRange} />;

  /** What a question shows while its numbers are on the way, or did not arrive. */
  const pending = (query: typeof statistics | typeof weekly, what: string) =>
    query.isError ? (
      <div className={PANEL}>
        <LoadError
          title="Dieser Block konnte nicht laden"
          error={query.error}
          at={query.errorUpdatedAt}
          busy={query.isFetching}
          onRetry={() => void query.refetch()}
        >
          {what}
        </LoadError>
      </div>
    ) : (
      <QuestionSkeleton />
    );
  const noNumbers = pending(statistics, "Die Zahlen mit Stand heute kamen nicht an.");
  const noWeeks = pending(weekly, "Die Verläufe nach Wochen kamen nicht an.");

  return (
    <div className="max-w-[1240px] px-4 pt-4 pb-8 md:px-9 md:pt-[26px] md:pb-10">
      <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
        <h1 className="font-serif text-[24px] leading-none md:text-[30px]">Statistik</h1>
        {data?.at != null && (
          <span className="text-[12.5px] text-ink/64">
            Stand {formatDateTime(data.at)} · {counted(data.users ?? 0, "Konto", "Konten")}
          </span>
        )}
      </div>
      <Stock overview={overview} />
      <nav
        aria-label="Fragen"
        className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pt-3.5 pb-3 md:mx-0 md:flex-wrap md:px-0 md:pb-1.5"
      >
        {QUESTIONS.map(([id, name], index) => (
          <a
            key={id}
            href={`#${id}`}
            onClick={(event) => {
              event.preventDefault();
              document.getElementById(id)?.scrollIntoView({ block: "start" });
            }}
            className="inline-flex h-7 flex-none items-center whitespace-nowrap rounded-full border border-ink/16 bg-surface px-2.5 font-medium text-[12px] hover:bg-ink/5"
          >
            {index + 1}. {name}
          </a>
        ))}
      </nav>

      <Question number={1}>
        {all === undefined ? (
          noWeeks
        ) : (
          <Growth weeks={all} range={range} ranges={ranges} onAll={() => setRange("all")} />
        )}
      </Question>
      <Question number={2} today accent>
        {data === undefined ? noNumbers : <BeforeSignup statistics={data} />}
      </Question>
      <Question number={3}>
        {data === undefined ? noNumbers : <Activity count={countsOf(data)} />}
        <div className="mt-[22px]">
          {all === undefined ? (
            noWeeks
          ) : (
            <Additions weeks={inRange(all, range)} ranges={ranges} onAll={() => setRange("all")} />
          )}
        </div>
      </Question>
      <Question number={4} today>
        {data === undefined ? noNumbers : <Sizes statistics={data} overview={overview} />}
      </Question>
      <Question number={5} today>
        {data === undefined ? noNumbers : <Origin statistics={data} />}
      </Question>
      <Question number={6} today>
        {data === undefined ? noNumbers : <Features statistics={data} />}
      </Question>
    </div>
  );
}

/** The sums that used to stand over the user list. Nothing to answer, only to look up. */
function Stock({ overview }: { readonly overview: AdminOverviewDto | undefined }) {
  // Kept as an empty line until it is there, so the page does not move.
  const parts =
    overview === undefined
      ? []
      : [
          counted(overview.copies ?? 0, "Album", "Alben"),
          counted(overview.wishes ?? 0, "Wunsch", "Wünsche"),
          counted(overview.photos ?? 0, "Foto", "Fotos"),
          `${formatSize(overview.storageBytes ?? 0)} Speicher belegt`,
        ];
  return <p className="mt-2 min-h-5 text-[12.5px] text-ink/64 leading-5">{parts.join(" · ")}</p>;
}

function Question({
  number,
  today = false,
  accent = false,
  children,
}: {
  readonly number: number;
  /** Everything in it is as of now, whatever range is chosen. */
  readonly today?: boolean;
  readonly accent?: boolean;
  readonly children: ReactNode;
}) {
  const [id, , question] = QUESTIONS[number - 1];
  return (
    <section
      id={id}
      aria-labelledby={`${id}-frage`}
      className={cn(
        "scroll-mt-[72px] max-md:mt-3.5 max-md:rounded-xl max-md:border max-md:border-line max-md:bg-surface max-md:p-3.5",
        accent && "max-md:border-l-[3px] max-md:border-l-accent",
        "md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 md:border-line md:border-t md:pt-[30px] md:pb-[34px] lg:grid-cols-[240px_minmax(0,1fr)]",
      )}
    >
      <div className="max-md:mb-3">
        <p className={CAPTION}>Frage {number}</p>
        <h2
          id={`${id}-frage`}
          className="mt-1 text-balance font-serif text-[20px] leading-[1.2] md:mt-2 md:text-[25px]"
        >
          {question}
        </h2>
        {today && (
          <p className="mt-1.5 md:mt-2.5">
            <Today />
          </p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Today() {
  return (
    <span className="inline-flex items-center gap-1 font-medium text-[11px] text-ink/64">
      <CalendarCheck size={12} strokeWidth={1.8} aria-hidden />
      Stand heute
    </span>
  );
}

function Answer({ children }: { readonly children: ReactNode }) {
  return (
    <p className="mb-[18px] max-w-[640px] flex-1 font-medium text-[14px] leading-[21px] md:text-[15.5px] md:leading-[23px]">
      {children}
    </p>
  );
}

function Note({
  icon: Icon,
  children,
}: { readonly icon: LucideIcon; readonly children: ReactNode }) {
  return (
    <p className="mt-2 flex max-w-[640px] items-start gap-1.5 text-[11.5px] text-ink/64 leading-4">
      <Icon size={13} strokeWidth={1.8} aria-hidden className="mt-px flex-none" />
      {children}
    </p>
  );
}

function RangeSwitch({
  value,
  onChange,
}: {
  readonly value: StatisticsRange;
  readonly onChange: (range: StatisticsRange) => void;
}) {
  return (
    <fieldset className="inline-flex flex-none gap-0.5 rounded-[9px] bg-ink/7 p-[3px]">
      <legend className="sr-only">Zeitraum für die Verläufe</legend>
      {RANGE_NAMES.map(([range, name]) => (
        <button
          key={range}
          type="button"
          aria-pressed={range === value}
          onClick={() => onChange(range)}
          className={cn(
            "h-[26px] rounded-md px-[11px] text-[12.5px] md:h-[22px]",
            range === value
              ? "bg-surface font-semibold shadow-[0_0_0_1px_rgba(25,23,19,.16)]"
              : "font-medium text-ink/64 hover:text-ink",
          )}
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}

function Figure({
  value,
  label,
  detail,
  group,
  accent = false,
}: {
  readonly value: number;
  readonly label: string;
  readonly detail?: string;
  /** The people it counts, if it counts people. */
  readonly group?: AdminUserGroup;
  readonly accent?: boolean;
}) {
  const content = (
    <>
      <span className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "font-serif text-[30px] tabular-nums leading-none md:text-[34px]",
            accent && "text-accent-strong",
          )}
        >
          {formatCount(value)}
        </span>
        <span className="font-medium text-[13px] text-ink/64">{label}</span>
        {group !== undefined && (
          <ArrowUpRight
            size={14}
            strokeWidth={1.8}
            aria-hidden
            className="self-center text-ink/64"
          />
        )}
      </span>
      {detail !== undefined && (
        <span className="mt-[5px] block text-[12px] text-ink/64 leading-4">{detail}</span>
      )}
    </>
  );
  return group === undefined ? (
    <div>{content}</div>
  ) : (
    <Link to="/admin" search={{ group }} className="hover:underline underline-offset-4">
      {content}
      <span className="sr-only">, gefilterte Liste öffnen</span>
    </Link>
  );
}

const FIGURES = "flex flex-wrap items-end gap-x-9 gap-y-4";

function Growth({
  weeks,
  range,
  ranges,
  onAll,
}: {
  readonly weeks: readonly Week[];
  readonly range: StatisticsRange;
  readonly ranges: ReactNode;
  readonly onAll: () => void;
}) {
  const shown = inRange(weeks, range);
  const added = sum(shown, (week) => week.newUsers);
  return (
    <>
      <div className="flex flex-col-reverse items-start md:flex-row md:gap-4">
        <Answer>{growthAnswer(weeks, range)}</Answer>
        <div className="max-md:mb-3">{ranges}</div>
      </div>
      <div className={FIGURES}>
        <Figure
          value={added}
          label={added === 1 ? "neues Konto" : "neue Konten"}
          detail={since(shown)}
        />
        <Figure
          value={weeks[weeks.length - 1]?.total ?? 0}
          label="insgesamt"
          detail="Stand heute"
        />
        <TotalLine weeks={shown} />
      </div>
      {added === 0 ? (
        <NothingInRange onAll={range === "all" ? undefined : onAll}>
          In diesem Zeitraum kam kein Konto dazu.
        </NothingInRange>
      ) : (
        <WeekChart
          weeks={shown}
          value={(week) => week.newUsers}
          describe={(week) => [
            counted(week.newUsers, "neues Konto", "neue Konten"),
            `${formatCount(week.total)} insgesamt`,
          ]}
        />
      )}
      <Note icon={History}>Gelöschte Konten fehlen auch rückwirkend.</Note>
    </>
  );
}

function since(weeks: readonly Week[]): string {
  return weeks.length === 0 ? "" : `seit ${formatDate(weeks[0].start.getTime())}`;
}

function NothingInRange({
  onAll,
  children,
}: {
  readonly onAll: (() => void) | undefined;
  readonly children: ReactNode;
}) {
  return (
    <div className="mt-5 flex h-[138px] flex-col items-center justify-center gap-2.5 border-ink/16 border-b text-[12.5px] text-ink/64">
      {children}
      {onAll !== undefined && (
        <button type="button" className={cn(LIGHT_BUTTON, "text-ink")} onClick={onAll}>
          Alles anzeigen
        </button>
      )}
    </div>
  );
}

/** The groups of the second question, in the order they come around signing up. */
function firstAlbums(count: Counts) {
  const bar = (name: string, group: AdminUserGroup, fill: GroupBar["fill"]): GroupBar => ({
    name,
    group,
    users: count(group),
    fill,
  });
  return {
    long: [
      bar("mehr als 1 Tag vorher", "FIRST_DAYS_BEFORE", "accent"),
      bar("1 Stunde bis 1 Tag vorher", "FIRST_HOURS_BEFORE", "accent"),
    ],
    short: [bar("weniger als 1 Stunde vorher", "FIRST_MINUTES_BEFORE", "accentHatched")],
    after: [
      bar("innerhalb 1 Stunde danach", "FIRST_MINUTES_AFTER", "solid"),
      bar("1 Stunde bis 1 Tag danach", "FIRST_HOURS_AFTER", "solid"),
      bar("später", "FIRST_DAYS_AFTER", "solid"),
    ],
    none: [bar("gar kein Album", "NO_COPIES", "hatched")],
  };
}

const total = (bars: readonly GroupBar[]) => bars.reduce((users, bar) => users + bar.users, 0);

function BeforeSignup({ statistics }: { readonly statistics: AdminStatisticsDto }) {
  const wide = useWide();
  const count = countsOf(statistics);
  const { long, short, after, none } = firstAlbums(count);
  const highest = Math.max(...[...long, ...short, ...after, ...none].map((bar) => bar.users));
  const owners = statistics.usersWithCopies ?? 0;
  const copies = statistics.copies ?? 0;
  const early = count("BEFORE_SIGNUP");
  const earlyCopies = statistics.copiesBeforeSignup ?? 0;
  const first = earliest(statistics);

  return (
    <>
      <Answer>{beforeAnswer(statistics, count)}</Answer>
      <div className={FIGURES}>
        <Figure
          value={early}
          label={`von ${counted(owners, "Nutzer", "Nutzern")} mit Alben`}
          detail={`${percent(early, owners)} haben schon vor der Registrierung Alben eingetragen`}
          group="BEFORE_SIGNUP"
          accent
        />
        <Figure
          value={earlyCopies}
          label={`von ${counted(copies, "Album", "Alben")}`}
          detail={`${percent(earlyCopies, copies)} aller Alben stammen von vor der Registrierung`}
        />
      </div>

      {wide ? (
        <div className="mt-[26px] flex max-w-[900px] gap-3.5">
          <Columns
            title={`Sammelt ohne Konto: ${formatCount(total(long))}`}
            detail={`Stunden bis Tage vorher${first === null || total(long) === 0 ? "" : `, frühester Fall ${first}`}`}
            line="border-accent text-accent-strong"
            bars={long}
            highest={highest}
          />
          <Columns
            title={`Kurz vorher: ${formatCount(total(short))}`}
            detail="unter 1 Stunde"
            line="border-accent border-dashed text-accent-strong"
            bars={short}
            highest={highest}
          />
          <div aria-hidden className="flex w-[86px] flex-none flex-col items-center">
            <span className="flex min-h-[62px] items-end pb-1 font-bold text-[11.5px]">
              Registrierung
            </span>
            <span className="flex-1 border-ink border-l-2" />
          </div>
          <Columns
            title={`Erst nach der Registrierung: ${formatCount(total(after))}`}
            line="border-ink/45"
            bars={after}
            highest={highest}
          />
          <Columns
            title={`Ohne Album: ${formatCount(total(none))}`}
            line="border-ink/22 text-ink/64"
            bars={none}
            highest={highest}
          />
        </div>
      ) : (
        <div className="mt-5">
          <GroupBars bars={[...long, ...short]} scale={highest} />
          <p className="my-1 flex items-center gap-2 font-bold text-[11.5px]">
            Registrierung
            <span aria-hidden className="h-0 flex-1 border-ink border-t-2" />
          </p>
          <GroupBars bars={after} scale={highest} />
          <div className="mt-2">
            <GroupBars bars={none} scale={highest} />
          </div>
        </div>
      )}

      <div className="mt-3.5">
        <Note icon={EyeOff}>
          Wer nie ein Konto anlegt, taucht hier nicht auf. Eine Quote „ausprobiert, dann
          registriert“ gibt es deshalb nicht.
        </Note>
        <Note icon={Clock}>
          Der Zeitpunkt eines Albums kommt von der Uhr des Geräts und kann in Ausnahmen falsch sein.
        </Note>
      </div>
    </>
  );
}

function Columns({
  title,
  detail,
  line,
  bars,
  highest,
}: {
  readonly title: string;
  readonly detail?: string;
  readonly line: string;
  readonly bars: readonly GroupBar[];
  readonly highest: number;
}) {
  return (
    <div className="min-w-0" style={{ flex: bars.length }}>
      <div
        className={cn("min-h-[62px] border-t-2 pt-[5px] font-semibold text-[12px] leading-4", line)}
      >
        {title}
        {detail !== undefined && <p className="font-normal text-ink/64">{detail}</p>}
      </div>
      <div className="flex gap-3.5">
        {bars.map((bar) => (
          <GroupColumn key={bar.group} bar={bar} highest={highest} />
        ))}
      </div>
    </div>
  );
}

function Activity({ count }: { readonly count: Counts }) {
  return (
    <>
      <Answer>{activityAnswer(count)}</Answer>
      <div className="rounded-xl border border-line bg-paper px-4 py-3.5">
        <p className="mb-2.5">
          <Today />
        </p>
        <div className={FIGURES}>
          <Figure value={count("ACTIVE_7_DAYS")} label="aktiv in 7 Tagen" group="ACTIVE_7_DAYS" />
          <Figure
            value={count("ACTIVE_30_DAYS")}
            label="aktiv in 30 Tagen"
            group="ACTIVE_30_DAYS"
          />
        </div>
        <Note icon={Info}>
          Aktiv heißt: hat ein Album oder einen Wunsch hinzugefügt. Anmeldungen und App-Öffnungen
          werden nicht erfasst.
        </Note>
      </div>
    </>
  );
}

function Additions({
  weeks,
  ranges,
  onAll,
}: {
  readonly weeks: readonly Week[];
  readonly ranges: ReactNode;
  readonly onAll: () => void;
}) {
  const added = sum(weeks, (week) => week.copies);
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className={CAPTION}>Alben pro Woche</h3>
        {ranges}
      </div>
      <Figure
        value={added}
        label={added === 1 ? "Album hinzugefügt" : "Alben hinzugefügt"}
        detail={since(weeks)}
      />
      {added === 0 ? (
        <NothingInRange onAll={onAll}>In diesem Zeitraum kam kein Album dazu.</NothingInRange>
      ) : (
        <>
          <WeekChart
            weeks={weeks}
            value={(week) => week.copies}
            describe={(week) => [
              counted(week.copies, "Album", "Alben"),
              `von ${counted(week.contributors, "Nutzer", "Nutzern")}`,
            ]}
            people
          />
          <p className="mt-1 font-medium text-[10.5px] text-ink/64">
            Untere Zeile: beteiligte Nutzer je Woche
          </p>
          <Note icon={Info}>
            {busiestWeek(weeks)} Sprünge entstehen, wenn Einzelne ganze Sammlungen eintragen.
          </Note>
        </>
      )}
    </>
  );
}

function bars(shares: readonly Share[], count: Counts, hatched?: AdminUserGroup): GroupBar[] {
  return shares.map(([name, group]) => ({
    name,
    group,
    users: count(group),
    fill: group === hatched ? "hatched" : "solid",
  }));
}

const SIZES: readonly Share[] = [
  ["0 Alben (leer)", "NO_COPIES"],
  ["1 bis 9", "COPIES_1_TO_9"],
  ["10 bis 49", "COPIES_10_TO_49"],
  ["50 bis 99", "COPIES_50_TO_99"],
  ["ab 100", "COPIES_100_UP"],
];

function Sizes({
  statistics,
  overview,
}: {
  readonly statistics: AdminStatisticsDto;
  readonly overview: AdminOverviewDto | undefined;
}) {
  const count = countsOf(statistics);
  const sizes = bars(SIZES, count, "NO_COPIES");
  return (
    <>
      <Answer>{sizeAnswer(count, overview)}</Answer>
      <GroupBars
        bars={sizes}
        of={statistics.users ?? 0}
        scale={Math.max(...sizes.map((bar) => bar.users))}
      />
    </>
  );
}

function Origin({ statistics }: { readonly statistics: AdminStatisticsDto }) {
  const count = countsOf(statistics);
  const users = statistics.users ?? 0;
  const methods = bars(METHODS, count, "METHOD_UNKNOWN");
  const unknown = count("PLATFORM_UNKNOWN");
  const known = PLATFORMS.filter(([, group]) => count(group) > 0);
  const tones = ["bg-ink/78", "bg-ink/45", "bg-ink/22"];
  return (
    <>
      <Answer>{originAnswer(users, count)}</Answer>
      <h3 className={cn(CAPTION, "mb-2")}>Anmeldeart</h3>
      <GroupBars bars={methods} of={users} scale={Math.max(...methods.map((bar) => bar.users))} />

      <h3 className={cn(CAPTION, "mt-6 mb-2.5")}>Plattform bei der Registrierung</h3>
      <div className="flex h-[22px] max-w-[640px] gap-0.5 overflow-hidden rounded">
        {known.map(([name, group], index) => (
          <Link
            key={group}
            to="/admin"
            search={{ group }}
            aria-label={`${name}: ${formatCount(count(group))} Nutzer, gefilterte Liste öffnen`}
            className={cn("min-w-2 hover:opacity-80", tones[index])}
            style={{ flex: count(group) }}
          />
        ))}
        {unknown > 0 && (
          <Link
            to="/admin"
            search={{ group: "PLATFORM_UNKNOWN" }}
            className="flex min-w-[92px] items-center rounded-r border border-ink/45 border-dashed pl-2.5 font-medium text-[11.5px] text-ink/64 hover:text-ink"
            style={{ flex: unknown }}
          >
            {formatCount(unknown)} unbekannt
          </Link>
        )}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-medium text-[12.5px]">
        {known.map(([name, group], index) => (
          <span key={group} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn("h-2.5 w-2.5 rounded-[2px]", tones[index])} />
            {name} <b>{formatCount(count(group))}</b>
          </span>
        ))}
        <span className="text-ink/64">
          bekannt bei {formatCount(users - unknown)} von {formatCount(users)}
        </span>
      </p>
      <Note icon={Info}>
        Die Plattform wird erst seit Kurzem erfasst. Ältere Konten bleiben unbekannt.
      </Note>
    </>
  );
}

function Features({ statistics }: { readonly statistics: AdminStatisticsDto }) {
  const count = countsOf(statistics);
  const users = statistics.users ?? 0;
  return (
    <>
      <Answer>{featureAnswer(count)}</Answer>
      <GroupBars bars={bars(FEATURES, count)} of={users} scale={users} />
      <p className="mt-2 text-[11.5px] text-ink/64">
        Anteil an allen {formatCount(users)} Konten. Die volle Breite steht für alle.
      </p>
    </>
  );
}

function QuestionSkeleton() {
  return (
    <div aria-busy="true" aria-label="Lädt">
      <Bar className="w-[min(100%,420px)]" />
      <Bar className="mt-3 w-[min(70%,300px)]" />
      <div className="mt-6 flex gap-9">
        <Bar className="h-8 w-28 rounded-md" />
        <Bar className="h-8 w-28 rounded-md" />
      </div>
      <div className="mt-5 flex h-[138px] items-end gap-1.5 border-line border-b">
        {[30, 44, 92, 26, 36, 60, 24, 48, 70, 110].map((height) => (
          <span
            key={height}
            className="mc-shimmer block flex-1 rounded-t-[2px]"
            style={{ height }}
          />
        ))}
      </div>
    </div>
  );
}

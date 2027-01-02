import { Meter } from "@/features/admin/UserListPage";
import type { AdminUserDetailDto, AdminUserRowDto } from "@/features/admin/adminApi";
import {
  counted,
  formatDate,
  formatDateTime,
  formatSize,
  formatSpan,
  providerName,
  signupOrigin,
} from "@/features/admin/adminFormat";
import { CAPTION, PANEL, Pill } from "@/features/admin/parts";
import { useWide } from "@/features/admin/useWide";
import { cn } from "@/lib/utils";
import {
  BadgeCheck,
  Check,
  ChevronDown,
  Copy,
  Globe,
  History,
  Lock,
  Minus,
  Users,
} from "lucide-react";
import { type ReactNode, useState } from "react";

const VISIBILITY = {
  ONLY_ME: [Lock, "Nur das Konto selbst"],
  FRIENDS: [Users, "Freunde"],
  PUBLIC: [Globe, "Öffentlich"],
} as const;

/** What the account is and what it shows others: two panels, or one that folds on a phone. */
export function AccountPanels({ detail }: { readonly detail: AdminUserDetailDto }) {
  const wide = useWide();
  const [open, setOpen] = useState(true);

  if (wide) {
    return (
      <>
        <section className={cn(PANEL, "px-[18px] pt-3 pb-2")}>
          <h2 className={cn(CAPTION, "mb-1")}>Konto</h2>
          <Account detail={detail} />
        </section>
        <section className={cn(PANEL, "px-[18px] pt-3 pb-2")}>
          <h2 className={cn(CAPTION, "mb-1")}>Freigaben</h2>
          <Sharing detail={detail} />
        </section>
      </>
    );
  }
  return (
    <section className={cn(PANEL, "min-w-0 px-3.5")}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-11 w-full items-center justify-between font-semibold text-[13px]"
        >
          Konto und Freigaben
          <ChevronDown
            size={15}
            strokeWidth={1.8}
            aria-hidden
            className={cn("text-ink/64 transition-transform", open && "rotate-180")}
          />
        </button>
      </h2>
      {open && (
        <div className="border-line border-t pb-1">
          <Account detail={detail} />
          <div className="border-line border-t" />
          <Sharing detail={detail} />
        </div>
      )}
    </section>
  );
}

function Account({ detail }: { readonly detail: AdminUserDetailDto }) {
  const { summary, storage } = detail;
  const used = storage?.usedBytes ?? 0;
  const quota = storage?.quotaBytes ?? 0;
  const ways = [
    ...(detail.hasPassword === true ? ["Passwort"] : []),
    ...(detail.providers ?? []).map(providerName),
  ];
  return (
    <dl>
      <Row label="E-Mail">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="break-all">{summary?.person?.email}</span>
          {summary?.emailVerified === true ? (
            <span className="inline-flex items-center gap-1 text-ink/64">
              <BadgeCheck size={13} strokeWidth={1.8} aria-hidden />
              bestätigt
            </span>
          ) : (
            <Pill tone="accent">unbestätigt</Pill>
          )}
        </span>
      </Row>
      <Row label="Beigetreten">
        {summary?.joinedAt != null && formatDateTime(summary.joinedAt)}
        <FirstAlbum summary={summary} />
      </Row>
      <Row label="Registriert über">{signupOrigin(summary) ?? "unbekannt"}</Row>
      <Row label="Anmeldearten">{ways.length === 0 ? "keine" : ways.join(" · ")}</Row>
      <Row label="Speicher">
        <span className="flex items-center gap-2.5">
          <span className="whitespace-nowrap tabular-nums">
            {formatSize(used)} <span className="text-ink/64">von {formatSize(quota)}</span>
          </span>
          {used > 0 && quota > 0 && (
            <Meter share={used / quota} className="h-[5px] max-w-[140px] flex-1" />
          )}
        </span>
      </Row>
      <Row label="Push-Geräte">{detail.pushDevices ?? 0}</Row>
      <Row label="Nutzer-ID">
        <CopyableId id={summary?.person?.id ?? ""} />
      </Row>
    </dl>
  );
}

/**
 * When the first album came, measured against the account. The app keeps records without an
 * account and sends them up after signing up, so albums older than the account are no mistake.
 */
function FirstAlbum({ summary }: { readonly summary: AdminUserRowDto | null | undefined }) {
  const copies = summary?.copies ?? 0;
  const before = summary?.copiesBeforeSignup ?? 0;
  const quiet = "mt-1 font-normal text-[12px] text-ink/64 leading-[17px]";
  if (copies === 0) return <p className={quiet}>Noch kein Album.</p>;
  if (summary?.firstCopyAt == null || summary.joinedAt == null) return null;
  const span = formatSpan(summary.firstCopyAt - Date.parse(summary.joinedAt));
  if (before === 0) return <p className={quiet}>Erstes Album {span} nach der Registrierung.</p>;
  return (
    <div className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-accent/10 px-2.5 py-2 text-[12px] text-accent-strong leading-[17px]">
      <History size={14} strokeWidth={2} aria-hidden className="mt-px flex-none" />
      <p>
        <b>
          {before === copies
            ? copies === 1
              ? "Das einzige Album"
              : `Alle ${counted(copies, "Album", "Alben")}`
            : `${before} von ${counted(copies, "Album", "Alben")}`}{" "}
          schon vorher hinzugefügt
        </b>
        , das erste am {formatDate(summary.firstCopyAt)}, {span} vor der Registrierung.{" "}
        <span className="font-normal text-ink">
          Ohne Konto auf dem Gerät gesammelt und danach hochgeladen.
        </span>
      </p>
    </div>
  );
}

function Sharing({ detail }: { readonly detail: AdminUserDetailDto }) {
  const { sharing } = detail;
  return (
    <dl>
      <Row label="Sammlung">
        <Audience value={sharing?.collectionVisibility} />
      </Row>
      <Row label="Wishlist">
        <Audience value={sharing?.wishlistVisibility} />
      </Row>
      <Row label="Auffindbar">
        <YesNo value={sharing?.findable === true} />
      </Row>
      <Row label="Preise sichtbar">
        <YesNo value={sharing?.pricesPublic === true} />
      </Row>
      <Row label="Bewertungen sichtbar">
        <YesNo value={sharing?.ratingsShared === true} />
      </Row>
    </dl>
  );
}

function Row({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 border-line border-t py-[9px] first:border-t-0 md:grid-cols-[140px_minmax(0,1fr)]">
      <dt className="font-medium text-[12.5px] text-ink/64 leading-[18px]">{label}</dt>
      <dd className="min-w-0 font-medium text-[13px] leading-[18px]">{children}</dd>
    </div>
  );
}

function Audience({ value }: { readonly value: keyof typeof VISIBILITY | null | undefined }) {
  if (value == null) return null;
  const [Icon, label] = VISIBILITY[value];
  return (
    <span className="inline-flex items-center gap-[5px]">
      <Icon size={13} strokeWidth={1.8} aria-hidden className="text-ink/64" />
      {label}
    </span>
  );
}

function YesNo({ value }: { readonly value: boolean }) {
  const Icon = value ? Check : Minus;
  return (
    <span className={cn("inline-flex items-center gap-[5px]", !value && "text-ink/64")}>
      <Icon size={13} strokeWidth={2.2} aria-hidden />
      {value ? "ja" : "nein"}
    </span>
  );
}

function CopyableId({ id }: { readonly id: string }) {
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      // Refused by the browser. The id is right there to select.
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  return (
    <span className="flex items-center gap-1.5">
      <code className="min-w-0 break-all font-medium font-mono text-[12px]">{id}</code>
      <button
        type="button"
        aria-label={copied ? "Kopiert" : "Nutzer-ID kopieren"}
        onClick={() => void copy()}
        className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-md border border-line text-ink/64 hover:bg-ink/5"
      >
        <Icon size={13} strokeWidth={1.8} aria-hidden />
      </button>
    </span>
  );
}

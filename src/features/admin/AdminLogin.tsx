import type { AdminLoginSearch } from "@/features/admin/adminSearch";
import { signIn } from "@/features/admin/adminSession";
import { cn } from "@/lib/utils";
import {
  CircleAlert,
  Clock,
  Disc3,
  Lock,
  type LucideIcon,
  Repeat,
  RotateCw,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { type ReactNode, useState } from "react";

const GROUP = "rekordo-admins";
/** What the backend reads its Authentik application from. Names only, never values. */
const REQUIRED_VALUES = ["MC_ADMIN_OIDC_CLIENT_ID", "MC_ADMIN_OIDC_CLIENT_SECRET"];

/** The door (1a to 1e). `expired` is a session that ran out, which nobody did wrong. */
export function AdminLogin({
  search,
  expired,
}: {
  readonly search: AdminLoginSearch;
  readonly expired: boolean;
}) {
  const [leaving, setLeaving] = useState(false);
  const { error } = search;
  const go = (switchAccount: boolean) => {
    setLeaving(true);
    signIn({ switchAccount });
  };

  const [Icon, label] =
    error === "noAccess"
      ? ([Repeat, "Mit anderem Konto anmelden"] as const)
      : error === "failed"
        ? ([RotateCw, "Erneut anmelden"] as const)
        : ([ShieldCheck, "Mit Authentik anmelden"] as const);

  return (
    <main className="flex min-h-full items-center justify-center bg-canvas p-4 text-ink">
      <div className="w-full max-w-[460px] rounded-[14px] border border-line bg-surface px-[30px] pt-[30px] pb-[26px]">
        <div className="flex items-center gap-[9px]">
          <Disc3 size={20} strokeWidth={1.6} aria-hidden />
          <span className="font-serif text-[20px]">Rekordo</span>
          <AdminStamp />
        </div>
        <h1 className="mt-[22px] mb-1.5 font-serif text-[26px] leading-[1.15]">Interner Bereich</h1>
        <p className="mb-5 text-[13.5px] text-ink/64 leading-5">
          Nur zum Nachschauen. Zugang über Authentik, für Mitglieder der Admin-Gruppe.
        </p>

        {error === "noAccess" && (
          <Notice icon={Lock} tone="accent" title="Kein Zugriff">
            {search.account === undefined ? (
              "Dein Authentik-Konto ist nicht in der Gruppe "
            ) : (
              <>
                Du bist bei Authentik als <b className="break-words">{search.account}</b>{" "}
                angemeldet, aber nicht in der Gruppe{" "}
              </>
            )}
            <code className="font-medium font-mono text-[12px]">{GROUP}</code>. Die Gruppe wird in
            Authentik vergeben, nicht hier.
          </Notice>
        )}
        {error === "failed" && (
          <Notice icon={CircleAlert} tone="accent" title="Anmeldung fehlgeschlagen">
            Authentik hat die Anmeldung abgebrochen oder nicht rechtzeitig geantwortet. Versuch es
            noch einmal.
            {search.reason !== undefined && (
              <span className="mt-1.5 block break-all font-mono text-[11.5px] text-ink/64">
                Fehler: {search.reason}
              </span>
            )}
          </Notice>
        )}
        {error === "unavailable" && (
          <Notice icon={Settings} title="Anmeldung nicht eingerichtet">
            Dem Server fehlt mindestens einer dieser Werte in der Umgebung:
            <span className="mt-1.5 block font-mono text-[12px] leading-[18px]">
              {REQUIRED_VALUES.map((name) => (
                <span key={name} className="block break-all">
                  {name}
                </span>
              ))}
            </span>
          </Notice>
        )}
        {error === undefined && expired && (
          <Notice icon={Clock} title="Sitzung abgelaufen">
            Eine Sitzung hält 8 Stunden. Nach der Anmeldung bist du wieder auf der Seite, die du
            zuletzt offen hattest.
          </Notice>
        )}

        <SignInButton
          icon={Icon}
          disabled={leaving || error === "unavailable"}
          onClick={() => go(error === "noAccess")}
        >
          {label}
        </SignInButton>
      </div>
    </main>
  );
}

export function AdminStamp({ small = false }: { readonly small?: boolean }) {
  return (
    <span
      className={cn(
        "rounded bg-accent font-mono font-semibold text-white uppercase leading-none",
        small
          ? "px-1.5 py-[3px] text-[9.5px] tracking-[.1em]"
          : "px-[7px] py-1 text-[10px] tracking-[.12em]",
      )}
    >
      Admin
    </span>
  );
}

export function SignInButton({
  icon: Icon,
  disabled,
  onClick,
  children,
}: {
  readonly icon: LucideIcon;
  readonly disabled?: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-[46px] w-full items-center justify-center gap-[9px] rounded-[10px] bg-ink font-semibold text-[14px] text-paper transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:bg-ink/7 disabled:text-ink/58"
    >
      <Icon size={16} strokeWidth={1.9} aria-hidden />
      {children}
    </button>
  );
}

function Notice({
  icon: Icon,
  title,
  tone = "quiet",
  children,
}: {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly tone?: "quiet" | "accent";
  readonly children: ReactNode;
}) {
  const accent = tone === "accent";
  return (
    <div
      className={cn(
        "mb-4 flex gap-2.5 rounded-[10px] border px-3.5 py-3",
        accent ? "border-accent/22 bg-accent/10" : "border-line bg-paper",
      )}
    >
      <Icon
        size={16}
        strokeWidth={1.9}
        aria-hidden
        className={cn("mt-px flex-none", accent && "text-accent-strong")}
      />
      <div className="min-w-0">
        <p className={cn("font-bold text-[13px] leading-[18px]", accent && "text-accent-strong")}>
          {title}
        </p>
        <div className="mt-0.5 text-[12.5px] leading-[18px]">{children}</div>
      </div>
    </div>
  );
}

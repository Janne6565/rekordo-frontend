import type { AdminCopyDto, AdminPhotoDto, AdminUserRowDto } from "@/features/admin/adminApi";
import { CONDITION_SHORT, FORMAT_LABELS } from "@janne6565/rekordo-shared";

/** How the panel writes things down. German only, whatever language the app is set to. */

const LOCALE = "de-DE";
const MB = 1024 * 1024;

export function formatCount(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

/** "1 Album", "34 Alben". */
export function counted(value: number, one: string, many: string): string {
  return `${formatCount(value)} ${value === 1 ? one : many}`;
}

export function formatDate(at: string | number): string {
  return new Date(at).toLocaleDateString(LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(at: string | number): string {
  const time = new Date(at).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
  return `${formatDate(at)}, ${time}`;
}

/** Kilobytes below a tenth of a megabyte, so that a small picture is never "0 MB". */
export function formatSize(bytes: number): string {
  if (bytes === 0) return "0 MB";
  if (bytes < MB / 10) return `${formatCount(Math.max(1, Math.round(bytes / 1024)))} KB`;
  const number = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  return `${number.format(bytes / MB)} MB`;
}

export function formatPrice(cents: number, currency: string | null | undefined): string {
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: currency ?? "EUR",
    }).format(cents / 100);
  } catch {
    // Whatever a device once synced. Shown as it is rather than as another currency.
    return `${new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2 }).format(cents / 100)} ${currency}`;
  }
}

/** Null for a copy nobody has said the format of. */
export function formatLabel(format: string | null | undefined): string | null {
  if (format == null || format === "" || format === "OTHER") return null;
  if (format === "CASSETTE") return "Kassette";
  if (format === "DIGITAL") return "Digital";
  return FORMAT_LABELS[format as keyof typeof FORMAT_LABELS] ?? format;
}

export function conditionLabel(condition: string | null | undefined): string | null {
  if (condition == null || condition === "") return null;
  return CONDITION_SHORT[condition as keyof typeof CONDITION_SHORT] ?? condition;
}

/** A day as the app stores it, or whatever else was typed there. */
export function purchase(copy: AdminCopyDto): string | null {
  const day = copy.purchasedOn;
  const parts = [
    day == null || day === "" ? null : /^\d{4}-\d{2}-\d{2}$/.test(day) ? formatDate(day) : day,
    copy.purchasedAt === "" ? null : copy.purchasedAt,
  ].filter((part) => part != null);
  return parts.length === 0 ? null : parts.join(" · ");
}

const COVER_SOURCES = [
  [/(^|\.)mzstatic\.com$/, "Apple Music"],
  [/(^|\.)discogs\.com$/, "Discogs"],
  [/(^|\.)(coverartarchive|archive)\.org$/, "Cover Art Archive"],
] as const;

export function coverSource(url: string | null | undefined): string | null {
  if (url == null || url === "") return null;
  try {
    const { hostname } = new URL(url);
    return COVER_SOURCES.find(([host]) => host.test(hostname))?.[1] ?? (hostname || null);
  } catch {
    return null;
  }
}

/** "image/heic" as "HEIC". */
export function imageType(photo: AdminPhotoDto): string {
  const type = photo.contentType?.split("/")[1]?.split("+")[0] ?? "";
  return type === "" ? "Datei" : type.toUpperCase();
}

export function photoFileName(photo: AdminPhotoDto): string {
  const type = imageType(photo).toLowerCase();
  return `${photo.id}.${type === "jpeg" ? "jpg" : type === "datei" ? "bin" : type}`;
}

export function providerName(provider: string): string {
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

const PLATFORMS = { IOS: "iOS", ANDROID: "Android", WEB: "Web" } as const;

export function signupMethod(row: AdminUserRowDto | null | undefined): string | null {
  if (row?.signupMethod == null) return null;
  return row.signupMethod === "email" ? "E-Mail" : providerName(row.signupMethod);
}

export function signupPlatform(row: AdminUserRowDto | null | undefined): string | null {
  return row?.signupPlatform == null ? null : PLATFORMS[row.signupPlatform];
}

/** "Google · iOS", or as much of it as was recorded. Null for neither. */
export function signupOrigin(row: AdminUserRowDto | null | undefined): string | null {
  const parts = [signupMethod(row), signupPlatform(row)].filter((part) => part !== null);
  return parts.length === 0 ? null : parts.join(" · ");
}

const MINUTE = 60_000;

/** "35 Minuten", "4 Stunden", "12 Tage": the largest unit there is at least one of. */
export function formatSpan(ms: number, short = false): string {
  const minutes = Math.round(Math.abs(ms) / MINUTE);
  if (minutes < 1) return short ? "unter 1 Min." : "weniger als 1 Minute";
  if (minutes < 60) return short ? `${minutes} Min.` : counted(minutes, "Minute", "Minuten");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return short ? `${hours} Std.` : counted(hours, "Stunde", "Stunden");
  const days = Math.round(minutes / 60 / 24);
  return counted(days, "Tag", "Tage");
}

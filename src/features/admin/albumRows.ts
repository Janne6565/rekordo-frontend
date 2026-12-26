import type { AdminCopyDto } from "@/features/admin/adminApi";
import {
  conditionLabel,
  coverSource,
  formatDateTime,
  formatLabel,
  formatPrice,
  purchase,
} from "@/features/admin/adminFormat";
import type { AlbumFilter } from "@/features/admin/adminSearch";

/** A copy that is still nothing but the number on its sleeve. */
export function isPending(copy: { readonly pendingBarcode?: string | null }): boolean {
  return copy.pendingBarcode != null && copy.pendingBarcode !== "";
}

export function matchesFilter(copy: AdminCopyDto, filter: AlbumFilter | undefined): boolean {
  if (filter === undefined) return true;
  if (filter === "hidden") return copy.hidden === true;
  return filter === "manual" ? copy.manual === true : isPending(copy);
}

export function matchesTerm(copy: AdminCopyDto, term: string): boolean {
  const wanted = term.trim().toLocaleLowerCase("de");
  if (wanted === "") return true;
  return [copy.title, copy.artistName, copy.label, copy.catalogNumber, copy.pendingBarcode].some(
    (value) => value?.toLocaleLowerCase("de").includes(wanted),
  );
}

export function titleOf(record: {
  readonly title?: string | null;
  readonly pendingBarcode?: string | null;
}): string {
  if (isPending(record)) return record.pendingBarcode ?? "";
  return record.title == null || record.title === "" ? "Ohne Titel" : record.title;
}

/** Medium first, then the sleeve, the way sellers write it: "NM / VG+". */
export function conditionPair(copy: AdminCopyDto): string | null {
  const medium = conditionLabel(copy.condition);
  const sleeve = conditionLabel(copy.sleeveCondition);
  if (medium === null && sleeve === null) return null;
  return sleeve === null ? medium : `${medium ?? "?"} / ${sleeve}`;
}

export function priceOf(copy: AdminCopyDto): string | null {
  return copy.pricePaidCents == null ? null : formatPrice(copy.pricePaidCents, copy.currency);
}

export interface AlbumFacts {
  readonly rows: readonly (readonly [label: string, value: string])[];
  /** What the owner could have said and did not, in one line instead of five empty rows. */
  readonly missing: readonly string[];
}

export function factsOf(copy: AdminCopyDto): AlbumFacts {
  const medium = conditionLabel(copy.condition);
  const sleeve = conditionLabel(copy.sleeveCondition);
  const condition = [
    medium === null ? null : `Medium ${medium}`,
    sleeve === null ? null : `Hülle ${sleeve}`,
  ].filter((part) => part !== null);
  const pressing = [copy.label, copy.catalogNumber].filter((part) => part != null && part !== "");

  const optional: readonly [string, string | null][] = [
    ["Format", formatLabel(copy.format)],
    ["Jahr", copy.year == null ? null : String(copy.year)],
    ["Zustand", condition.length === 0 ? null : condition.join(" · ")],
    ["Bewertung", copy.rating == null ? null : String(copy.rating)],
    ["Preis", priceOf(copy)],
    ["Kauf", purchase(copy)],
  ];
  const quiet: readonly [string, string | null][] = [
    ["Label", pressing.length === 0 ? null : pressing.join(" · ")],
    [
      isPending(copy) ? "Gescannt" : "Hinzugefügt",
      copy.createdAt == null ? null : formatDateTime(copy.createdAt),
    ],
    ["Cover-Quelle", coverSource(copy.coverArtUrl)],
    ["Katalog-ID", copy.releaseId ?? copy.albumId ?? null],
  ];
  const given = [...optional, ...quiet].filter((row): row is [string, string] => row[1] !== null);
  return {
    rows: given,
    // Nothing but a number has been given yet, so nothing is missing from it either.
    missing: isPending(copy) ? [] : optional.filter(([, value]) => value === null).map(([l]) => l),
  };
}

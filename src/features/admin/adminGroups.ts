import type { AdminUsersGroupItem } from "@/api/generated/rekordoAPI.schemas";

/** The groups of accounts that are counted on the statistics page and filtered by in the list. */
export type AdminUserGroup = AdminUsersGroupItem;

export interface GroupFamily {
  readonly name: string;
  /** Whether somebody can be in two of them. If not, picking one takes the place of another. */
  readonly exclusive: boolean;
  readonly groups: readonly (readonly [group: AdminUserGroup, name: string])[];
}

export const FAMILIES: readonly GroupFamily[] = [
  {
    name: "Erstes Album",
    exclusive: true,
    groups: [
      ["BEFORE_SIGNUP", "Schon vor der Registrierung genutzt"],
      ["FIRST_DAYS_BEFORE", "Erstes Album mehr als 1 Tag vorher"],
      ["FIRST_HOURS_BEFORE", "Erstes Album 1 Stunde bis 1 Tag vorher"],
      ["FIRST_MINUTES_BEFORE", "Erstes Album weniger als 1 Stunde vorher"],
      ["FIRST_MINUTES_AFTER", "Erstes Album innerhalb 1 Stunde danach"],
      ["FIRST_HOURS_AFTER", "Erstes Album 1 Stunde bis 1 Tag danach"],
      ["FIRST_DAYS_AFTER", "Erstes Album mehr als 1 Tag danach"],
    ],
  },
  {
    name: "Sammlung",
    exclusive: true,
    groups: [
      ["NO_COPIES", "Ohne Alben"],
      ["COPIES_1_TO_9", "1 bis 9 Alben"],
      ["COPIES_10_TO_49", "10 bis 49 Alben"],
      ["COPIES_50_TO_99", "50 bis 99 Alben"],
      ["COPIES_100_UP", "Ab 100 Alben"],
    ],
  },
  {
    name: "Aktivität",
    exclusive: true,
    groups: [
      ["ACTIVE_7_DAYS", "Aktiv in 7 Tagen"],
      ["ACTIVE_30_DAYS", "Aktiv in 30 Tagen"],
    ],
  },
  {
    name: "Anmeldeart",
    exclusive: true,
    groups: [
      ["METHOD_GOOGLE", "Anmeldung: Google"],
      ["METHOD_APPLE", "Anmeldung: Apple"],
      ["METHOD_EMAIL", "Anmeldung: E-Mail"],
      ["METHOD_UNKNOWN", "Anmeldung: unbekannt"],
    ],
  },
  {
    name: "Plattform",
    exclusive: true,
    groups: [
      ["PLATFORM_ANDROID", "Plattform: Android"],
      ["PLATFORM_IOS", "Plattform: iOS"],
      ["PLATFORM_WEB", "Plattform: Web"],
      ["PLATFORM_UNKNOWN", "Plattform: unbekannt"],
    ],
  },
  {
    name: "Merkmale",
    exclusive: false,
    groups: [
      ["EMAIL_UNVERIFIED", "E-Mail unbestätigt"],
      ["WITH_HANDLE", "Mit Handle"],
      ["WITH_WISHES", "Mit Wishlist"],
      ["WITH_FRIENDS", "Mit Freunden"],
      ["WITH_PHOTOS", "Mit eigenen Fotos"],
      ["WITH_PUSH", "Mit Push"],
    ],
  },
];

/** The ones asked for most, one press away. The rest is in the menu beside them. */
export const QUICK_GROUPS: readonly AdminUserGroup[] = [
  "BEFORE_SIGNUP",
  "NO_COPIES",
  "ACTIVE_30_DAYS",
  "EMAIL_UNVERIFIED",
];

const NAMES = new Map<string, string>(FAMILIES.flatMap((family) => [...family.groups]));

export function groupName(group: AdminUserGroup): string {
  return NAMES.get(group) ?? group;
}

/** "A,B" from an address, without what is no group. Undefined rather than empty. */
export function cleanGroups(value: unknown): string | undefined {
  return joinGroups(readGroups(typeof value === "string" ? value : undefined));
}

export function readGroups(value: string | undefined): readonly AdminUserGroup[] {
  const known = (value ?? "").split(",").filter((part): part is AdminUserGroup => NAMES.has(part));
  return [...new Set(known)];
}

export function joinGroups(groups: readonly AdminUserGroup[]): string | undefined {
  return groups.length === 0 ? undefined : groups.join(",");
}

/** Takes the group out if it is in, or else puts it in, in place of any that rule it out. */
export function toggleGroup(
  groups: readonly AdminUserGroup[],
  group: AdminUserGroup,
): readonly AdminUserGroup[] {
  if (groups.includes(group)) return groups.filter((other) => other !== group);
  const family = FAMILIES.find((candidate) => candidate.groups.some(([name]) => name === group));
  const ruledOut =
    family?.exclusive === true ? family.groups.map(([name]) => name) : ([] as AdminUserGroup[]);
  return [...groups.filter((other) => !ruledOut.includes(other)), group];
}

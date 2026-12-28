import type { AdminCopyDto } from "@/features/admin/adminApi";
import {
  coverSource,
  formatPrice,
  formatSize,
  purchase,
  signupOrigin,
} from "@/features/admin/adminFormat";
import { parseListSearch, parseLoginSearch, parseUserSearch } from "@/features/admin/adminSearch";
import { forgetSession, hadSession, takeReturnAddress } from "@/features/admin/adminSession";
import { conditionPair, factsOf, matchesFilter, matchesTerm } from "@/features/admin/albumRows";
import { readClock } from "@/features/admin/useSessionClock";
import { beforeEach, describe, expect, it } from "vitest";

const copy = (overrides: Partial<AdminCopyDto> = {}): AdminCopyDto => ({
  id: "c1",
  title: "Dummy",
  artistName: "Portishead",
  createdAt: Date.UTC(2026, 10, 2),
  ...overrides,
});

describe("the address", () => {
  it("keeps what it knows and drops what it does not", () => {
    expect(parseListSearch({ q: 1977, sort: "COPIES", dir: "sideways", page: "3" })).toEqual({
      q: "1977",
      sort: "COPIES",
      dir: undefined,
      page: 3,
    });
    expect(parseListSearch({ page: "-1", sort: "password" })).toEqual({});
    expect(parseUserSearch({ tab: "settings", album: "a" })).toEqual({ album: "a" });
    expect(parseLoginSearch({ error: "anything" }).error).toBeUndefined();
  });
});

describe("where an account came from", () => {
  it("names what was recorded and leaves out what was not", () => {
    expect(signupOrigin({ signupPlatform: "IOS", signupMethod: "google" })).toBe("iPhone · Google");
    expect(signupOrigin({ signupPlatform: "WEB", signupMethod: "email" })).toBe("Web · E-Mail");
    expect(signupOrigin({ signupPlatform: null, signupMethod: "apple" })).toBe("Apple");
    expect(signupOrigin({})).toBeNull();
  });
});

describe("coming back from Authentik", () => {
  beforeEach(() => sessionStorage.clear());

  it("returns to a page of the panel, once", () => {
    sessionStorage.setItem("rekordo.admin.return", "/admin/users/1?tab=friends");
    expect(takeReturnAddress()).toBe("/admin/users/1?tab=friends");
    expect(takeReturnAddress()).toBeNull();
  });

  it.each(["https://evil.example/admin", "//evil.example/admin", "/account", "/administrator"])(
    "does not go to %s",
    (address) => {
      sessionStorage.setItem("rekordo.admin.return", address);
      expect(takeReturnAddress()).toBeNull();
    },
  );

  it("does not call a deliberate sign-out an expired session", () => {
    sessionStorage.setItem("rekordo.admin.seen", "1");
    forgetSession();
    expect(hadSession()).toBe(false);
  });
});

describe("the session clock", () => {
  const now = Date.UTC(2026, 11, 26, 12);
  const inMinutes = (minutes: number) => new Date(now + minutes * 60_000).toISOString();

  it("speaks up in the last five minutes and then covers the page", () => {
    expect(readClock(inMinutes(6), now)).toEqual({ minutesLeft: null, over: false });
    expect(readClock(inMinutes(4.2), now)).toEqual({ minutesLeft: 5, over: false });
    expect(readClock(inMinutes(0), now)).toEqual({ minutesLeft: null, over: true });
  });
});

describe("how things are written", () => {
  it("never calls a small picture nothing", () => {
    expect(formatSize(0)).toBe("0 MB");
    expect(formatSize(40_000)).toBe("39 KB");
    expect(formatSize(20 * 1024 * 1024)).toBe("20 MB");
  });

  it("writes prices in their own currency, even one that does not exist", () => {
    expect(formatPrice(2800, "EUR")).toBe("28,00\u00a0€");
    expect(formatPrice(2800, "nope")).toBe("28,00 nope");
  });

  it("reads a purchase with either half missing", () => {
    expect(purchase(copy({ purchasedOn: "2026-05-03", purchasedAt: "Flohmarkt" }))).toBe(
      "03.05.2026 · Flohmarkt",
    );
    expect(purchase(copy({ purchasedAt: "Flohmarkt" }))).toBe("Flohmarkt");
    expect(purchase(copy())).toBeNull();
  });

  it("names the catalogue a cover came from by its host", () => {
    expect(coverSource("https://is1-ssl.mzstatic.com/a.jpg")).toBe("Apple Music");
    expect(coverSource("https://i.discogs.com/a.jpg")).toBe("Discogs");
    expect(coverSource("https://notdiscogs.com/a.jpg")).toBe("notdiscogs.com");
    expect(coverSource("quatsch")).toBeNull();
  });
});

describe("an album", () => {
  it("lists what was said and names what was not", () => {
    const facts = factsOf(copy({ format: "CASSETTE" }));
    expect(facts.rows[0]).toEqual(["Format", "Kassette"]);
    expect(facts.missing).toEqual(["Jahr", "Zustand", "Bewertung", "Preis", "Kauf"]);
  });

  it("counts a price of nothing as a price", () => {
    expect(factsOf(copy({ pricePaidCents: 0, currency: "EUR" })).missing).not.toContain("Preis");
  });

  it("does not complain about a copy that is still only a barcode", () => {
    const facts = factsOf(copy({ title: null, pendingBarcode: "4006381333931" }));
    expect(facts.missing).toEqual([]);
    expect(facts.rows.map(([label]) => label)).toContain("Gescannt");
  });

  it("shows a sleeve grade even without one for the medium", () => {
    expect(conditionPair(copy({ condition: "NM", sleeveCondition: "VG_PLUS" }))).toBe("NM / VG+");
    expect(conditionPair(copy({ sleeveCondition: "VG_PLUS" }))).toBe("? / VG+");
    expect(conditionPair(copy())).toBeNull();
  });

  it("is found by filter and by words", () => {
    expect(matchesFilter(copy({ hidden: true }), "hidden")).toBe(true);
    expect(matchesFilter(copy(), "barcode")).toBe(false);
    expect(matchesTerm(copy(), " PORTIS ")).toBe(true);
    expect(matchesTerm(copy({ pendingBarcode: "4006" }), "400")).toBe(true);
    expect(matchesTerm(copy(), "bowie")).toBe(false);
  });
});

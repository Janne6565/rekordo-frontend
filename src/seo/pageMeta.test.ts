import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SITE_ORIGIN, isAdminPath, pageMetaFor } from "@/seo/pageMeta";
import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";

// Echoes the key (and any handle), which is all these tests need to tell pages apart.
const t = ((key: string, options?: { handle?: string }) =>
  options?.handle ? `${key}:${options.handle}` : key) as unknown as TFunction;

describe("pageMetaFor", () => {
  it("indexes the start page with a canonical link to production", () => {
    const meta = pageMetaFor("/", t);
    expect(meta.indexable).toBe(true);
    expect(meta.canonical).toBe(`${SITE_ORIGIN}/`);
    expect(meta.title).toBe("meta.homeTitle");
  });

  it.each(["impressum", "datenschutz", "nutzungsbedingungen"])("indexes /legal/%s", (slug) => {
    const meta = pageMetaFor(`/legal/${slug}/`, t);
    expect(meta.indexable).toBe(true);
    expect(meta.canonical).toBe(`${SITE_ORIGIN}/legal/${slug}`);
  });

  it.each([
    "/wishlist",
    "/copies/2b7f1c7e/tracks",
    "/settings",
    "/account",
    "/signin",
    "/reset",
    "/friends",
    "/legal/unknown",
    "/nothing-here",
  ])("keeps %s out of the index", (path) => {
    const meta = pageMetaFor(path, t);
    expect(meta.indexable).toBe(false);
    expect(meta.canonical).toBeNull();
  });

  it("titles a public shelf by its handle but does not index it", () => {
    for (const path of ["/@janne", "/%40janne/wishlist"]) {
      const meta = pageMetaFor(path, t);
      expect(meta.title).toBe("@janne · app.name");
      expect(meta.description).toBe("meta.profileDescription:@janne");
      expect(meta.indexable).toBe(false);
    }
  });
});

describe("sitemap.xml", () => {
  // The sitemap is a static file, so nothing but this test keeps it in step with the
  // allow-list: a URL listed there that the app then marks noindex is a contradiction
  // Search Console reports as an error.
  it("lists only pages the app lets search engines index", () => {
    const xml = readFileSync(resolve(__dirname, "../../public/sitemap.xml"), "utf8");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) {
      expect(loc.startsWith(SITE_ORIGIN)).toBe(true);
      const meta = pageMetaFor(new URL(loc).pathname, t);
      expect(meta.indexable).toBe(true);
      expect(meta.canonical).toBe(loc);
    }
  });

  it("names the admin panel and keeps it out of the index", () => {
    expect(pageMetaFor("/admin/users/1", t)).toMatchObject({
      title: "Admin · app.name",
      indexable: false,
    });
    expect(isAdminPath("/administrator")).toBe(false);
  });
});

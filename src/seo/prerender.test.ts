import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { prerenderPages } from "@/seo/prerender";
import { IMPRESSUM, PRIVACY_POLICY } from "@janne6565/rekordo-shared";
import { describe, expect, it } from "vitest";

// The source index.html stands in for the built one: the build only adds hashed asset tags,
// and every tag the prerender rewrites is already in the source.
const template = readFileSync(resolve(__dirname, "../../index.html"), "utf8");
const pages = prerenderPages(template);
const page = (path: string) => {
  const found = pages.find((candidate) => candidate.path === path);
  if (found === undefined) throw new Error(`no page for ${path}`);
  return found.html;
};

describe("prerenderPages", () => {
  it("renders exactly the pages the sitemap lists", () => {
    const xml = readFileSync(resolve(__dirname, "../../public/sitemap.xml"), "utf8");
    const listed = [...xml.matchAll(/<loc>https:\/\/rekordo\.de([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(pages.map((p) => p.path).sort()).toEqual(listed.sort());
  });

  it("writes each page to its own file under prerendered/", () => {
    expect(pages.map((p) => p.file).sort()).toEqual([
      "prerendered/index.html",
      "prerendered/legal/datenschutz.html",
      "prerendered/legal/impressum.html",
      "prerendered/legal/nutzungsbedingungen.html",
    ]);
  });

  it("gives every page its own title, canonical and og:url", () => {
    const html = page("/legal/datenschutz");
    expect(html).toContain('<html lang="de"');
    expect(html).toContain("<title>Datenschutzerklärung · Rekordo</title>");
    expect(html).toContain('<link rel="canonical" href="https://rekordo.de/legal/datenschutz" />');
    expect(html).toContain('property="og:url" content="https://rekordo.de/legal/datenschutz"');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
  });

  it("puts the legal text itself into the root, in German", () => {
    const html = page("/legal/impressum");
    const root = html.slice(html.indexOf('<div id="root">'));
    expect(root).toContain(IMPRESSUM.title.de);
    expect(root).toContain(escapeHtml(IMPRESSUM.sections[0].paragraphs[0].de));
    expect(page("/legal/datenschutz")).toContain(escapeHtml(PRIVACY_POLICY.sections[0].heading.de));
  });

  it("puts the pitch on the start page and keeps the app's script tag", () => {
    const html = page("/");
    expect(html).toContain('<html lang="en"');
    expect(html).toContain("<h1");
    expect(html).toContain("No account needed");
    expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
  });

  it("fails loudly on a template that lost a tag it rewrites", () => {
    expect(() => prerenderPages(template.replace(/<title>[^<]*<\/title>/, ""))).toThrow(/title/);
  });
});

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

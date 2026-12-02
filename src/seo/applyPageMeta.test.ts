import { applyPageMeta } from "@/seo/applyPageMeta";
import { beforeEach, describe, expect, it } from "vitest";

const head = () => document.head;
const meta = (selector: string) => head().querySelector<HTMLMetaElement>(selector)?.content;

describe("applyPageMeta", () => {
  beforeEach(() => {
    head().innerHTML = '<meta name="description" content="default" />';
  });

  it("writes an indexable page's title, description and canonical link", () => {
    applyPageMeta(
      { title: "T", description: "D", indexable: true, canonical: "https://rekordo.de/" },
      "de",
    );
    expect(document.title).toBe("T");
    expect(document.documentElement.lang).toBe("de");
    expect(meta('meta[name="description"]')).toBe("D");
    expect(meta('meta[property="og:title"]')).toBe("T");
    expect(meta('meta[property="og:locale"]')).toBe("de_DE");
    expect(head().querySelector('meta[name="robots"]')).toBeNull();
    expect(head().querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe(
      "https://rekordo.de/",
    );
  });

  it("marks a private page noindex and drops the canonical link it inherited", () => {
    applyPageMeta(
      { title: "T", description: "D", indexable: true, canonical: "https://rekordo.de/" },
      "en",
    );
    applyPageMeta({ title: "X", description: "D", indexable: false, canonical: null }, "en");
    expect(meta('meta[name="robots"]')).toBe("noindex");
    expect(head().querySelector('link[rel="canonical"]')).toBeNull();
    expect(head().querySelector('meta[property="og:url"]')).toBeNull();
    expect(head().querySelectorAll('meta[name="description"]')).toHaveLength(1);
  });
});

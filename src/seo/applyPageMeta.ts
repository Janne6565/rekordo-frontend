import type { PageMeta } from "@/seo/pageMeta";

/**
 * Writes a {@link PageMeta} into the document head.
 *
 * Google renders the app before indexing it, so tags set here are the ones it reads.
 * Crawlers that do not run scripts (link previews, most of Bing's first pass) still get the
 * defaults written into index.html.
 */
export function applyPageMeta(meta: PageMeta, language: string, doc: Document = document): void {
  doc.title = meta.title;
  doc.documentElement.lang = language;

  setMeta(doc, "name", "description", meta.description);
  setMeta(doc, "property", "og:title", meta.title);
  setMeta(doc, "property", "og:description", meta.description);
  setMeta(doc, "name", "twitter:title", meta.title);
  setMeta(doc, "name", "twitter:description", meta.description);
  setMeta(doc, "property", "og:locale", language === "de" ? "de_DE" : "en_US");
  setMeta(doc, "name", "robots", meta.indexable ? null : "noindex");

  setCanonical(doc, meta.canonical);
  setMeta(doc, "property", "og:url", meta.canonical);
}

function setMeta(doc: Document, attr: "name" | "property", key: string, value: string | null) {
  let element = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (value === null) {
    element?.remove();
    return;
  }
  if (element === null) {
    element = doc.createElement("meta");
    element.setAttribute(attr, key);
    doc.head.appendChild(element);
  }
  element.content = value;
}

function setCanonical(doc: Document, href: string | null) {
  let link = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) {
    link?.remove();
    return;
  }
  if (link === null) {
    link = doc.createElement("link");
    link.rel = "canonical";
    doc.head.appendChild(link);
  }
  link.href = href;
}

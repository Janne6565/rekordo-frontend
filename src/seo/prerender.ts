/**
 * Build-time HTML for the pages search engines are allowed to index.
 *
 * The app renders everything in the browser, so a crawler that does not run scripts (Bing's
 * first pass, DuckDuckGo, every link-preview bot) sees an empty `<div id="root">` and the
 * generic head from index.html. For the handful of indexable pages this writes a copy of the
 * built index.html with that page's own head and its content already in the root. React's
 * `createRoot` replaces the root's children on its first render, so for a visitor the static
 * copy is what shows while the bundle loads, and then the app takes over.
 *
 * Imported by vite.config.ts, which bundles it for Node before the app's aliases exist, so
 * every import here is relative and nothing touches the DOM.
 */
import {
  LEGAL_DOCUMENTS,
  type LegalDocument,
  type LegalLanguage,
  sectionLabel,
} from "@janne6565/rekordo-shared";
import type { TFunction } from "i18next";
import { resources } from "../i18n/resources";
import { type PageMeta, pageMetaFor } from "./pageMeta";

/** Where a page's prerendered file lives in dist/, and which URL it answers. */
export interface PrerenderedPage {
  readonly path: string;
  readonly file: string;
  readonly html: string;
}

const LEGAL_SLUG: Record<LegalDocument["id"], string> = {
  impressum: "impressum",
  privacy: "datenschutz",
  terms: "nutzungsbedingungen",
};

/**
 * Every page in the sitemap, rendered into `template` (the built index.html).
 *
 * The start page is English, as the app is by default. The legal documents are German: that
 * is the binding text, and a German-language result is what a German court and a German
 * reader search for. The app re-renders them in the reader's own language once it loads.
 */
export function prerenderPages(template: string): PrerenderedPage[] {
  const home = renderPage(template, "/", "en", homeBody());
  const legal = LEGAL_DOCUMENTS.map((document) => {
    const path = `/legal/${LEGAL_SLUG[document.id]}`;
    return renderPage(template, path, "de", legalBody(document, "de"));
  });
  return [home, ...legal];
}

function renderPage(
  template: string,
  path: string,
  language: LegalLanguage,
  body: string,
): PrerenderedPage {
  const meta = pageMetaFor(path, translator(language));
  if (!meta.indexable || meta.canonical === null) {
    throw new Error(`Prerendering ${path}, which the app marks noindex`);
  }
  return {
    path,
    file: `prerendered${path === "/" ? "/index" : path}.html`,
    html: withBody(withHead(template, meta, language), body),
  };
}

/** A `t` over the bundled resources, enough for the few keys the head needs. */
export function translator(language: LegalLanguage): TFunction {
  const lookup = (key: string, options?: Record<string, string>) => {
    const value = key
      .split(".")
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        resources[language].common,
      );
    if (typeof value !== "string") throw new Error(`Missing translation: ${key}`);
    return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => options?.[name] ?? "");
  };
  return lookup as unknown as TFunction;
}

function withHead(template: string, meta: PageMeta, language: LegalLanguage): string {
  let html = template.replace(/<html lang="[^"]*"/, `<html lang="${language}"`);
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(meta.title)}</title>`);
  html = setContent(html, 'name="description"', meta.description);
  html = setContent(html, 'property="og:title"', meta.title);
  html = setContent(html, 'property="og:description"', meta.description);
  html = setContent(html, 'property="og:url"', meta.canonical ?? "");
  html = setContent(html, 'property="og:locale"', language === "de" ? "de_DE" : "en_US");
  html = setContent(html, 'name="twitter:title"', meta.title);
  html = setContent(html, 'name="twitter:description"', meta.description);
  return replaceOnce(
    html,
    /<\/head>/,
    `  <link rel="canonical" href="${escapeHtml(meta.canonical ?? "")}" />\n  </head>`,
  );
}

function withBody(template: string, body: string): string {
  return replaceOnce(template, /<div id="root"><\/div>/, `<div id="root">${body}</div>`);
}

/** Sets the content of the one meta tag carrying `attribute`, however it is wrapped. */
function setContent(html: string, attribute: string, value: string): string {
  const pattern = new RegExp(`(<meta\\s+${attribute}\\s+content=")[^"]*(")`);
  return replaceOnce(html, pattern, `$1${escapeHtml(value)}$2`);
}

/** A template that no longer has the tag it is meant to have fails the build, not the page. */
function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(html)) throw new Error(`index.html has nothing matching ${pattern}`);
  return html.replace(pattern, replacement);
}

/**
 * What the start page says before the app arrives: the pitch that the app itself never
 * makes, because it opens straight onto the reader's own shelf.
 */
function homeBody(): string {
  const t = translator("en");
  const de = translator("de");
  return `
<main class="mx-auto flex min-h-dvh max-w-[640px] flex-col justify-center px-6 py-16 text-ink">
  <p class="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-subtle">Rekordo</p>
  <h1 class="mt-3 font-serif text-[40px] leading-[1.1]">${escapeHtml(t("meta.homeTitle").replace(/^Rekordo · /, ""))}</h1>
  <p class="mt-5 text-[15px] leading-[1.7] text-ink/75">${escapeHtml(t("meta.description"))}</p>
  <p class="mt-3 text-[14px] leading-[1.7] text-ink-muted" lang="de">${escapeHtml(de("meta.description"))}</p>
  <ul class="mt-6 flex flex-col gap-2 text-[14px] leading-[1.6] text-ink/75">
    <li>Vinyl, CDs, cassettes and digital releases, with formats, conditions, prices and notes.</li>
    <li>A wishlist for what you are still hunting, and friends to share your shelf with.</li>
    <li>No account needed: your collection lives in your browser, and signing in syncs it.</li>
    <li>iPhone and Android apps that add a record from its barcode.</li>
  </ul>
  <p class="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
    <a class="font-semibold text-accent" href="/signin">${escapeHtml(t("public.signIn"))}</a>
    <a class="font-semibold text-accent" href="https://apps.apple.com/app/id6805122251">Rekordo for iPhone</a>
    <a class="font-semibold text-accent" href="https://play.google.com/store/apps/details?id=de.jannekeipert.musiccollector">Rekordo for Android</a>
  </p>
  <p class="mt-10 flex flex-wrap gap-x-4 text-[12px] text-ink-subtle">${legalLinks("de")}</p>
</main>`;
}

/** The document as LegalDocumentPage draws it, minus the app shell around it. */
function legalBody(document: LegalDocument, language: LegalLanguage): string {
  const sections = document.sections
    .map(
      (section, index) => `
    <section id="${escapeHtml(section.id)}">
      <h2 class="mt-8 font-serif text-[21px] leading-[1.25]">${escapeHtml(sectionLabel(document, index, language))}</h2>
      ${section.paragraphs
        .map(
          (paragraph) =>
            `<p class="mt-2 whitespace-pre-line text-[14px] leading-[1.75] text-ink/75">${escapeHtml(paragraph[language])}</p>`,
        )
        .join("\n      ")}
    </section>`,
    )
    .join("");
  const box = (text: string) =>
    `<p class="mt-5 rounded-xl bg-ink/5 px-3.5 py-3 text-[12.5px] leading-[1.6] text-ink/70">${escapeHtml(text)}</p>`;
  return `
<main class="mx-auto max-w-[620px] px-5 py-11 text-ink">
  <a class="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-subtle" href="/">Rekordo</a>
  <article class="mt-6">
    ${document.lede === null ? "" : `<p class="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-subtle">${escapeHtml(document.lede[language])}</p>`}
    <h1 class="mt-3 font-serif text-[38px] leading-[1.1]">${escapeHtml(document.title[language])}</h1>
    ${document.summary === null ? "" : box(document.summary[language])}
    ${sections}
    ${document.closing === null ? "" : box(document.closing[language])}
  </article>
  <p class="mt-10 flex flex-wrap gap-x-4 border-t border-line pt-4 text-[12px] text-ink-subtle">${legalLinks(language)}</p>
</main>`;
}

function legalLinks(language: LegalLanguage): string {
  return LEGAL_DOCUMENTS.map(
    (document) =>
      `<a href="/legal/${LEGAL_SLUG[document.id]}">${escapeHtml(document.title[language])}</a>`,
  ).join("");
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

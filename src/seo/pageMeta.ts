import type { TFunction } from "i18next";

/**
 * The one origin search engines should know Rekordo by.
 *
 * Staging runs the very same image, so the canonical link cannot be read off the address
 * bar: on staging.rekordo.de it would point search engines at staging. Staging is kept out
 * of the index by nginx's X-Robots-Tag instead (see nginx.conf), and its canonical links
 * name production, so the two can never compete for the same query.
 */
export const SITE_ORIGIN = "https://rekordo.de";

/** The pages that are worth a place in a search result, and the slugs `sitemap.xml` lists. */
const LEGAL_PAGES = {
  impressum: "impressum",
  datenschutz: "privacy",
  nutzungsbedingungen: "terms",
} as const;

export interface PageMeta {
  readonly title: string;
  readonly description: string;
  /** Whether search engines may index the page. Everything not listed here is `noindex`. */
  readonly indexable: boolean;
  /** Absolute URL of the indexable page, without query or hash. Null when not indexable. */
  readonly canonical: string | null;
}

/**
 * What the document head should say for a path.
 *
 * An allow-list rather than a deny-list. The library, a copy, the settings and the account
 * pages all live in one browser's IndexedDB: a crawler sees an empty shelf and a stranger
 * following the result would see their own, so none of them is a page. The public shelf at
 * `/@handle` is left out too: somebody handing a link to a friend has not agreed to be a
 * search result. And because a path nothing answers to still comes back 200 from the SPA,
 * anything unknown falls through to `noindex`, which keeps soft 404s out of the index.
 */
export function pageMetaFor(pathname: string, t: TFunction): PageMeta {
  const path = normalise(pathname);
  const description = t("meta.description");
  const name = t("app.name");

  if (path === "/") {
    return {
      title: t("meta.homeTitle"),
      description,
      indexable: true,
      canonical: `${SITE_ORIGIN}/`,
    };
  }

  const legal = /^\/legal\/([^/]+)$/.exec(path);
  if (legal !== null && legal[1] in LEGAL_PAGES) {
    const key = LEGAL_PAGES[legal[1] as keyof typeof LEGAL_PAGES];
    return {
      title: `${t(`meta.legal.${key}`)} · ${name}`,
      description,
      indexable: true,
      canonical: `${SITE_ORIGIN}${path}`,
    };
  }

  // Not translated: the panel exists in German only.
  if (isAdminPath(path)) {
    return { title: `Admin · ${name}`, description, indexable: false, canonical: null };
  }

  const handle = /^\/(@[^/]+)(?:\/wishlist)?$/.exec(safeDecode(path));
  if (handle !== null) {
    return {
      title: `${handle[1]} · ${name}`,
      description: t("meta.profileDescription", { handle: handle[1] }),
      indexable: false,
      canonical: null,
    };
  }

  return { title: name, description, indexable: false, canonical: null };
}

/** The operator's panel, which is not part of the app anybody else sees. */
export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** `/legal/impressum/` and `/legal/impressum` are one page. */
function normalise(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

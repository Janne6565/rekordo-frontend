import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Plugin, ResolvedConfig } from "vite";
import { prerenderPages } from "./prerender";

/**
 * Writes dist/prerendered/<path>.html for every indexable page after the build.
 *
 * After the bundle is written, not during it: the template has to be the *built* index.html,
 * with the hashed script and stylesheet tags in it, or the prerendered page would load an
 * app that does not exist. nginx serves these for exactly their own paths (see nginx.conf);
 * every other path still gets the plain shell, so a signed-in visitor opening /settings never
 * sees the start page's pitch flash past.
 */
export function prerenderPublicPages(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "rekordo:prerender-public-pages",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    closeBundle() {
      const outDir = join(config.root, config.build.outDir);
      const template = readFileSync(join(outDir, "index.html"), "utf8");
      for (const page of prerenderPages(template)) {
        const file = join(outDir, page.file);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, page.html);
      }
    },
  };
}

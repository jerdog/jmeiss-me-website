/**
 * Pre-renders the route handlers that vinext does not prerender (RSS/Atom/JSON feeds and
 * sitemap.xml) into static files for the Cloudflare Workers build. Workers have no
 * filesystem, so `lib/posts.ts` cannot read `content/posts/` at request time.
 *
 * Reuses the real route code (`app/**` GET handlers and `app/sitemap.ts`), runs it in
 * Node, and writes the output into `public/` (gitignored), which Vite copies into the
 * static assets. Run via `npm run generate:static` (the `*:vinext` scripts do this).
 *
 *   tsx scripts/generate-static-routes.ts          # generate
 *   tsx scripts/generate-static-routes.ts --clean  # remove generated files
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const OUTPUTS = ["index.xml", "atom.xml", "feed.json", "sitemap.xml"];

if (process.argv.includes("--clean")) {
  for (const name of OUTPUTS) rmSync(path.join(publicDir, name), { force: true });
  console.log("[static-routes] removed generated files");
  process.exit(0);
}

// `content/*.ts` import `./data/*.yaml` (webpack yaml-loader / Vite yamlPlugin at build time).
registerHooks({
  load(url, context, nextLoad) {
    if (/\.ya?ml$/.test(url)) {
      const parsed = parseYaml(readFileSync(new URL(url), "utf8"));
      return {
        format: "module",
        source: `export default ${JSON.stringify(parsed)};`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

process.chdir(root); // lib/posts.ts resolves content/posts from process.cwd()

async function writeResponse(name: string, load: () => Promise<{ GET: () => Promise<Response> }>) {
  const res = await load().then((m) => m.GET());
  if (!res.ok) throw new Error(`${name}: handler returned ${res.status}`);
  const body = await res.text();
  if (!body.trim()) throw new Error(`${name}: empty body`);
  writeFileSync(path.join(publicDir, name), body);
  console.log(`[static-routes] wrote public/${name} (${body.length} bytes)`);
}

if (!existsSync(publicDir)) throw new Error("public/ not found; run from the repo root");

await writeResponse("index.xml", () => import("../app/index.xml/route"));
await writeResponse("atom.xml", () => import("../app/atom.xml/route"));
await writeResponse("feed.json", () => import("../app/feed.json/route"));
await writeResponse("sitemap.xml", () => import("../app/sitemap.xml/route"));

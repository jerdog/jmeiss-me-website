#!/usr/bin/env node
/**
 * Post-deploy smoke test for jmeiss.me. No dependencies (Node 24 fetch).
 *
 *   npm run smoke -- https://jmeiss.me
 *   npm run smoke -- https://cloudflare-migration-2-jmeiss-me-website.jerdog.workers.dev
 *
 * Exits 1 if any check fails, so it can gate a cutover or run in CI.
 */
const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("usage: node scripts/smoke.mjs <https://base-url>");
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail });
const get = (path, init = {}) =>
  fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(30_000), ...init });

// 1. Pages and static files that must return 200 with the right content type.
const pages = [
  ["/", "text/html"], ["/about", "text/html"], ["/now", "text/html"], ["/speaking", "text/html"], ["/projects", "text/html"],
  ["/posts", "text/html"], ["/posts/devex-essential-devops-success", "text/html"],
  ["/tags/devrel", "text/html"], ["/robots.txt", "text/plain"], ["/keybase.txt", "text/plain"],
  ["/files/JeremyMeissResume-2026.pdf", "application/pdf"],
  ["/images/jeremy-meiss-brickwall.jpg", "image/jpeg"], ["/pagefind/pagefind.js", "javascript"],
];
for (const [path, type] of pages) {
  const res = await get(path).catch((e) => ({ status: 0, headers: new Headers(), err: e }));
  check(`GET ${path}`, res.status === 200 && (res.headers.get("content-type") ?? "").includes(type),
    `${res.status} ${res.headers.get("content-type") ?? ""}`);
}

// 2. Feeds, sitemap and search index have real content (not just a 200).
const rss = await (await get("/index.xml")).text();
check("RSS /index.xml has items", rss.startsWith("<?xml") && (rss.match(/<item>/g) ?? []).length >= 20);
const atom = await (await get("/atom.xml")).text();
check("Atom /atom.xml has entries", (atom.match(/<entry>/g) ?? []).length >= 20);
const json = await (await get("/feed.json")).json().catch(() => ({}));
check("JSON feed has items", (json.items?.length ?? 0) >= 20, `${json.items?.length ?? 0} items`);
const sitemap = await (await get("/sitemap.xml")).text();
check("sitemap has URLs", (sitemap.match(/<url>/g) ?? []).length >= 40);
const entry = await (await get("/pagefind/pagefind-entry.json")).json().catch(() => ({}));
check("Pagefind index has pages", (entry.languages?.en?.page_count ?? 0) >= 40,
  `${entry.languages?.en?.page_count ?? 0} pages`);

// 3. Styles actually shipped (a dropped @import once left only 12 KB).
const home = await (await get("/")).text();
const cssPath = home.match(/\/_next\/static\/css\/[A-Za-z0-9_-]+\.css/)?.[0];
const css = cssPath ? await (await get(cssPath)).text() : "";
check("stylesheet is complete", css.length > 80_000 && css.includes(".talk-row"), `${css.length} bytes`);

// 4. Redirects from old URLs: status + destination.
const redirects = [
  ["/post/devex-essential-devops-success", "/posts/devex-essential-devops-success"],
  ["/posts/developer-experience-essential-devops-success", "/posts/devex-essential-devops-success"],
  ["/categories/devrel", "/tags/devrel"], ["/tags/developer-experience", "/tags/devex"],
  ["/tags/career/index.xml", "/index.xml"], ["/notes", "/posts"],
];
for (const [from, to] of redirects) {
  const res = await get(from);
  const loc = res.headers.get("location") ?? "";
  check(`redirect ${from}`, [301, 308].includes(res.status) && loc.endsWith(to), `${res.status} -> ${loc}`);
}

// 5. Unknown URLs are a clean 404, never a 500.
for (const path of ["/nope", "/posts/does-not-exist", "/tags/does-not-exist"]) {
  const res = await get(path);
  check(`404 for ${path}`, res.status === 404, String(res.status));
}

// 6. Security headers on the home page.
const headers = (await get("/")).headers;
for (const h of ["strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy"]) {
  check(`header ${h}`, headers.has(h));
}

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
console.log(`\n${results.length - failed.length}/${results.length} passed against ${base}`);
process.exit(failed.length ? 1 : 0);

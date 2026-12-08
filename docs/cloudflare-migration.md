# Cloudflare migration (branch `cloudflare-migration`)

Moves hosting from Netlify to Cloudflare Workers using [vinext](https://github.com/cloudflare/vinext).
The Next.js/Netlify path still works side by side: `npm run build` is unchanged.

## Choices made
- Platform: Cloudflare Workers (`cloudflare.config.ts`, Worker name `jmeiss-me-website`)
- CDN cache: `static-assets` (prerender every route at build time, read-only)
- Data cache: none
- Images: Cloudflare Images (`IMAGES` binding)

## Commands
| Command | Purpose |
|---|---|
| `npm run dev:vinext` | vinext dev server (port 3001) |
| `npm run build:vinext` | Production build + prerender into `dist/` and `.cloudflare/` |
| `npm run start:vinext` | Local Workers preview (port 4173) |
| `npm run deploy:vinext` | Deploy (needs `npx cf auth login` or `CLOUDFLARE_API_TOKEN`) |

## Verified locally (Workers preview)
Feeds, sitemap, pages (`/`, `/about`, `/now`, `/speaking`, `/posts`, a post, a tag), 404, the three
redirects in `next.config.ts`, security headers, `/keybase.txt`, `/files/*`, `/images/*`,
and `/_next/image`. The Next build, typecheck, lint, a11y audit and link check still pass.

## Open blockers before cutover
1. ~~Feeds and sitemap 500 on Workers~~ **Fixed.** vinext does not prerender route handlers and
   Workers have no filesystem, so `scripts/generate-static-routes.ts` runs the real handlers in
   Node and writes `index.xml`, `atom.xml`, `feed.json` and `sitemap.xml` into `public/`
   (gitignored). `build:vinext` and `deploy:vinext` run it first; `npm run build` (Next) runs it
   with `--clean` via `prebuild`. `app/sitemap.ts` became `app/sitemap.xml/route.ts`, because
   vinext serves metadata routes itself and they take precedence over static files. Verified in
   the Workers preview (all four return 200; sitemap has 47 URLs).
2. **Pagefind search.** `npm run build` indexes `.next/server/app`. The vinext build needs its own
   indexing step over the prerendered HTML, writing `pagefind/` into the static assets. The
   `public/pagefind/` currently served in preview is a stale local artifact (gitignored).
3. **Hourly refresh.** With `static-assets`, Sessionize and Notist data only update on deploy.
   Add a scheduled rebuild (Cloudflare cron trigger + deploy hook, or a GitHub Actions schedule).
4. **Deploy pipeline (Workers Builds).** The Worker `jmeiss-me-website` is connected to the repo with
   preview builds on. Settings it needs (dashboard → Worker → Settings → Builds):
   - Production (`main`): build `npm run build:vinext`, deploy `npm run deploy:vinext` (already set).
     `deploy:vinext` rebuilds, so adding `-- --skip-build` to it avoids a double build.
   - **Non-production branches:** the deploy command is currently `npx wrangler preview`, which does not
     understand `cloudflare.config.ts`. Use `npm run deploy:vinext -- --no-promote`, which uploads a
     version without sending it to production traffic.
   - Build variables: `NODE_VERSION=24` (none are set today). The deps branch requires npm 12.2.3.
   - `main` still builds as Hugo (`npx hugo`) and fails until the cutover; that is expected.
5. **Custom domain + DNS.** Attach `jmeiss.me` to the Worker after the checks above pass.
6. **`legacy.jmeiss.me`.** Build the Hugo site from `main` (last Hugo commit `5a478c1`) and
   deploy it as a separate static project on that subdomain *before* the cutover.
7. **Cleanup after cutover.** Remove `netlify.toml`, `@netlify/plugin-nextjs`, and the webpack
   `yaml-loader` rule if Next is no longer used for builds.

## Notes
- `vite.config.ts` has a small `yamlPlugin()` replacing the webpack `yaml-loader` (vinext ignores
  webpack loaders).
- `vinext init` upgraded React 19.2.7 → ^19.3.1 and added `"type": "module"`.

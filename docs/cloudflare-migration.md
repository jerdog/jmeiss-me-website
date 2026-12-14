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
2. ~~Pagefind search~~ **Fixed.** `build:vinext` and `deploy:vinext` run `prepare:static` first: the Next build
   (which produces the Pagefind index from the same HTML/URLs) then `generate:static` (feeds + sitemap),
   so `public/pagefind/` is copied into the static assets. Verified from a clean tree and in the Workers
   preview (entry, index and fragment files all 200). Cost: a Next build runs inside each vinext build.
3. **Daily refresh (Sessionize/Notist).** `.github/workflows/scheduled-rebuild.yml` POSTs a Workers Builds deploy
   hook daily at 11:17 UTC. To activate: create a deploy hook for `main` (Worker → Settings → Build →
   Deploy Hooks) and save its URL as the `CLOUDFLARE_DEPLOY_HOOK` repository secret. GitHub only runs
   scheduled workflows from the default branch, so it starts working once this is on `main`.
4. **Deploy pipeline (Workers Builds).** Worker `jmeiss-me-website` is connected to the repo with
   preview builds on. Current settings (dashboard → Worker → Settings → Builds):
   - Production (`main`): build `npm run build:vinext`, deploy `npm run deploy:vinext -- --skip-build`,
     `NODE_VERSION=24`.
   - Non-production branches: deploy `npm run deploy:vinext -- --no-promote` (uploads a version without
     sending it to production traffic; do not use `npx wrangler preview`, which does not understand
     `cloudflare.config.ts`). Set `NODE_VERSION=24` here too; previews have their own variable list.
   - `main` still builds as Hugo (`npx hugo`) and fails until the cutover; that is expected.
   - The repo requires npm 12.2.3 (`packageManager`); watch the first successful build for npm/Node issues.
5. **Custom domain + DNS.** Attach `jmeiss.me` to the Worker after the checks above pass.
6. **`legacy.jmeiss.me`.** Build the Hugo site from `main` (last Hugo commit `5a478c1`) and
   deploy it as a separate static project on that subdomain *before* the cutover.
7. **Cleanup after cutover.** Remove `netlify.toml`, `@netlify/plugin-nextjs`, and the webpack
   `yaml-loader` rule if Next is no longer used for builds.

## Notes
- `vite.config.ts` has a small `yamlPlugin()` replacing the webpack `yaml-loader` (vinext ignores
  webpack loaders).
- `vinext init` added `"type": "module"`; React is 19.3.1 (from the dependency update, merged in).
- `allowScripts` approves `esbuild` and `fsevents`; `workerd` has an install script that is not yet
  approved (the build works without it; it only matters for the local `start:vinext` preview).

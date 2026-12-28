# Cloudflare migration (branch `cloudflare-migration`)

Moves hosting from Netlify to Cloudflare Workers using [vinext](https://github.com/cloudflare/vinext).
`npm run build` (Next.js) is unchanged and still runs inside the Cloudflare build to produce the Pagefind index.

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
   (gitignored). `build:vinext` runs it first, and `deploy:vinext` does too unless `--skip-build` is passed; `npm run build` (Next) runs it
   with `--clean` via `prebuild`. `app/sitemap.ts` became `app/sitemap.xml/route.ts`, because
   vinext serves metadata routes itself and they take precedence over static files. Verified in
   the Workers preview (all four return 200; sitemap has 47 URLs).
2. ~~Pagefind search~~ **Fixed.** `build:vinext` runs `prepare:static` first (and `deploy:vinext` does when not given `--skip-build`): the Next build
   (which produces the Pagefind index from the same HTML/URLs) then `generate:static` (feeds + sitemap),
   so `public/pagefind/` is copied into the static assets. Verified from a clean tree and in the Workers
   preview (entry, index and fragment files all 200). Cost: a Next build runs inside each vinext build.
3. **Daily refresh (Sessionize/Notist).** `.github/workflows/scheduled-rebuild.yml` POSTs a Workers Builds deploy
   hook daily at 11:17 UTC. To activate: create a deploy hook for `main` (Worker → Settings → Build →
   Deploy Hooks) and save its URL as the `CLOUDFLARE_DEPLOY_HOOK` repository secret. GitHub only runs
   scheduled workflows from the default branch, so it starts working once this is on `main`.
4. ~~Deploy pipeline (Workers Builds)~~ **Working on preview branches** (first successful build: branch
   `cloudflare-migration-2`, Preview URL `https://<branch>-jmeiss-me-website.jerdog.workers.dev`).
   Things learned the hard way:
   - Every branch gets its **own build trigger, created once when the branch is first built**, with the build
     token that the Preview settings had *at that moment*. It cannot be edited afterwards (no dashboard option).
     If a branch's trigger has a stale token, push the same commit to a **new branch name**.
   - Previews are separate entities (own tag), not uploads to the main Worker. `scripts/cf-deploy.mjs`
     (behind `npm run deploy:vinext`) runs `vinext-cloudflare previews deploy` when `WORKERS_CI_BRANCH` is set and
     not `main`, and the normal production deploy otherwise, so one dashboard command works for both.
   - Settings: production (`main`) build `npm run build:vinext`, deploy `npm run deploy:vinext -- --skip-build`;
     previews deploy `npm run deploy:vinext -- --skip-build` (without it the Next and vite builds run a second time); both with `NODE_VERSION=24` and the same build token
     (`new-jmeiss-me-token-2026-12-14`, needs Workers Scripts: Edit). Retrying a build re-runs its *old commit*.
   - **Not yet exercised:** the production path (only runs on `main`). The first `main` build after the cutover
     is its real test.
   - `main` still builds as Hugo today and fails until the cutover; that is expected.
5. **Custom domain + DNS.** Attach `jmeiss.me` to the Worker after the checks above pass.
6. **`legacy.jmeiss.me`.** Ready on branch `legacy-hugo` (Hugo 0.124.1 build verified: 86 pages, noindex headers,
   no build-time fetch from X). To go live: create a second Worker `jmeiss-me-legacy` in Workers Builds on that
   branch, using the settings in `LEGACY.md` on that branch, and attach the custom domain *before* the cutover.
7. ~~Cleanup after cutover.~~ Done: `netlify.toml` and `@netlify/plugin-nextjs` are removed. The `yaml-loader` rule stays
   because the Next build still runs inside the Cloudflare build.

## Note: "conflicting remote Worker changes" aborts CI deploys
If the Worker's dashboard config differs from `cloudflare.config.ts` (this happened with the placeholder Worker:
different `compatibility_date`, no assets binding), `cf deploy` aborts in CI with "Aborting the upload operation
because of conflicts". `vinext-cloudflare deploy` does not accept `--force`, so fix it once by hand:
`npm run build:vinext && npx cf deploy --prebuilt --force`. Afterwards CI deploys pass. Keep settings such as
observability in `cloudflare.config.ts`, not only in the dashboard, or this conflict returns.

## Notes
- `vite.config.ts` has a small `yamlPlugin()` replacing the webpack `yaml-loader` (vinext ignores
  webpack loaders).
- `vinext init` added `"type": "module"`; React is 19.3.1 (from the dependency update, merged in).
- `allowScripts` approves `esbuild` and `fsevents`; `workerd` has an install script that is not yet
  approved (the build works without it; it only matters for the local `start:vinext` preview).

## Dependency audit (as of this branch)
`npm audit` reports 16 findings. Lockfile-only updates within existing ranges (branch `audit-fixes`, not merged)
clear the critical and both high-severity ones, leaving 5 moderates that are all one chain
(`vinext -> @vercel/og -> satori -> fflate`, pinned by satori). That chain only matters for OG-image generation
and ZIP parsing, neither of which the site uses. npm's suggested "fix" (`vinext@0.2.1`) is a downgrade; do not take it.

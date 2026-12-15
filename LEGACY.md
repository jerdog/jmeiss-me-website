# Legacy Hugo site (legacy.jmeiss.me)

This branch (`legacy-hugo`) is the old Hugo site frozen at `main`'s last Hugo commit
(`5a478c1`), kept as a safety net after the Next.js cutover. Search engines are told
not to index it (`static/_headers` + `static/robots.txt`).

Changes from `5a478c1`: `layouts/shortcodes/tweet.html` (no build-time fetch from X; the
built-in shortcode now fails with "Forbidden"), `static/_headers`, `static/robots.txt` (copied into `public/` by the build command,
since `config/_default/module.toml` only mounts some `static/` folders), `wrangler.jsonc`, and this file.

## Cloudflare Workers Builds setup (separate Worker `jmeiss-me-legacy`)

- Repo/branch: this repo, production branch `legacy-hugo`
- Build command:
  `hugo mod npm pack && npm install --ignore-scripts && hugo --gc --minify -b https://legacy.jmeiss.me/ && cp static/keybase.txt static/_headers static/robots.txt public/`
- Deploy command: `npx wrangler deploy`
- Build variables: `HUGO_VERSION=extended_0.124.1`, `HUGO_ENV=production`
  (Hugo 0.124.1 is required; newer Hugo removed config keys this theme/config uses.)
- Custom domain: `legacy.jmeiss.me` on the Worker.

Local build: `hugo mod npm pack && npm install && hugo --gc --minify -b https://legacy.jmeiss.me/`
with Hugo extended 0.124.1 and Go installed.

## Status
Worker `jmeiss-me-legacy` is connected to this branch in Workers Builds (previews off, so other
branches never build it). Until the custom domain `legacy.jmeiss.me` is attached, the site is
reachable at the Worker's `workers.dev` URL shown in the build log.

# AGENTS.md

Guidance for AI coding agents working in this repo. The [README](README.md) is the full reference; this file covers what an agent needs to avoid mistakes.

## What this is

Personal site for Jeremy Meiss (jmeiss.me). Next.js 16 App Router, TypeScript, MDX, Tailwind v4, Pagefind. Deployed to Cloudflare Workers through vinext. Requires Node 24+. `main` may still build the old Hugo site until the Cloudflare cutover merges; see `docs/cloudflare-migration.md` and `docs/cutover-checklist.md`.

## Commands

| Task | Command |
|------|---------|
| Dev server | `npm run dev` (`:3000`) |
| Type check | `npm run typecheck` |
| Lint | `npm run lint` |
| Production build | `npm run build` (runs Pagefind; `prebuild` removes generated feeds/sitemap from `public/`) |
| Workers build/preview | `npm run build:vinext`, `npm run start:vinext` |
| Content audits | `npm run audit-frontmatter`, `npm run audit-a11y-content`, `npm run check-links` |
| New post | `npm run new-post "Title"` |

Before calling work done, run `typecheck`, `lint`, and `build`. `npm run build` modifies `next-env.d.ts`; revert it with `git checkout next-env.d.ts` unless that change is intended. A Husky pre-commit hook runs `audit-a11y-content` when content, app, components, lib or public files are staged.

## Conventions

- **Routes:** the post route stays `/posts/<slug>`. User-facing copy says "writing", not "posts". Do not rename the route.
- **Copy style:** no em dashes, and avoid AI-sounding phrasing in site copy.
- **Site data:** site title, bio, socials and similar live in `content/data/site.yaml`. Talks, projects, now, badges, drinking data and the web mentions blocklist (`mentions.yaml`) are also YAML under `content/data/`. Edit the YAML, not the components.
- **Posts:** MDX in `content/posts/` with frontmatter parsed by `lib/posts.ts` (zod schema). Frontmatter fields are documented in the README table.
- **Post images:** default display width is 640px (`components/post/image-defaults.ts`). Posts are compiled with `next-mdx-remote`, which strips JS expression props, so size images with strings (`<Figure width="600" />`), never `width={600}`. Every `PostImage`/`Figure` opens in the `ZoomImage` overlay on click. Images carry no border, so crop screenshots to their content.
- **Feeds and sitemap:** `/index.xml`, `/atom.xml`, `/feed.json` and `/sitemap.xml` are route handlers pre-rendered by `scripts/generate-static-routes.ts`, because Workers have no filesystem. Changes to them must work through that script.
- **Secrets:** never commit `.env` files or tokens. The contact form uses Turnstile and Cloudflare email; keep keys in Worker secrets.

## Cross-posted articles (canonical URLs)

For a post first published elsewhere, set `canonical: https://original.example/post` in frontmatter. The value must be an absolute `http(s)` URL (validated in `lib/posts.ts`). Effects:

- `<link rel="canonical">`, `og:url` and JSON-LD point at the original.
- The post header shows "Originally published on <host>".
- The post is left out of `sitemap.xml`.
- Feeds still link to this site's copy, and the feed GUID is always `/posts/<slug>`, so adding `canonical` later does not change it.

Relevant code: `app/posts/[slug]/page.tsx`, `app/sitemap.xml/route.ts`, `components/post/PostHeader.tsx`.

## Git workflow

- Branch from `main`; open PRs against `main`.
- Do not push, merge or open PRs without the user asking.
- Update the README (and this file, if conventions change) in the same PR as behaviour changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

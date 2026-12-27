# jmeiss.me

Personal website of Jeremy Meiss: DevRel & DevEx leader, international speaker, coffee evangelist.

Built on **Next.js 16 (App Router)** with **TypeScript**, **MDX**, **Tailwind v4**, **Pagefind**, and deployed to **Cloudflare Workers** through [vinext](https://github.com/cloudflare/vinext) (the Next.js API on Vite). Migrated from Hugo in April 2026, and is now moving from Netlify to Cloudflare (cutover pending: `main` still builds the old Hugo site until this branch merges). The old Hugo build is kept on the `legacy-hugo` branch for `legacy.jmeiss.me`. See [`docs/cloudflare-migration.md`](docs/cloudflare-migration.md) for cutover status. Posts live as `.mdx` files in `content/posts/` and are rendered through a custom MDX pipeline so authors can drop in components like `<YouTube>`, `<Figure>`, `<Callout>`, and `<PullQuote>` alongside Markdown prose.

## Quick start

```bash
git clone git@github.com:jerdog/jmeiss-me-website.git
cd jmeiss-me-website
npm install
npm run dev          # Next.js dev server, http://localhost:3000
```

Requires Node 24+. Two toolchains share one codebase:

| Goal | Command | Notes |
|------|---------|-------|
| Day-to-day authoring | `npm run dev` | Next.js dev server on `:3000`. Fastest feedback. |
| Check Workers behavior | `npm run dev:vinext` | vinext/Vite dev server on `:3001`. |
| Production preview | `npm run build:vinext && npm run start:vinext` | Local Workers preview on `:4173`. |

Drafts (`draft: true`) are visible in `npm run dev` so you can preview them locally, marked with a "draft" label and a dashed border; the production build excludes them from the static export and from `/sitemap.xml`, `/index.xml`, and the search index.

## Project structure

```text
.
├── app/                       # Next.js App Router routes (each folder = URL segment)
│   ├── about/                 # /about
│   ├── now/                   # /now
│   ├── posts/                 # /posts and /posts/[slug]
│   ├── speaking/              # /speaking
│   ├── projects/              # /projects
│   ├── tags/[tag]/            # /tags/<kebab-tag>
│   ├── index.xml/route.ts     # /index.xml — RSS 2.0 (preserves Hugo path)
│   ├── atom.xml/route.ts      # /atom.xml — Atom feed
│   ├── feed.json/route.ts     # /feed.json — JSON Feed v1.1
│   ├── sitemap.xml/route.ts   # /sitemap.xml (route handler so Cloudflare can pre-render it)
│   ├── robots.ts              # /robots.txt
│   ├── manifest.ts            # /manifest.webmanifest
│   ├── not-found.tsx          # 404 page
│   ├── layout.tsx             # root <html>/<body>, fonts, site metadata
│   ├── page.tsx               # /
│   ├── globals.css            # CSS entry: Tailwind, tokens, base, imports layer files
│   ├── tokens.css             # Design tokens (@theme) and custom @utility helpers
│   ├── shared.css             # Shared classes used by app pages and components
│   └── app.css                # Page-only layout and route styles
│
├── components/                # React components (organized by surface)
│   ├── components.css         # Component-only styles
│   ├── about/                 # PortraitCard, Bookshelf, DrinkingPanel, BadgeWall,
│   │                          #  AboutCredentials, SocialGrid
│   ├── content/               # InlineMarkdown — safe inline MD in YAML prose fields
│   ├── home/                  # HeroCard, NowPanel, FeedStrip, RecentEssays, ServicesStrip
│   ├── icons/                 # Inline SVG icon component (Font Awesome subset)
│   ├── layout/                # Nav, Footer, Container, ScrollToTop, SearchDialog, SearchModal
│   ├── post/                  # MDXContent, PostHeader, ContentsRail, RelatedPosts,
│   │                          #  YouTube, XEmbed, Figure, Button, Callout, PullQuote, PostImage,
│   │                          #  ZoomImage (click-to-enlarge overlay), image-defaults
│   ├── posts/                 # PostCard, PostsIndexClient (filterable list)
│   ├── seo/                   # JsonLd
│   ├── speaking/              # TalkRow, TopicChips, EmptyTalksState, PastTalksBlock
│   ├── projects/              # ProjectCard
│   └── surfaces/              # BPaper, Card, Tape, Tag — design-system primitives
│
├── content/                   # All site copy, data, and posts (the editable surface)
│   ├── content.css            # MDX prose typography and shortcode styles
│   ├── posts/                 # *.mdx — individual essays
│   ├── data/                  # YAML — editable source of truth for site config
│   │   ├── site.yaml          # Site title, bio, socials, employment, copyright
│   │   ├── now.yaml           # /now items (+ Reading/Drinking snapshots for /about & home)
│   │   ├── talks.yaml         # /speaking: sessionize, upcomingTalks, talks, pastTalks, topics
│   │   ├── drinking.yaml      # Structured coffee/spirit log on /about (optional detail)
│   │   ├── badges.yaml        # Credly credentials on /about (sync via npm run sync-badges)
│   │   ├── services.yaml      # Home "what i actually do" cards
│   │   ├── projects.yaml      # /projects: grouped project cards
│   ├── site.ts                # Thin loader: parses + validates site.yaml via Zod
│   ├── now.ts                 # Thin loader: parses + validates now.yaml
│   ├── talks.ts               # Thin loader: parses + validates talks.yaml
│   ├── projects.ts            # Thin loader: parses + validates projects.yaml
│   ├── drinking.ts            # Thin loader: parses + validates drinking.yaml
│   ├── badges.ts              # Thin loader: parses + validates badges.yaml
│   └── services.ts            # Thin loader: parses + validates services.yaml
│
├── lib/                       # Shared helpers
│   ├── posts.ts               # Frontmatter parser (TOML+YAML), Zod schema, getAllPosts/etc.
│   ├── content.ts             # loadYaml(filename, schema) — used by content/*.ts loaders
│   ├── mdx.ts                 # MDX compile + ToC extraction
│   ├── format.ts              # Date formatters (UTC-stable to avoid hydration drift)
│   ├── off-site-href-core.ts  # Pure `target`/`rel` helpers (pass page origin)
│   ├── off-site-href.ts       # Wraps core with `siteOrigin` from site.yaml (server / MDX)
│   ├── notist.ts              # Notist profile + event JSON for /speaking past talks
│   ├── sessionize.ts          # Sessionize speaker JSON → upcoming events
│   ├── upcoming-talks.ts      # Merges Sessionize events + talks.yaml upcomingTalks
│   └── cn.ts                  # className util
│
├── public/                    # Static assets served at the root
│   ├── images/posts/          # Post hero/inline images
│   ├── images/                # Site-level images (avatars, portraits, logos)
│   ├── files/                 # Resume PDFs and downloadables
│   └── pagefind/              # Generated by `npm run build` — do NOT edit by hand
│
├── scripts/                   # CLI helpers + Cloudflare deploy/prerender (see "Scripts")
├── docs/                      # Plan, Cloudflare migration log, prototype JSX
├── mdx-components.tsx         # Maps MDX tags -> React components for posts
├── next.config.ts             # MDX wiring, image formats (avif/webp), redirects
├── cloudflare.config.ts       # Worker definition (name, assets, Images binding)
├── vite.config.ts             # vinext/Vite build for Workers (+ YAML plugin)
├── netlify.toml               # Legacy Netlify config — removed after the cutover
├── .github/workflows/         # accessibility, check-links, scheduled-rebuild
├── postcss.config.mjs         # Tailwind v4 PostCSS plugin
└── tsconfig.json
```

## Writing a new post

The post pipeline is intentionally low-friction — write Markdown with optional MDX components, set five frontmatter fields, commit.

### 1. Scaffold

```bash
npm run new-post "Why DevRel needs a new name"
```

This creates `content/posts/why-devrel-needs-a-new-name.mdx` with today's date, `draft: true`, and a placeholder body. Drafts are visible in `npm run dev` but excluded from production builds, sitemap, RSS, and search index.

### 2. Frontmatter

```yaml
---
title: "Why DevRel needs a new name"
date: 2026-04-30
tags: [devrel, opinion]
excerpt: "A 240-character TL;DR shown on the index, in cards, and in OG/RSS metadata."
draft: true
---
```

| Field       | Required | Type           | Notes |
|-------------|----------|----------------|-------|
| `title`     | yes      | string         | Display title and `<title>`. |
| `date`      | yes      | ISO date       | Publish date. Used for sort order, RSS, sitemap, and the post header. |
| `tags`      | no       | string[]       | Lowercased on read. URL slugs are kebab-cased automatically (`Open Source` → `/tags/open-source`). |
| `excerpt`   | no       | string         | If omitted, the first prose paragraph is auto-extracted (HTML/MDX stripped). |
| `draft`     | no       | boolean        | `true` hides the post from production. Default `false`. |
| `cover`     | no       | path or URL    | Hero image used for OG card and BlogPosting JSON-LD. |
| `slug`      | no       | string         | Override the URL slug (filename slug used otherwise). |
| `canonical` | no       | URL            | Absolute `http(s)` URL of the original. Sets `<link rel="canonical">`, `og:url` and JSON-LD, shows an "Originally published on" note, and drops the post from the sitemap. Feeds still link to this site's copy. |
| `updated`   | no       | ISO date       | Bumps `dateModified` in JSON-LD and sitemap `lastmod`. |
| `toc`       | no       | boolean        | Reserved for opt-out; ToC currently always renders when headings exist. |

Legacy aliases (still parsed, kept for migrated posts): `summary` → `excerpt`, `description` → `excerpt`, `keywords` → `tags`, `hero` → `cover`, `publishDate` → `date`. Both YAML (`---`) and TOML (`+++`) frontmatter delimiters work.

### 3. Body — Markdown + MDX components

Anything Markdown supports works (headings, lists, links, blockquotes, code fences with Shiki highlighting, GFM tables and task lists). Tables are wrapped for horizontal scroll and styled in `content/content.css`. On top of that, the following components are auto-imported:

```mdx
<Callout title="A note before we begin">
  Posts can include rich callouts with full MDX inside.
</Callout>

<Figure
  src="/images/posts/community-collab.png"
  alt="Two people pushing a shared elephant"
  caption="Community is a shared lift, not a solo carry."
  attr="Photo by Sam Carter on Unsplash"
  attrLink="https://unsplash.com/@samcarter"
/>

<YouTube id="dQw4w9WgXcQ" title="A talk you should watch" />

<XEmbed user="IAmJerdog" id="1234567890" />

<PullQuote attribution="Patrick Lencioni">
  Genius is in the simplification.
</PullQuote>

<Button href="#summary">Jump to summary</Button>

<Tape rotation={-2} color="warm">Sticker</Tape>
```

| Component   | Purpose                                                    | Notes |
|-------------|------------------------------------------------------------|-------|
| `Callout`   | Boxed note (informational/aside).                          | Accepts `title`. |
| `Figure`    | Image + caption + attribution.                             | Local images go through `next/image` (avif/webp); animated GIFs auto-pass `unoptimized`. Optional `width="600"` (string). |
| `YouTube`   | Embeds `youtube.com/embed/<id>`.                           | Pass `id`, optional `title`. |
| `XEmbed`    | Embeds an X / Twitter post.                                | Pass `user` (handle, no `@`) and `id` (status ID); optional `theme`. |
| `PullQuote` | Big stylized quote.                                        | Optional `attribution`. |
| `Button`    | Pill button styled to match the site.                      | Pass `href`; works for in-page anchors. |
| `Tape`      | Inline "tape sticker" decoration.                          | `rotation`, `color`, `textColor`. |
| `PostImage` | Used by Markdown image syntax `![alt](src)` automatically. | You usually don't render this directly. |

Plain markdown images (`![alt](/images/posts/foo.png)`) are routed to `<PostImage>`, which uses `next/image` at a default width of 640px (set `width` on `<Figure>` or a raw `<img>` to change it). Write it as a string, `width="600"`: posts are compiled with `next-mdx-remote`, which strips JavaScript expression props such as `width={600}`, so the default would apply silently. Every post image (`<Figure>` and Markdown images) opens full size in an overlay when clicked; `ZoomImage` uses a native `<dialog>`, so Escape, the backdrop, the image or the Close button dismiss it and focus returns to the image. Images have no border, so crop screenshots to their content to keep them centered. Animated GIFs (`*.gif`) are detected and rendered with `unoptimized` so they actually animate; `next/image` would otherwise log a warning and produce a still frame.

### Linking to other posts

Use a plain Markdown link with the site-root path `/posts/<slug>`. The slug is the filename without `.mdx` (or the frontmatter `slug:` if you set one):

```mdx
I touched on this in my post on the [evolution of IDEs](/posts/ide-devex-journey-text-editor-to-cloud).
```

Don't use a full `https://jmeiss.me/...` URL or a relative file path. Root-relative links are treated as on-site and open in the same tab; absolute links to other sites open in a new tab. `npm run check-links` flags slugs that don't exist.

### 4. Images and downloadables

Drop image files into `public/images/posts/` and reference them with site-root paths:

```mdx
![Caption](/images/posts/cool-thing.png)
```

Downloadable files (PDFs, etc.) go in `public/files/`.

External images work too; remote URLs render as plain `<img loading="lazy" decoding="async">` because they aren't pre-configured for `next/image`'s domain allowlist. **Always use `https://`** — the build does not enforce this, but mixed-content errors will appear in production.

### 5. Verify and ship

```bash
npm run audit-frontmatter   # Validate every post's frontmatter against the Zod schema
npm run check-links         # Internal links and image paths in posts
npm run typecheck           # tsc --noEmit
npm run build               # Full production build + Pagefind index
```

Then either:

- **Push the branch.** Cloudflare Workers Builds deploys a preview at `https://<branch>-jmeiss-me-website.jerdog.workers.dev`. Open the PR, review, merge to `main`. Production deploys from `main` once the cutover merges (until then `main` still builds Hugo).
- **Merge to main directly** for small typo fixes / quick edits if you want to skip the preview.

To publish a draft, flip `draft: false` (or remove the field) in the post's frontmatter and push.

## Editing site data

Aside from `content/posts/`, all editable copy lives in plain **YAML** files under `content/data/`. Each has a matching `content/<name>.ts` that parses it at build time, validates with Zod, and exports a typed payload — you never have to touch TypeScript to update copy.

| File                            | Used by                                               |
|---------------------------------|-------------------------------------------------------|
| `content/data/site.yaml`        | Site title, description, bio, socials, employment, affiliations, copyright. Canonical source for OG, JSON-LD, footer, About. |
| `content/data/now.yaml`         | `/now`, home Now panel, **the shelf** on `/about` (via the `Reading` item), **what i'm drinking** snapshot on `/about`, and the home feed strip coffee card (via the `Drinking` item). |
| `content/data/talks.yaml`       | `/speaking`: `upcomingTalks`, optional `talks`, optional Notist `pastTalks`, `topics` chips — see below. Also feeds the home feed strip talk card (soonest upcoming talk, or latest Notist past talk as fallback). |
| `content/data/drinking.yaml`    | Optional structured coffee/spirit entries below the `/now` drinking snapshot on `/about`. |
| `content/data/badges.yaml`      | Credly badge wall on `/about`. Regenerate with `npm run sync-badges`. |
| `content/data/services.yaml`    | "What i actually do" cards on the home page.          |
| `content/data/projects.yaml`    | `/projects`: project cards grouped into sections. See below. |
| `content/data/mentions.yaml`    | Web mentions: webmention.io domain and the moderation blocklist — see below. |

**How editing works**

1. Open the YAML file, edit the text.
2. Save. (`npm run dev` picks it up instantly.)
3. Commit + push. Cloudflare Workers Builds rebuilds.

**Inline Markdown in YAML**

Several prose fields render through `InlineMarkdown`, so you can use **bold**, *italic*, [links](url), and `` `code` `` inside YAML strings — for example `now.yaml` item text, `services.yaml` card bodies, and `site.yaml` `person.blurb` / `person.longBio`. Metadata fields like `description` stay plain text.

**Validation**

Every field is checked at build time against a Zod schema that lives alongside the loader (for example, `content/site.ts` declares `SiteConfigSchema`). If you typo a field, drop a required one, or pass `"not-a-url"` where a URL is expected, the build fails with a line like:

```text
Error: Content YAML failed validation (site.yaml):
  person.email: Invalid email
```

**Empty lists are fine**

Setting `upcomingTalks: []`, `talks: []`, or `drinks: []` is intentional — the corresponding UI renders a tidy empty-state block rather than crashing or showing a blank section. On `/about`, **the shelf** and **what i'm drinking** fall back to empty-state copy only when the matching `/now` item (`Reading` / `Drinking`) is also missing.

**When to edit the TS file instead of the YAML**

Only when you want to change the schema itself (add a new field, tighten a constraint). The TS file is where the `z.object({...})` schema lives; the YAML file is where data flows.

### `content/data/site.yaml` — optional person fields

`person.handle`, `person.company`, and `person.companyUrl` may be empty or omitted (or use `-` / `—` as a placeholder for company). The home hero, post bylines, and about page omit gaps instead of printing stray punctuation. JSON-LD includes `worksFor` and `alternateName` only when the corresponding fields have real values. `companyUrl` must still be either empty or a valid absolute URL.

`employment` and `affiliations` are separate lists on `/about`: employers vs community roles (Credly-verified programs live in `badges.yaml`, not here).

### `content/data/now.yaml` — `/now` and cross-page snapshots

Each item has a `label` and `text`. Labels are matched case-insensitively for routing:

| Label (example) | Also powers |
|-----------------|-------------|
| `Reading`       | `/about` → **the shelf** |
| `Drinking`      | `/about` → **what i'm drinking** (snapshot), home feed strip **COFFEE** card |

Set `updated` to a human string (e.g. `"June 2026"`). If left empty, the `/now` page uses the YAML file's last-modified month/year.

### `content/data/drinking.yaml` — structured drinking log

Optional detail below the `/now` drinking snapshot on `/about`. Each entry is `kind: coffee` or `kind: spirit`:

```yaml
drinks:
  - kind: coffee
    roaster: "Thou Mayest Coffee"
    origin: "Ethiopia, Guji"
    method: "Espresso"
    note: "Blueberry, milk chocolate, very clean"
    href: "https://thoumayest.com"
  - kind: spirit
    producer: "Redbreast"
    name: "12 Year"
    style: "Irish whiskey"
    serving: "Neat"
    note: "Sherry, dried fruit, long finish"
```

### `content/data/badges.yaml` — Credly credentials

Badge wall on `/about`. To refresh from Credly:

```bash
npm run sync-badges
```

This rewrites `content/data/badges.yaml` from the public Credly profile JSON. Commit the result after reviewing.

A monthly GitHub Actions workflow (`.github/workflows/sync-badges.yml`) runs the same command and opens a PR when anything changed. It needs *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests* enabled, and like other scheduled workflows it only runs once it is on `main`.

### `content/data/mentions.yaml` — web mentions

Each post shows replies, likes, reposts and links from around the web under the article. They are received by [webmention.io](https://webmention.io) (the site advertises `<link rel="webmention">` in every page head), and [Bridgy](https://brid.gy) turns Mastodon and Bluesky replies, likes and reposts into webmentions. The article stays static; a client component loads mentions from `/api/mentions?slug=<slug>`, which queries webmention.io live behind a 5 minute edge cache.

Moderation is after the fact: add a URL or host to `blockedSources` (the reply or page itself) or `blockedAuthors` (a profile or instance) and redeploy. A bare host (`spam.example`) blocks that host and its subdomains; an entry with a path (`hachyderm.io/@someone`) blocks that path and anything under it. Scheme, port, `www.` and case are ignored. Mentions from this site's own pages are always hidden.

One-time setup, outside the repo: sign in at webmention.io with `https://jmeiss.me`, then connect Mastodon and Bluesky at brid.gy and use its listen feature only, with publishing left off.

### `content/data/talks.yaml` — `/speaking`

Four blocks drive the page:

| Key | Purpose |
|-----|---------|
| `sessionize` | Optional. **`feedUrl`** — Sessionize public speaker JSON. Upcoming **events** (name, dates, location, website) are pulled from it automatically and stay visible through each event's end date. The feed doesn't link sessions to events, so these rows show the event name with no talk title. A failed fetch yields no rows (the build still succeeds). |
| `upcomingTalks` | Hand-written rows merged with Sessionize events — use for events that aren't on Sessionize, or to give an event a talk title (a YAML entry with the same event name, or same website + date, **replaces** the Sessionize row). Rows under **Upcoming events.** Each entry needs **`eventDate`** (`YYYY-MM-DD`, UTC calendar day). Rows render only while `eventDate` is **today or later** (UTC); older entries disappear on the next build (the site is prerendered, and a daily scheduled rebuild refreshes Sessionize/Notist data). Optional **`date`** overrides the month/year chip (`TalkRow` expects two words like `May 2026`). Sorted soonest-first. |
| `talks` | Optional **More dates.** manual catalog (any mix of past or future). Each row needs a display **`date`**, **`title`**, **`event`**, and **`type`**. Optional **`upcoming: true`** applies the highlighted “upcoming” card style; it is not inferred from the `date` string — set it when you want that treatment. |
| `pastTalks` | Optional. **`feedUrl`** — Notist public profile JSON (`https://noti.st/<username>.json`). **`portfolioUrl`** (default `https://speaking.jmeiss.me`), **`limit`** (default `10`, max `50`). Renders **Past talks.** with titles, conferences (from Notist event JSON), and links. |
| `topics` | Subject chips at the bottom of `/speaking`. |

Allowed `type` for both talk lists: `Keynote`, `Talk`, `Panel`, `Workshop`, `Podcast`, `Webinar`. Optional URL fields: `href`, `recording`, `slides`.

#### Example: `upcomingTalks` and `talks`

```yaml
pastTalks:
  feedUrl: "https://noti.st/jeremymeiss.json"
  portfolioUrl: "https://speaking.jmeiss.me"
  limit: 10

upcomingTalks:
  # eventDate is required — used to hide the row after the conference day (UTC).
  - eventDate: "2026-09-18"
    # Optional: overrides the small calendar chip; otherwise derived from eventDate (e.g. "Sep 2026").
    date: "Sep 2026"
    title: "Developer Experience Is a Strategy, Not a Slogan"
    event: "Abstracta Testing Summit"
    location: "Montevideo, Uruguay"
    type: Talk
    href: "https://abstracta.us/testing-summit-uy/"
  - eventDate: "2026-11-05"
    title: "Keynote: Communities and Coffee Shops"
    event: "DevOpsDays Somewhere"
    type: Keynote

# Supplemental rows that are always listed when non-empty (no automatic date hiding).
talks:
  - date: "Mar 2026"
    title: "OSS Contributor Guidelines… for Robots?"
    event: "SCaLE 23x"
    location: "Pasadena, CA"
    type: Talk
    upcoming: false
    href: "https://www.socallinuxexpo.org/scale/23x"
  - date: "May 2026"
    title: "Internal enablement session (not public)"
    event: "ACME Corp"
    type: Workshop
    upcoming: true

topics:
  - "Developer Experience as a strategy"
```

Use `upcomingTalks` for anything that should **drop off the site** after the event date; use `talks` for a **fixed** list (archived highlights, private gigs you still want listed, etc.). **Past talks** from Notist fill in separately when `pastTalks` is set. Code: `content/talks.ts` (YAML + `visibleUpcomingTalkRows`), `lib/upcoming-talks.ts` (merge), `lib/sessionize.ts` (Sessionize feed), `lib/notist.ts` (profile + event JSON for past talks).

### `content/data/projects.yaml`: `/projects`

Each entry in `groups` becomes a section on `/projects`, in file order. The footer's **side projects** column lists the group titles in the same order, with a "view all" link to `/projects`. `id` is a lowercase slug used as the section anchor (`/projects#bluesky`), and must be unique.

```yaml
groups:
  - id: bluesky
    title: "bluesky bots + tools"
    projects:
      - name: "Grunge Bot"
        blurb: "Answers mentions with grunge lyrics that fit."   # inline Markdown
        href: "https://bsky.app/profile/grungebot.bsky.social"  # optional: live site or profile
        repo: "https://github.com/blueDog-Consulting/bluesky-grunge-bot"  # optional
        tags: ["TypeScript", "Bluesky"]                          # optional
```

Every project needs `href`, `repo`, or both. With both, the name links to `href` and a "source" link points at `repo`; with only `repo`, the name links to the repo. Link to public repos only, since a private one is a 404 for visitors. Code: `content/projects.ts` (schema), `components/projects/ProjectCard.tsx`, `app/projects/page.tsx`.

## Scripts

| Script                          | What it does |
|---------------------------------|--------------|
| `npm run dev`                   | Next.js dev server on `:3000`. Drafts visible. Hot reload on MDX. |
| `npm run build`                 | Next.js production build + Pagefind index. Outputs to `.next/`; this is also the first stage of the Workers build. |
| `npm run build:next`            | Build only, skip Pagefind. Useful when iterating on JSX. |
| `npm run start`                 | Serve a built site locally. |
| `npm run lint`                  | ESLint. |
| `npm run typecheck`             | `tsc --noEmit` — full repo type-check. |
| `npm run new-post "Title"`      | Scaffold a new draft MDX post. |
| `npm run audit-frontmatter`     | Validate every post's frontmatter and print a summary table. |
| `npm run audit-a11y-content`    | Scan content/components for common a11y issues. |
| `npm run check-links`           | Verify internal links and image paths in posts. |
| `npm run sync-badges`           | Pull Credly badges into `content/data/badges.yaml`. |
| `npm run generate:static`       | Pre-renders feeds + sitemap into `public/` (gitignored), because Workers have no filesystem to serve route handlers. `npm run build` removes them again via `prebuild`. |
| `npm run prepare:static`        | `build` + `generate:static` — Pagefind index, feeds and sitemap, ready to copy into the Worker's static assets. |
| `npm run dev:vinext`            | vinext dev server on `:3001`. |
| `npm run build:vinext`          | `prepare:static` then `vite build` — output in `dist/` and `.cloudflare/`. |
| `npm run start:vinext`          | Local Workers preview on `:4173`. |
| `npm run smoke -- <url>`        | Post-deploy smoke test (no dependencies): checks pages, static files, feeds, redirects, 404s and headers against a base URL, and exits 1 on any failure. Example: `npm run smoke -- https://jmeiss.me`. |
| `npm run deploy:vinext`         | `scripts/cf-deploy.mjs` (runs `prepare:static` first unless `--skip-build` is passed): a branch preview on non-`main` Workers Builds branches, otherwise a production deploy. Needs `npx cf auth login` or `CLOUDFLARE_API_TOKEN` locally. |
| `npm run port-shortcodes`       | Migration helper — rewrites Hugo shortcodes to MDX components. Idempotent. |

## URLs, redirects, and feeds

- Posts: `/posts/<slug>` (filename slug, or `slug:` frontmatter override).
- Tags: `/tags/<kebab-cased-tag>` (auto-generated from each post's `tags`). The `/posts` filter chips sort by post count (most used first), then alphabetically.
- Static: `/`, `/about`, `/now`, `/speaking`, `/posts`.
- Feeds: `/index.xml` (RSS, same path as Hugo), `/atom.xml`, `/feed.json`. All include the latest 22 posts and use this site's post URL (`/posts/<slug>`) as the GUID, even for cross-posts.
- Search: Pagefind index at `/pagefind/`, surfaced via the in-nav search modal (`Cmd/Ctrl+K` or `/`).
- Sitemap: `/sitemap.xml` — home, all posts, all tag archives, and the four static pages. `lastModified` uses `frontmatter.updated` if present, otherwise `frontmatter.date`.
- Robots: `/robots.txt` — allow everything, points to the sitemap.

Redirects are defined in `next.config.ts` and are honored by both the Next.js build and the Workers build:

| From                  | To                  | Why |
|-----------------------|---------------------|-----|
| `/post/:slug`         | `/posts/:slug`      | Some inbound links use the singular path. |
| `/categories/:tag`    | `/tags/:tag`        | Hugo legacy URL pattern. |
| `/categories`         | `/tags`             | Same. |

## Deploy (Cloudflare Workers)

The site runs as a single Worker, `jmeiss-me-website`, defined in `cloudflare.config.ts`. Every route is **prerendered at build time** and served from static assets; there is no request-time rendering and no data cache. Images go through the Cloudflare Images binding (`IMAGES`).

**Workers Builds settings** (Worker → Settings → Build), with `NODE_VERSION=24`:

| Setting | Production (`main`) | Previews (other branches) |
|---------|---------------------|---------------------------|
| Build command | `npm run build:vinext` | `npm run build:vinext` |
| Deploy command | `npm run deploy:vinext -- --skip-build` | `npm run deploy:vinext -- --skip-build` |

`scripts/cf-deploy.mjs` picks `vinext-cloudflare previews deploy` for non-`main` branches (`WORKERS_CI_BRANCH`) and the normal deploy otherwise. Each branch gets its own build trigger when first built, with the token that existed at that moment; if a branch's trigger has a stale token, push the same commit to a new branch name. Details and gotchas: [`docs/cloudflare-migration.md`](docs/cloudflare-migration.md).

**Daily refresh.** Because pages are prerendered, Sessionize and Notist data only update on rebuild. `.github/workflows/scheduled-rebuild.yml` POSTs a Workers Builds deploy hook every day at 11:17 UTC. Setup: create a deploy hook for `main` and save its URL as the `CLOUDFLARE_DEPLOY_HOOK` repository secret. GitHub only runs schedules on the default branch.

**Headers.** Security headers (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-Frame-Options`) are applied by the Worker; verify them in the preview after changing anything. CSP is intentionally not set: post bodies embed YouTube, X, and Imgur, and the maintenance cost outweighs the benefit for a personal blog.

**Cutover.** The step-by-step plan for switching `jmeiss.me` from Hugo on Netlify to this site is in [`docs/cutover-checklist.md`](docs/cutover-checklist.md). Run `npm run smoke -- <url>` against a preview (or the new production URL) before and after each DNS change.

**Legacy and cleanup.** `legacy.jmeiss.me` serves the old Hugo build from the `legacy-hugo` branch as a `noindex` safety net (see `LEGACY.md` there). After the cutover, remove `netlify.toml`, `@netlify/plugin-nextjs` and the webpack `yaml-loader` rule.

## Performance

- **Static generation:** every route is prerendered at build time and served from Cloudflare's edge as static assets. No server-side rendering at request time.
- **Bundle:** run `npm run build` and read the route table for current first-load JS sizes.
- **Images:** AVIF/WebP via `next/image` (Cloudflare Images on Workers) with explicit `width`/`height` to keep CLS at 0; animated GIFs pass through unoptimized.
- **Search:** Pagefind is split out — the search modal loads the index only when the user opens search (Cmd/Ctrl+K, `/`, or click).
- **Fonts:** `next/font/google` with `display: swap` for Young Serif, IBM Plex Sans, Kalam, IBM Plex Mono — all self-hosted at build time, no runtime Google fetch.

## SEO

Every page sets:

- `<title>` (templated `%s | Jeremy Meiss`) and `<meta name="description">`.
- Canonical `<link rel="canonical">` (Next infers from `metadataBase` + `alternates.canonical`). Cross-posts set `canonical` in frontmatter to point at the original; `og:url` follows it and the post is omitted from the sitemap.
- Open Graph + Twitter `summary_large_image` cards. Posts use the `cover` image; the home page falls back to the site default.
- JSON-LD: `BlogPosting` on each post, `WebSite` + `Person` on the home, `ProfilePage` on `/about`.
- RSS / Atom / JSON Feed all point GUIDs at this site's post URL. Adding `canonical` to an already-published post leaves the GUID unchanged.

Optional: set `person.twitter` in `site.yaml` (e.g. `@IAmJerdog`) for `twitter:creator` on site-wide cards.

To check the structured data, run a build and `cat .next/server/app/posts/<slug>.html | grep ld+json`, or paste a deploy-preview URL into Google's Rich Results Test.

## Accessibility

- Skip-to-content link in the root layout.
- Sticky `<header>` with proper `aria-label` and `aria-current` on the active link.
- Mobile hamburger uses `aria-expanded` + `aria-controls` and traps Esc.
- Search modal is `role="dialog" aria-modal="true"` with focus management on open and Esc to close.
- All interactive elements are keyboard-reachable; the `prefers-reduced-motion` media query disables card rotation/transforms.
- Images carry meaningful `alt` (or `alt=""` for decorative ones — header avatars, sticker tape, etc.).

## License & contributing

This is a personal site. The content is © Jeremy Meiss. The code is intentionally not open-licensed; if you want to fork the design or template, reach out first.

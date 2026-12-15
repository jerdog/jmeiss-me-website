# Cutover checklist: jmeiss.me from Hugo on Netlify to Next.js on Cloudflare

Written 2026-12-14. Companion to `docs/cloudflare-migration.md` (how the build works) and `LEGACY.md` on the
`legacy-hugo` branch (the safety net).

## Where things stand today

| Piece | State |
|---|---|
| `jmeiss.me` | Cloudflare DNS (proxied) in front of **Netlify**, serving the old Hugo site from `main` (`5a478c1`) |
| New site | Builds and deploys as **Previews** on Cloudflare (branch `cloudflare-migration-2`); `npm run smoke` passes 31/31 there |
| Worker `jmeiss-me-website` | Production trigger = `main`; no custom domain; its `workers.dev` address serves a "Hello world" placeholder |
| `legacy.jmeiss.me` | **Live** on Worker `jmeiss-me-legacy` (branch `legacy-hugo`, Hugo 0.124.1, `noindex`) |
| PR #8 | Open, `cloudflare-migration-2` -> `main`: the cutover PR, with the redesign and all the Cloudflare work. Checks pass. |
| PR #7 | Superseded and closed: `claudeDesignRedo` is fully contained in `cloudflare-migration-2`, so #8 includes everything in it |
| Email | Cloudflare Email Routing (MX/SPF on the apex); unaffected by the switch |
| `www.jmeiss.me` | No DNS record today |

## Not yet proven

- **The production deploy path.** Only preview builds have run. A `main` build runs
  `npm run build:vinext` then `npm run deploy:vinext -- --skip-build`, which takes the non-preview branch of
  `scripts/cf-deploy.mjs`. Step 1.4 below is its first real test, deliberately *before* any DNS change.

---

## Phase 0: before anything changes

- [ ] **Repo secret:** `CLOUDFLARE_DEPLOY_HOOK` set (Settings -> Secrets and variables -> Actions). The hook
      `deploy-main` already exists on the Worker. Needed for the daily refresh to work once on `main`.
- [ ] **Export current DNS** (Cloudflare -> `jmeiss.me` -> DNS -> Records -> Export). This is your rollback
      record for the apex records that currently point at Netlify.
- [ ] **Decide how to handle Netlify** (recommended: **A**):
  - **A. Pause publishing first.** Netlify -> site `jmeiss-me-toha` -> Deploys -> *Stop auto publishing*. `jmeiss.me`
    keeps serving the old Hugo build until the DNS switch, so merging is invisible and rollback is trivial.
  - **B. Leave Netlify on.** Merging then updates `jmeiss.me` through Netlify straight away; the Cloudflare
    switch later is almost invisible, but there is no clean "old site" to roll back to.
- [ ] `git pull` in your main checkout (the remote has moved since your last pull).
- [ ] Last content pass: `content/data/now.yaml` `updated`, upcoming talks (`talks.yaml` or Sessionize),
      anything you want to change in `site.yaml`. The chili post is still `draft: true`.
- [ ] Decide `www.jmeiss.me`: leave unset, or add a Custom Domain plus a redirect to the apex (step 2.4).
- [ ] Decide the merge style for PR #8 (merge commit keeps history; squash loses the migration trail).

## Phase 1: merge (no visible change if you chose A)

1. [x] ~~Put the Cloudflare work on the PR branch.~~ Not needed: PR #8 is opened directly from
       `cloudflare-migration-2` into `main`, and PR #7 (`claudeDesignRedo`) was closed as superseded.
2. [x] PR #8 has an up-to-date description. Re-check that its checks are green before merging:
       `content-a11y`, `check-links`, and the Workers Builds preview (`gh pr checks 8`).
3. [ ] **Merge PR #8 into `main`.**
4. [ ] **Watch the Workers Builds production build** for `main`. Expected log lines: `Executing user deploy command:
       npm run deploy:vinext -- --skip-build`, `[cf-deploy] production deploy`, then a successful upload.
5. [ ] **Verify production before DNS:** `npm run smoke -- https://jmeiss-me-website.jerdog.workers.dev`
       must pass 31/31. Open the site by hand too (home, a post, `/about`, `/speaking`, search, 404).
       *If this fails: nothing is customer-facing yet. Fix forward.*

## Phase 2: cutover (about 10 minutes)

1. [ ] **Remove the apex's existing DNS record(s)** (the proxied A/AAAA/CNAME pointing at Netlify). A Workers
       Custom Domain needs the hostname free. The site is down for the seconds between this and step 2.
2. [ ] **Attach `jmeiss.me` as a Custom Domain** on Worker `jmeiss-me-website` (Settings -> Domains & Routes ->
       Add -> Custom domain). Claude can do this through the API on request (same call used for `legacy.jmeiss.me`).
3. [ ] **Verify:** `npm run smoke -- https://jmeiss.me` 31/31; check the TLS certificate; load the site in a
       private window; send a test email to your `@jmeiss.me` address (MX records are untouched).
4. [ ] *(Optional)* `www`: attach `www.jmeiss.me` as a Custom Domain and add a Redirect Rule `www` -> apex.
5. [ ] **Purge the cache:** Cloudflare -> Caching -> Purge Everything, so old Netlify-proxied pages are not served.

### Rollback (in minutes)

1. Remove the `jmeiss.me` Custom Domain from the Worker.
2. Recreate the apex records from the DNS export (step 0) pointing at Netlify.
3. Netlify (option A) still holds the last Hugo build; re-enable publishing if you changed anything.
`legacy.jmeiss.me` stays up either way.

## Phase 3: first 48 hours

- [ ] Watch for 404s and errors. Worker observability is **off** today; enable it (see "Gaps" below) before the
      cutover if you want visibility.
- [ ] Google Search Console: add the property, submit `https://jmeiss.me/sitemap.xml`, check Coverage.
- [ ] Feed: open `https://jmeiss.me/index.xml` in a reader; GUIDs are unchanged (canonical post URLs).
- [ ] Mastodon `rel="me"` verification still shows on your profile; Bluesky/LinkedIn links work.
- [ ] Run the daily-refresh workflow once (Actions -> Scheduled rebuild -> Run workflow) and confirm a build starts.
- [ ] Lighthouse/PageSpeed on home and one post.
- [ ] GitHub Dependabot alerts: the default branch's old Hugo dependencies disappear after the merge.

## Phase 4: cleanup (after about a week of stable running)

- [x] Repo: deleted `netlify.toml` and the `@netlify/plugin-nextjs` devDependency (kept the `yaml-loader` rule: the Next build still runs inside the Cloudflare build).
- [ ] Netlify itself: delete or unlink the site `jmeiss-me-toha` in the Netlify dashboard (not a repo change).
- [x] README: deployed on Cloudflare Workers (vinext); Netlify references removed.
- [x] Deleted `docs/data.js` and `docs/direction-b-v2.jsx`. **Kept** `docs/implementation-plan.md`: it now records the decisions on the open questions (Mastodon + Webmentions comments, newsletter deferred) and the migration status.
- [ ] Delete branches: `cloudflare-migration-2`, `audit-fixes` (local), `sesh/*` leftovers. Keep `legacy-hugo`.
- [ ] After ~30 days, decide whether to retire `legacy.jmeiss.me` (Worker `jmeiss-me-legacy`, branch `legacy-hugo`).
- [ ] Secrets housekeeping: delete the old build token ("jmeiss-me-website build token"), revoke the GitHub
      fine-grained token used for pushing, and trim `new-jmeiss-me-token-2026-12-14` to what builds need
      (Workers Scripts: Edit, Account Settings: Read, Workers Builds Configuration: Edit); it currently also
      grants Email Routing, SSL and other edits.

---

## Gaps and open decisions

1. **Production deploy untested** (Phase 1, step 4 covers it).
2. **Worker observability is off.** Adding `observability: { enabled: true }` to the Worker config in
   `cloudflare.config.ts` gives request logs and error visibility. Worth doing before cutover.
3. **No automated post-deploy check.** `npm run smoke -- <url>` exists now; consider running it from CI after deploys.
4. **Old Hugo URLs.** Crawled all 85 URLs from the legacy site against the preview: 78 resolve; 7 do not.
   - Retired tags with no equivalent: `cell-phone-plans`, `sales`, `sprint`, `sysadmin`, `tips` (clean 404).
   - Hugo internals: `/index.json`, `/files/file-list.json` (not needed).
   Renamed tags and old feed URLs already redirect (`next.config.ts`).
5. **Content to settle:** `now.yaml` `updated` is a fixed string and goes stale; `drinking.yaml` is empty;
   the `talks.yaml` "more dates" list is empty; no upcoming events in Sessionize at the moment (empty state shows);
   `super-bowl-winning-chili2023` is a draft; RSS/email/DevOpsPartyGames socials are commented out in `site.yaml`.
6. **HSTS:** the site sends `includeSubDomains; preload`. Every subdomain you run (`talks`, `photos`,
   `daily-briefing`, `legacy`) is HTTPS on Cloudflare, so this is fine, but any future HTTP-only subdomain would break.
7. **Security debt, accepted:** 5 moderate npm findings in the `vinext -> satori -> fflate` chain (unused code path).
   Do not take npm's suggested "fix" (it downgrades vinext).
8. **Build cost:** each Cloudflare build runs a Next.js build inside the vinext build (for the Pagefind index);
   ~1.5 minutes. Fine for now.

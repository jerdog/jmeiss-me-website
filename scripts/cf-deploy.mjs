#!/usr/bin/env node
/**
 * Picks the right Cloudflare deploy for the context, so Workers Builds can keep one
 * command (`npm run deploy:vinext`) for production and previews:
 *
 *   - Non-production branch on Workers Builds (WORKERS_CI_BRANCH set, not `main`):
 *       vinext-cloudflare previews deploy     -> creates/updates the branch's Worker Preview
 *   - `main` on Workers Builds, or any local run:
 *       vinext-cloudflare deploy [args]       -> production deploy (args such as --skip-build pass through)
 *
 * Why: previews are separate entities with their own tag, so `cf workers versions create`
 * (what `vinext-cloudflare deploy` runs) fails the CI name/tag check on preview branches.
 * Build handling: `prepare:static` (Next build, Pagefind, feeds, sitemap) only runs here when
 * `--skip-build` is absent. Workers Builds already ran `build:vinext` in its build step, so
 * passing `--skip-build` to the deploy command avoids a second Next and vite build. The flag is
 * forwarded to previews as well; other args (such as --no-promote) are not valid for previews.
 * Set CF_DEPLOY_DRY_RUN=1 to print the chosen command without running it.
 */
import { spawnSync } from "node:child_process";

const branch = process.env.WORKERS_CI_BRANCH?.trim();
const productionBranch = process.env.CF_PRODUCTION_BRANCH?.trim() || "main";
const isPreview = Boolean(branch) && branch !== productionBranch;

const passthrough = process.argv.slice(2);
const skipBuild = passthrough.includes("--skip-build");

const args = isPreview
  ? ["previews", "deploy", ...(skipBuild ? ["--skip-build"] : [])]
  : ["deploy", ...passthrough];
const label = isPreview ? `preview for branch "${branch}"` : "production deploy";
console.log(`[cf-deploy] ${label}: vinext-cloudflare ${args.join(" ")}`);

if (process.env.CF_DEPLOY_DRY_RUN === "1") process.exit(0);

if (!skipBuild) {
  const prepared = spawnSync("npm", ["run", "prepare:static"], { stdio: "inherit", env: process.env });
  if (prepared.status !== 0) process.exit(prepared.status ?? 1);
}

const result = spawnSync("npx", ["--no-install", "vinext-cloudflare", ...args], {
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 1);

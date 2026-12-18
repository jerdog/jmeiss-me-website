import { siteConfig } from "@/content/site";
import { mentionsConfig } from "@/content/mentions";
import {
  SLUG_PATTERN,
  buildUpstreamUrl,
  parseMentions,
  targetUrls,
} from "@/lib/mentions";

export const dynamic = "force-dynamic";

/** Fresh enough to feel live, cheap enough to not hammer webmention.io. */
const CACHE_SECONDS = 300;

function json(body: unknown, status: number, cache: string): Response {
  return Response.json(body, { status, headers: { "Cache-Control": cache } });
}

/** The Workers edge cache. Absent under `next dev`, so every use is guarded. */
function edgeCache(): Cache | undefined {
  const store = (globalThis as { caches?: { default?: Cache } }).caches;
  return store?.default;
}

/**
 * GET /api/mentions?slug=<post-slug>
 *
 * Fetches mentions for one post from webmention.io, applies the blocklist from
 * `content/data/mentions.yaml`, and returns replies, likes, reposts and plain
 * mentions. Only this site's own post URLs can be queried, so the route can't
 * be used as an open proxy.
 */
export async function GET(request: Request): Promise<Response> {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!SLUG_PATTERN.test(slug)) return json({ error: "invalid" }, 400, "no-store");

  // The cache key is a normalized URL so query-string noise can't bypass it.
  const cacheKey = new Request(
    new URL(`/api/mentions?slug=${encodeURIComponent(slug)}`, request.url).toString(),
  );
  const cache = edgeCache();
  const hit = await cache?.match(cacheKey);
  if (hit) return hit;

  const upstream = buildUpstreamUrl(targetUrls(slug, siteConfig.url));
  let jf2: unknown;
  try {
    const res = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    jf2 = await res.json();
  } catch (err) {
    console.error("[mentions] upstream failed", err instanceof Error ? err.message : "");
    return json({ error: "upstream" }, 502, "no-store");
  }

  const payload = parseMentions(jf2, mentionsConfig, siteConfig.url);
  const response = json(
    payload,
    200,
    `public, max-age=60, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=600`,
  );
  await cache?.put(cacheKey, response.clone());
  return response;
}

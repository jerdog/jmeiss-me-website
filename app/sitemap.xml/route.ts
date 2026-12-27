import type { MetadataRoute } from "next";
import { getAllPosts, getAllTags, tagToSlug } from "@/lib/posts";
import { siteConfig } from "@/content/site";

export const dynamic = "force-static";

/**
 * A route handler (not the `sitemap.ts` metadata convention) so the Cloudflare build can
 * pre-render it to a static file; see scripts/generate-static-routes.ts.
 */
async function buildEntries(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const posts = await getAllPosts({ includeDrafts: false });
  const tags = await getAllTags({ includeDrafts: false });
  const newest = posts[0]?.date ? new Date(posts[0].date) : new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: newest, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/posts`, lastModified: newest, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/speaking`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/projects`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.6 },
    { url: `${base}/now`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
  ];

  // Cross-posts defer to an external canonical; keep them out of the sitemap.
  const postEntries: MetadataRoute.Sitemap = posts
    .filter((post) => !post.canonical)
    .map((post) => ({
    url: `${base}/posts/${post.urlSlug}`,
    lastModified: post.updated ? new Date(post.updated) : new Date(post.date),
    changeFrequency: "yearly",
    priority: 0.8,
  }));

  const tagEntries: MetadataRoute.Sitemap = tags.map((tag) => ({
    url: `${base}/tags/${tagToSlug(tag)}`,
    lastModified: newest,
    changeFrequency: "monthly",
    priority: 0.4,
  }));

  return [...staticPages, ...postEntries, ...tagEntries];
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function GET(): Promise<Response> {
  const entries = await buildEntries();
  const urls = entries
    .map((e) =>
      [
        "<url>",
        `<loc>${escapeXml(e.url)}</loc>`,
        e.lastModified ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>` : "",
        e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : "",
        e.priority !== undefined ? `<priority>${e.priority}</priority>` : "",
        "</url>",
      ].join(""),
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BPaper } from "@/components/surfaces/BPaper";
import { Container } from "@/components/layout/Container";
import { PostHeader } from "@/components/post/PostHeader";
import { ContentsRail } from "@/components/post/ContentsRail";
import { RelatedPosts } from "@/components/post/RelatedPosts";
import { MDXContent } from "@/components/post/MDXContent";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPosts, getPostBySlug, getRelatedPosts } from "@/lib/posts";
import { orNotFound } from "@/lib/or-not-found";
import { extractToc } from "@/lib/mdx";
import { siteConfig } from "@/content/site";
import { isOffSiteHref, offSiteAnchorProps } from "@/lib/off-site-href";
import { NewTabHint } from "@/components/a11y/NewTabHint";

/** Show the canonical URL without protocol / trailing slash, e.g. "www.wwt.com/blog/…". */
function canonicalLabel(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getAllPosts({ includeDrafts: false });
  return posts.map((p) => ({ slug: p.urlSlug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await orNotFound(() => getPostBySlug(slug));
  if (!post) return {};

  const url = `${siteConfig.url}/posts/${post.urlSlug}`;
  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: post.canonical ?? url,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      url,
      publishedTime: post.date,
      modifiedTime: post.updated,
      authors: [siteConfig.person.name],
      tags: post.tags,
      images: post.cover ? [{ url: post.cover }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: post.cover ? [post.cover] : undefined,
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await orNotFound(() => getPostBySlug(slug));
  if (!post) notFound();

  const related = await getRelatedPosts(post.urlSlug, 3);
  const toc = extractToc(post.content);

  const canonical = post.canonical ?? `${siteConfig.url}/posts/${post.urlSlug}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    url: canonical,
    mainEntityOfPage: canonical,
    inLanguage: "en-US",
    keywords: post.tags,
    author: {
      "@type": "Person",
      name: siteConfig.person.name,
      url: siteConfig.url,
    },
    publisher: {
      "@type": "Person",
      name: siteConfig.person.name,
      url: siteConfig.url,
    },
    image: post.cover ? [`${siteConfig.url}${post.cover}`] : undefined,
  };

  return (
    <BPaper>
      <JsonLd data={articleJsonLd} />
      <Container className="page-pad-post-top">
        <Link href="/posts" className="back-link">
          ← back to the writing
        </Link>
      </Container>

      <Container>
        <PostHeader post={post} number={post.essayNumber} />
      </Container>

      <Container className="page-pad-post-body">
        <div className="page-grid-post">
          <article data-post-article className="prose-mdx post-article">
            {post.canonical ? (
              <aside className="post-canonical-note">
                This was originally posted at{" "}
                <a href={post.canonical} {...offSiteAnchorProps(post.canonical)}>
                  {canonicalLabel(post.canonical)}
                </a>
                {isOffSiteHref(post.canonical) ? <NewTabHint /> : null}
              </aside>
            ) : null}
            <MDXContent source={post.content} />
            <div className="post-signoff">— jeremy, somewhere in kansas city</div>
          </article>

          <ContentsRail entries={toc} />
        </div>
      </Container>

      <Container>
        <RelatedPosts posts={related} />
      </Container>

      <div className="page-spacer" />
    </BPaper>
  );
}

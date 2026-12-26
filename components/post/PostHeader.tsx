import Image from "next/image";
import { Card } from "@/components/surfaces/Card";
import { Tape } from "@/components/surfaces/Tape";
import type { PostSummary } from "@/lib/posts";
import { siteConfig } from "@/content/site";
import { formatLongDate } from "@/lib/format";
import { roleCompanyLine } from "@/lib/person-line";
import { cn } from "@/lib/cn";

interface PostHeaderProps {
  post: PostSummary;
  number?: number;
}

export function PostHeader({ post, number }: PostHeaderProps) {
  const { person } = siteConfig;
  const date = formatLongDate(post.date);
  const byline = roleCompanyLine(person.role, person.company);

  const origin = post.canonical ? new URL(post.canonical).hostname.replace(/^www\./, "") : null;

  return (
    <Card variant="card" shadow="ink" className={cn("post-header", post.draft && "post-header--draft")}>
      {post.draft ? (
        <Tape rotation={-3} color="highlight" className="post-header__tape">
          draft · not published
        </Tape>
      ) : number !== undefined ? (
        <Tape rotation={-3} color="warm" textColor="paper" className="post-header__tape">
          post #{number}
        </Tape>
      ) : null}

      <p className="post-header__meta">
        {post.tags.map((t) => `#${t}`).join("  ")}
        {post.tags.length > 0 ? " · " : ""}
        {date} · {post.readMinutes} min
      </p>

      <h1 className="post-header__title">{post.title}</h1>

      <p className="post-header__excerpt">{post.excerpt}</p>

      {origin ? (
        <p className="post-header__origin">
          Originally published on <a href={post.canonical} rel="canonical">{origin}</a>.
        </p>
      ) : null}

      <div className="post-header__byline">
        <div className="post-header__avatar-wrap">
          <Image
            src={person.avatar}
            alt=""
            width={48}
            height={48}
            className="post-header__avatar"
          />
        </div>
        <div className="post-header__author">
          <p className="post-header__name">{person.name}</p>
          {byline ? <p className="post-header__role">{byline}</p> : null}
        </div>
        <span className="post-header__hint reduced-motion-flat">
          read on ↓
        </span>
      </div>
    </Card>
  );
}

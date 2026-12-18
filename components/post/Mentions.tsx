"use client";

import { useEffect, useState } from "react";
import { formatShortDate } from "@/lib/format";
import type { Mention, MentionsPayload } from "@/lib/mentions";

interface MentionsProps {
  slug: string;
}

const MAX_FACES = 14;

function Avatar({ mention }: { mention: Mention }) {
  const { photo } = mention.author;
  if (!photo) {
    return (
      <span className="mentions__avatar mentions__avatar--blank" aria-hidden="true">
        {mention.author.name.slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="mentions__avatar"
    />
  );
}

function FaceRow({ label, items }: { label: string; items: Mention[] }) {
  if (items.length === 0) return null;
  const shown = items.slice(0, MAX_FACES);
  const extra = items.length - shown.length;
  return (
    <div className="mentions__faces">
      <h3 className="mentions__faces-label">
        {items.length} {label}
      </h3>
      <ul className="mentions__faces-list">
        {shown.map((m) => (
          <li key={m.id}>
            <a
              href={m.author.url ?? m.url}
              className="mentions__face-link"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${m.author.name} (opens in a new tab)`}
              title={m.author.name}
            >
              <Avatar mention={m} />
            </a>
          </li>
        ))}
        {extra > 0 && <li className="mentions__more">+{extra}</li>}
      </ul>
    </div>
  );
}

function Reply({ mention }: { mention: Mention }) {
  const date = formatShortDate(mention.published);
  return (
    <li className="mentions__reply">
      <Avatar mention={mention} />
      <div className="mentions__reply-body">
        <p className="mentions__reply-meta">
          {mention.author.url ? (
            <a
              href={mention.author.url}
              className="mentions__author"
              target="_blank"
              rel="noopener noreferrer"
            >
              {mention.author.name}
            </a>
          ) : (
            <span className="mentions__author">{mention.author.name}</span>
          )}
          {date && <span className="mentions__date">{date}</span>}
        </p>
        {mention.text && <p className="mentions__text">{mention.text}</p>}
        <a
          href={mention.url}
          className="mentions__source"
          target="_blank"
          rel="noopener noreferrer"
        >
          view the original<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </li>
  );
}

/**
 * Replies, likes and reposts for a post, fetched live from `/api/mentions`
 * (which sits behind a short edge cache) so the article itself stays static.
 * Renders nothing until there is something to show, and nothing at all if the
 * request fails.
 */
export function Mentions({ slug }: MentionsProps) {
  const [data, setData] = useState<MentionsPayload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/mentions?slug=${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<MentionsPayload>) : null))
      .then((payload) => setData(payload))
      .catch(() => {
        /* Aborted or offline: the section simply stays hidden. */
      });
    return () => controller.abort();
  }, [slug]);

  if (!data) return null;
  const { replies, likes, reposts, mentions } = data;
  if (replies.length + likes.length + reposts.length + mentions.length === 0) return null;

  return (
    <section className="mentions" aria-labelledby="mentions-title" data-pagefind-ignore>
      <h2 id="mentions-title" className="mentions__title">
        from around the web
      </h2>

      <FaceRow label={likes.length === 1 ? "like" : "likes"} items={likes} />
      <FaceRow label={reposts.length === 1 ? "repost" : "reposts"} items={reposts} />

      {replies.length > 0 && (
        <>
          <h3 className="mentions__subtitle">
            {replies.length} {replies.length === 1 ? "reply" : "replies"}
          </h3>
          <ul className="mentions__replies">
            {replies.map((m) => (
              <Reply key={m.id} mention={m} />
            ))}
          </ul>
        </>
      )}

      {mentions.length > 0 && (
        <>
          <h3 className="mentions__subtitle">also mentioned on</h3>
          <ul className="mentions__replies">
            {mentions.map((m) => (
              <Reply key={m.id} mention={m} />
            ))}
          </ul>
        </>
      )}

      <p className="mentions__hint">
        Link to this post from Mastodon, Bluesky or your own site and it shows up here.
      </p>
    </section>
  );
}

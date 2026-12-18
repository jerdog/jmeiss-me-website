/**
 * Web mentions: fetch from webmention.io, normalize, and apply the blocklist.
 *
 * Pure functions only (no Worker or Next imports) so the route handler and the
 * client component share the types and the logic stays easy to reason about.
 */

export type MentionKind = "reply" | "like" | "repost" | "mention";

export interface MentionAuthor {
  name: string;
  url?: string;
  photo?: string;
}

export interface Mention {
  id: string;
  kind: MentionKind;
  author: MentionAuthor;
  /** Where the mention lives (the reply, the post that links here). */
  url: string;
  published?: string;
  /** Plain text only. Never HTML. */
  text?: string;
}

export interface MentionsPayload {
  replies: Mention[];
  likes: Mention[];
  reposts: Mention[];
  mentions: Mention[];
}

export interface Blocklist {
  blockedSources: string[];
  blockedAuthors: string[];
}

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,127}$/;
const MAX_TEXT = 600;
const MAX_NAME = 100;

const PROPERTY_TO_KIND: Record<string, MentionKind> = {
  "in-reply-to": "reply",
  "like-of": "like",
  "repost-of": "repost",
  "mention-of": "mention",
};

export function emptyPayload(): MentionsPayload {
  return { replies: [], likes: [], reposts: [], mentions: [] };
}

/** Both the bare and trailing-slash forms, because senders link either way. */
export function targetUrls(slug: string, siteUrl: string): string[] {
  const base = `${siteUrl.replace(/\/+$/, "")}/posts/${slug}`;
  return [base, `${base}/`];
}

export function buildUpstreamUrl(targets: string[]): string {
  const params = new URLSearchParams();
  for (const t of targets) params.append("target[]", t);
  params.set("per-page", "200");
  params.set("sort-by", "published");
  params.set("sort-dir", "asc");
  return `https://webmention.io/api/mentions.jf2?${params.toString()}`;
}

function safeHttpUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Lowercase, no scheme, no leading `www.`, no trailing slash. */
function normalizeForMatch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

/** True when `entry` is `url` or a prefix of it that ends at a path boundary. */
function matchesEntry(url: string, entry: string): boolean {
  const u = normalizeForMatch(url);
  const e = normalizeForMatch(entry);
  if (!e) return false;
  if (u === e) return true;
  if (!u.startsWith(e)) return false;
  const next = u[e.length];
  return next === "/" || next === "?" || next === "#";
}

export function isBlocked(mention: Mention, blocklist: Blocklist): boolean {
  if (blocklist.blockedSources.some((e) => matchesEntry(mention.url, e))) return true;
  const authorUrl = mention.author.url;
  if (authorUrl && blocklist.blockedAuthors.some((e) => matchesEntry(authorUrl, e))) return true;
  return false;
}

function clip(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const s = value.replace(/\s+/g, " ").trim();
  if (!s) return undefined;
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

interface RawEntry {
  "wm-id"?: unknown;
  "wm-property"?: unknown;
  url?: unknown;
  published?: unknown;
  "wm-received"?: unknown;
  author?: { name?: unknown; url?: unknown; photo?: unknown } | null;
  content?: { text?: unknown } | null;
}

function toMention(raw: RawEntry): Mention | null {
  const kind = typeof raw["wm-property"] === "string" ? PROPERTY_TO_KIND[raw["wm-property"]] : undefined;
  if (!kind) return null;

  const url = safeHttpUrl(raw.url);
  if (!url) return null;

  const authorUrl = safeHttpUrl(raw.author?.url);
  const name = clip(raw.author?.name, MAX_NAME) ?? hostOf(authorUrl ?? url) ?? "Someone";
  const published = [raw.published, raw["wm-received"]].find(
    (v): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v)),
  );

  return {
    id: String(raw["wm-id"] ?? url),
    kind,
    author: { name: name || "Someone", url: authorUrl, photo: safeHttpUrl(raw.author?.photo) },
    url,
    published,
    text: kind === "reply" || kind === "mention" ? clip(raw.content?.text, MAX_TEXT) : undefined,
  };
}

/**
 * Turn a webmention.io jf2 response into display groups, dropping blocked
 * mentions, mentions from this site itself, and duplicates.
 */
export function parseMentions(
  jf2: unknown,
  blocklist: Blocklist,
  siteUrl: string,
): MentionsPayload {
  const out = emptyPayload();
  const children = (jf2 as { children?: unknown } | null)?.children;
  if (!Array.isArray(children)) return out;

  const ownHost = hostOf(siteUrl);
  const seen = new Set<string>();

  for (const raw of children) {
    if (!raw || typeof raw !== "object") continue;
    const mention = toMention(raw as RawEntry);
    if (!mention) continue;
    if (ownHost && hostOf(mention.url) === ownHost) continue;
    if (isBlocked(mention, blocklist)) continue;

    const key = `${mention.kind}:${mention.url}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (mention.kind === "reply") out.replies.push(mention);
    else if (mention.kind === "like") out.likes.push(mention);
    else if (mention.kind === "repost") out.reposts.push(mention);
    else out.mentions.push(mention);
  }
  return out;
}

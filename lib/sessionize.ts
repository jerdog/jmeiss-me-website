import { z } from "zod";
import type { Talk } from "@/content/talks";
import { formatMonthYearUtcFromYmd } from "@/lib/format";

/** One event from Sessionize's public speaker JSON (`/api/speaker/json/<id>`). */
export interface SessionizeEvent {
  name: string;
  /** YYYY-MM-DD (UTC calendar day). */
  startDate: string;
  /** YYYY-MM-DD (UTC calendar day); the event stays "upcoming" through this day. */
  endDate: string;
  location?: string;
  website?: string;
}

const EventSchema = z
  .object({
    name: z.string().min(1),
    eventStartDate: z.string().min(10),
    eventEndDate: z.string().min(10),
    location: z.string().nullable().optional(),
    website: z.string().nullable().optional(),
  })
  .passthrough();

const YMD = /^\d{4}-\d{2}-\d{2}$/;

function httpUrl(value: string | null | undefined): string | undefined {
  const t = value?.trim();
  if (!t) return undefined;
  try {
    const u = new URL(t);
    return u.protocol === "http:" || u.protocol === "https:" ? t : undefined;
  } catch {
    return undefined;
  }
}

/** Best-effort decode of the feed's `events[]`; malformed rows are skipped. */
export function parseSessionizeEvents(raw: unknown): SessionizeEvent[] {
  const root = z.object({ events: z.array(z.unknown()) }).safeParse(raw);
  if (!root.success) return [];
  const out: SessionizeEvent[] = [];
  for (const item of root.data.events) {
    const parsed = EventSchema.safeParse(item);
    if (!parsed.success) continue;
    const startDate = parsed.data.eventStartDate.slice(0, 10);
    const endDate = parsed.data.eventEndDate.slice(0, 10);
    if (!YMD.test(startDate) || !YMD.test(endDate)) continue;
    out.push({
      name: parsed.data.name.trim(),
      startDate,
      endDate,
      location: parsed.data.location?.trim() || undefined,
      website: httpUrl(parsed.data.website),
    });
  }
  return out;
}

/** Fetch events. Returns [] on network / parse errors so builds don't fail. */
export async function fetchSessionizeEvents(feedUrl: string): Promise<SessionizeEvent[]> {
  try {
    const res = await fetch(feedUrl, {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];
    return parseSessionizeEvents(await res.json());
  } catch {
    return [];
  }
}

/**
 * Sessionize doesn't tie sessions to events in its public feed, so rows carry the
 * event name as the title. Add a `talks.yaml` `upcomingTalks` entry to give an
 * event a talk title; the YAML row replaces the Sessionize one.
 */
export function sessionizeEventToTalk(e: SessionizeEvent): Talk {
  return {
    date: formatMonthYearUtcFromYmd(e.startDate),
    title: e.name,
    event: "Speaking",
    location: e.location,
    type: "Talk",
    href: e.website,
    upcoming: true,
  };
}

import {
  sessionizeFeedUrl,
  upcomingTalks,
  utcTodayYmd,
  visibleUpcomingTalkRows,
  type Talk,
  type UpcomingTalk,
} from "@/content/talks";
import {
  fetchSessionizeEvents,
  sessionizeEventToTalk,
  type SessionizeEvent,
} from "@/lib/sessionize";

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const host = (url?: string) => {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};

/** True when a hand-written YAML entry already covers this Sessionize event. */
function isCoveredByYaml(e: SessionizeEvent, yaml: UpcomingTalk[]): boolean {
  const name = normalize(e.name);
  return yaml.some((y) => {
    const sameName = normalize(y.event) === name;
    const withinDates = y.eventDate >= e.startDate && y.eventDate <= e.endDate;
    const sameHost = !!e.website && host(y.href) === host(e.website);
    return sameName || (withinDates && sameHost);
  });
}

/**
 * Upcoming rows for /speaking and the home card: Sessionize events (through their
 * end date) plus `upcomingTalks` from talks.yaml. YAML wins on overlap. Soonest first.
 */
export async function getUpcomingTalkRows(now: Date = new Date()): Promise<Talk[]> {
  const today = utcTodayYmd(now);
  const yamlRows = upcomingTalks
    .filter((t) => t.eventDate >= today)
    .map((t) => ({ sortKey: t.eventDate, talk: visibleUpcomingTalkRows([t], now)[0] }));

  const events = sessionizeFeedUrl ? await fetchSessionizeEvents(sessionizeFeedUrl) : [];
  const sessionizeRows = events
    .filter((e) => e.endDate >= today && !isCoveredByYaml(e, upcomingTalks))
    .map((e) => ({ sortKey: e.startDate, talk: sessionizeEventToTalk(e) }));

  return [...yamlRows, ...sessionizeRows]
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map((row) => row.talk);
}

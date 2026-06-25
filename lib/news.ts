import type { NewsItem } from "./types";

const DEFAULT_FEEDS = [
  "https://www.capitalfm.co.ke/entertainment/feed/",
  "https://www.standardmedia.co.ke/rss/entertainment.php",
  "https://www.pulselive.co.ke/rss",
];

const EVENT_KEYWORDS = [
  "concert", "festival", "gig", "live", "show", "tour", "lineup", "line-up",
  "tickets", "performance", "nightlife", "party", "comedy", "dj", "album",
  "carnival", "stage", "headline", "music", "fest",
];

function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&hellip;/g, "…")
    .trim();
}

function tag(block: string, name: string): string | undefined {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decodeEntities(m[1]) : undefined;
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "news";
  }
}

async function fetchFeed(feedUrl: string): Promise<NewsItem[]> {
  try {
    const res = await fetch(feedUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ShereheBot/1.0; +https://sherehe.ke)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      next: { revalidate: 900 },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const source = hostname(feedUrl);

    const items: NewsItem[] = [];
    const blocks = xml.split(/<item[\s>]/i).slice(1);
    for (const raw of blocks) {
      const block = raw.slice(0, raw.search(/<\/item>/i));
      const title = tag(block, "title");
      const link = tag(block, "link");
      if (!title || !link) continue;
      items.push({
        id: link,
        title,
        link,
        source,
        publishedAt: tag(block, "pubDate"),
        summary: tag(block, "description")?.slice(0, 180),
      });
    }
    return items;
  } catch {
    return [];
  }
}

/**
 * Aggregate Kenyan entertainment news, lightly filtered to event-related
 * stories. Always returns gracefully (possibly empty) so the UI never breaks.
 */
export async function getNews(): Promise<NewsItem[]> {
  const feeds = (process.env.NEWS_FEEDS?.split(",").map((s) => s.trim()).filter(Boolean)) || [];
  const list = feeds.length ? feeds : DEFAULT_FEEDS;

  const results = await Promise.all(list.map(fetchFeed));
  const all = results.flat();

  const seen = new Set<string>();
  const deduped = all.filter((n) => {
    if (seen.has(n.link)) return false;
    seen.add(n.link);
    return true;
  });

  const relevant = deduped.filter((n) => {
    const hay = `${n.title} ${n.summary ?? ""}`.toLowerCase();
    return EVENT_KEYWORDS.some((k) => hay.includes(k));
  });

  const pool = relevant.length >= 6 ? relevant : deduped;

  return pool
    .sort((a, b) => {
      const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return tb - ta;
    })
    .slice(0, 14);
}

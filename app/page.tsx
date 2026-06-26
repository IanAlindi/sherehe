import type { Metadata } from "next";
import Experience from "@/components/Experience";
import { getEvents } from "@/lib/events";
import { getNews } from "@/lib/news";
import { formatDate } from "@/lib/format";
import { thumb } from "@/lib/img";

export const revalidate = 900;

type SP = { searchParams: Promise<{ event?: string }> };

// Rich link previews: a shared /?event=<id> link unfurls as that event's card.
export async function generateMetadata({ searchParams }: SP): Promise<Metadata> {
  const { event: id } = await searchParams;
  if (!id) return {};
  const e = (await getEvents()).find((ev) => ev.id === id);
  if (!e) return {};
  const { full } = formatDate(e.date);
  const meta = `${e.venue} · ${e.city} · ${full}`;
  const poster = thumb(e.image, 470, 630);
  const og =
    `/api/og?title=${encodeURIComponent(e.title)}&meta=${encodeURIComponent(meta)}` +
    (poster ? `&img=${encodeURIComponent(poster)}` : "");
  return {
    title: `${e.title} — Sherehe`,
    description: `${e.title} at ${e.venue}, ${e.city}. Find it and get tickets on Sherehe.`,
    openGraph: {
      title: e.title,
      description: meta,
      images: [{ url: og, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: e.title, description: meta, images: [og] },
  };
}

export default async function Page() {
  const [events, news] = await Promise.all([getEvents(), getNews()]);
  const live = Boolean(process.env.TICKETMASTER_API_KEY);

  return <Experience events={events} news={news} live={live} />;
}

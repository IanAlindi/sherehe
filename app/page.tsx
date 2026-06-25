import Experience from "@/components/Experience";
import { getEvents } from "@/lib/events";
import { getNews } from "@/lib/news";

export const revalidate = 900;

export default async function Page() {
  const [events, news] = await Promise.all([getEvents(), getNews()]);
  const live = Boolean(process.env.TICKETMASTER_API_KEY);

  return <Experience events={events} news={news} live={live} />;
}

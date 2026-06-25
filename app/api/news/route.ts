import { NextResponse } from "next/server";
import { getNews } from "@/lib/news";

export const revalidate = 900;

export async function GET() {
  const news = await getNews();
  return NextResponse.json({ news, count: news.length });
}

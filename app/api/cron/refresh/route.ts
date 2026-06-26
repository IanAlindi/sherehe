import { NextResponse } from "next/server";
import { revalidateTag, revalidatePath } from "next/cache";

// Triggered by Vercel Cron (see vercel.json) every morning so the event feed is
// refreshed daily even with no visitor traffic: expired events drop off and new
// ones are pulled in on the next render. Can also be hit manually to force a
// refresh. Protected by CRON_SECRET when that env var is set.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return new NextResponse("Unauthorized", { status: 401 });
    }
  }

  revalidateTag("events");
  revalidatePath("/");
  revalidatePath("/api/events");

  return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}

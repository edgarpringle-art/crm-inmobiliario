import { NextRequest, NextResponse } from "next/server";
import { invalidatePortalProperties } from "@/lib/portalCache";
import { recheckMls } from "@/lib/mls/sync";
import { getAvailableProperties } from "@/components/portal/data";
import { recordLandings } from "@/components/portal/landingIndex";

export const maxDuration = 60;

// Daily Vercel Cron (see vercel.json). Vercel sends "Authorization: Bearer ${CRON_SECRET}".
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    // Zone pages with enough listings today (keeps them indexable for 30 days if they drop below the minimum).
    await getAvailableProperties().then(recordLandings).catch((e) => console.error("Landing index failed:", e));
    const result = await recheckMls({ budgetMs: 50_000 });
    invalidatePortalProperties();
    return NextResponse.json(result);
  } catch (error) {
    console.error("MLS cron sync failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Error" }, { status: 500 });
  }
}

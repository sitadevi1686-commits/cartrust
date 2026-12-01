import { NextResponse } from "next/server";
import { searchDealers } from "../../../../src/lib/dealers";
import { count, dbConfigured, rest } from "../../../../src/lib/db";
import { dailyCap, mailConfigured, sendingLive } from "../../../../src/lib/mailer";

export const runtime = "nodejs";
export const maxDuration = 60;

const since24h = () => new Date(Date.now() - 864e5).toISOString();

// All dealers plus the outreach settings the page needs to show.
export async function GET() {
  const config = { db: dbConfigured(), deepseek: Boolean(process.env.DEEPSEEK_API_KEY), smtp: mailConfigured(), live: sendingLive(), cap: dailyCap() };
  if (!config.db) return NextResponse.json({ config, dealers: [], sent24h: 0 });
  try {
    const [{ data }, sent24h] = await Promise.all([
      rest("dealers?select=*&order=id.desc&limit=1000"),
      count("dealers", `sent_at=gte.${since24h()}`),
    ]);
    return NextResponse.json({ config, dealers: data, sent24h });
  } catch (e) {
    return NextResponse.json({ config, error: (e as Error).message }, { status: 502 });
  }
}

// Find dealers around a place and save the new ones.
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const place = typeof b.place === "string" ? b.place.trim().slice(0, 600) : ""; // Google Maps links run long
  const radiusKm = Math.min(50, Math.max(1, Number(b.radiusKm) || 10));
  if (!place) return NextResponse.json({ error: "Pick a point on the map, or enter an area or Google Maps link" }, { status: 400 });
  if (!dbConfigured()) return NextResponse.json({ error: "Supabase isn't configured" }, { status: 503 });
  try {
    const found = await searchDealers(place, radiusKm);
    let added = 0;
    if (found.dealers.length) {
      const { data } = await rest("dealers?on_conflict=osm_id", {
        method: "POST",
        body: JSON.stringify(found.dealers),
        headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      });
      added = data?.length ?? 0;
    }
    const n = (k: "email" | "website" | "phone") => found.dealers.filter((d) => d[k]).length;
    return NextResponse.json({ place: found.place, center: found.center, source: found.source, found: found.dealers.length, added, withEmail: n("email"), withWebsite: n("website"), withPhone: n("phone") });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

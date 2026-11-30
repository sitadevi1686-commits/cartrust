import { NextResponse } from "next/server";
import { emailFromWebsite } from "../../../../../../src/lib/dealers";
import { rest } from "../../../../../../src/lib/db";

export const runtime = "nodejs";
export const maxDuration = 45;

// Look for a published email on the dealer's own website.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  try {
    const { data } = await rest(`dealers?id=eq.${id}&select=website,email`);
    const d = data?.[0];
    if (!d) return NextResponse.json({ error: "Dealer not found" }, { status: 404 });
    if (!d.website) return NextResponse.json({ email: null, note: "No website listed" });
    const email = await emailFromWebsite(d.website);
    if (!email) return NextResponse.json({ email: null, note: "No email published on the website" });
    const { data: row } = await rest(`dealers?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ email, email_source: "website" }) });
    return NextResponse.json({ email, dealer: row?.[0] });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

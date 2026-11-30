// Public opt-out. Handles the confirm button on /unsubscribe and mail clients' one-click POST (RFC 8058).
import { NextResponse } from "next/server";
import { dbConfigured, rest } from "../../../src/lib/db";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const url = new URL(req.url);
  const form = await req.formData().catch(() => null);
  const token = String(form?.get("t") ?? url.searchParams.get("t") ?? "");
  const fromPage = form?.get("t") != null;
  if (!UUID.test(token)) return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  if (!dbConfigured()) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  try {
    const { data } = await rest(`dealers?unsubscribe_token=eq.${token}`, { method: "PATCH", body: JSON.stringify({ status: "unsubscribed" }) });
    const email = data?.[0]?.email;
    if (email)
      await rest("suppressions?on_conflict=email", { method: "POST", body: JSON.stringify({ email }), headers: { Prefer: "resolution=ignore-duplicates,return=minimal" } });
  } catch {
    return NextResponse.json({ error: "Please try again" }, { status: 502 });
  }
  // Same answer whether or not the token matched, so the endpoint can't be used to probe tokens.
  return fromPage ? NextResponse.redirect(new URL("/unsubscribe?done=1", url), 303) : new NextResponse("Unsubscribed", { status: 200 });
}

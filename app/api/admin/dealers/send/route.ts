import { NextResponse } from "next/server";
import { count, dbConfigured, rest } from "../../../../../src/lib/db";
import { composeFooter, dailyCap, mailConfigured, sendProposal, sendingLive } from "../../../../../src/lib/mailer";

export const runtime = "nodejs";
export const maxDuration = 60;
const PER_CALL = 20; // stays inside the 60 s function limit; the page calls again for the rest

// Send approved proposals, within the rolling 24 h cap, skipping suppressed addresses. Dry run unless OUTREACH_SEND_LIVE=true.
export async function POST() {
  if (!dbConfigured()) return NextResponse.json({ error: "Supabase isn't configured" }, { status: 503 });
  if (!mailConfigured()) return NextResponse.json({ error: "SMTP isn't configured: set SMTP_HOST, SMTP_USER, SMTP_PASS and SITE_URL" }, { status: 503 });
  try {
    const sent24h = await count("dealers", `sent_at=gte.${new Date(Date.now() - 864e5).toISOString()}`);
    const room = Math.max(0, dailyCap() - sent24h);
    const { data: approved } = await rest("dealers?select=*&status=eq.approved&email=not.is.null&order=id.asc&limit=200");
    const emails = approved.map((d: any) => `"${d.email.replace(/"/g, "")}"`).join(",");
    const { data: sup } = approved.length ? await rest(`suppressions?select=email&email=in.(${encodeURIComponent(emails)})`) : { data: [] };
    const blocked = new Set(sup.map((s: any) => s.email));

    for (const d of approved.filter((d: any) => blocked.has(d.email)))
      await rest(`dealers?id=eq.${d.id}`, { method: "PATCH", body: JSON.stringify({ status: "unsubscribed" }) });
    const queue = approved.filter((d: any) => !blocked.has(d.email)).slice(0, Math.min(room, PER_CALL));

    if (!sendingLive())
      return NextResponse.json({
        dryRun: true, room, skippedSuppressed: blocked.size,
        preview: queue.map((d: any) => ({ id: d.id, name: d.name, to: d.email, subject: d.draft_subject, text: `${d.draft_body}\n${composeFooter(d.name, d.unsubscribe_token)}` })),
      });

    const results = [];
    for (const d of queue) {
      try {
        await sendProposal(d.email, d.draft_subject, d.draft_body, d.name, d.unsubscribe_token);
        await rest(`dealers?id=eq.${d.id}`, { method: "PATCH", body: JSON.stringify({ status: "sent", sent_at: new Date().toISOString(), error: null }) });
        results.push({ id: d.id, ok: true });
      } catch (e) {
        const error = (e as Error).message.slice(0, 300);
        await rest(`dealers?id=eq.${d.id}`, { method: "PATCH", body: JSON.stringify({ status: "failed", error }) });
        results.push({ id: d.id, ok: false, error });
      }
    }
    return NextResponse.json({ dryRun: false, room: room - results.filter((r) => r.ok).length, skippedSuppressed: blocked.size, results, more: approved.length - blocked.size > queue.length && room > queue.length });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

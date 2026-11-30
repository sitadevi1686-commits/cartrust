import { NextResponse } from "next/server";
import { isEmail } from "../../../../../src/lib/dealers";
import { rest } from "../../../../../src/lib/db";

const STATUSES = ["found", "drafted", "approved", "skipped", "replied"]; // sent/failed/unsubscribed are set by the system

// Edit a dealer: fix the email, edit the draft, approve, skip or mark replied.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const patch: Record<string, unknown> = {};
  if ("email" in b) {
    const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    if (email && !isEmail(email)) return NextResponse.json({ error: "That email address doesn't look valid" }, { status: 400 });
    Object.assign(patch, { email: email || null, email_source: email ? "manual" : null });
  }
  if (typeof b.draft_subject === "string") patch.draft_subject = b.draft_subject.replace(/[\r\n]+/g, " ").trim().slice(0, 150);
  if (typeof b.draft_body === "string") patch.draft_body = b.draft_body.trim().slice(0, 4000);
  if (typeof b.notes === "string") patch.notes = b.notes.slice(0, 1000);
  if ("status" in b) {
    if (!STATUSES.includes(b.status)) return NextResponse.json({ error: "Bad status" }, { status: 400 });
    patch.status = b.status;
  }
  try {
    if (patch.status === "approved") {
      const { data } = await rest(`dealers?id=eq.${id}&select=email,draft_subject,draft_body`);
      const d = { ...data?.[0], ...patch };
      if (!d.email || !d.draft_subject || !d.draft_body) return NextResponse.json({ error: "Needs an email address and a draft before approval" }, { status: 400 });
    }
    const { data } = await rest(`dealers?id=eq.${id}&status=not.in.(sent,unsubscribed)`, { method: "PATCH", body: JSON.stringify(patch) });
    if (!data?.length) return NextResponse.json({ error: "Dealer not found, or already emailed / unsubscribed" }, { status: 409 });
    return NextResponse.json(data[0]);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

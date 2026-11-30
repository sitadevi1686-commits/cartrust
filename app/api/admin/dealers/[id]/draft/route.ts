import { NextResponse } from "next/server";
import { rest } from "../../../../../../src/lib/db";
import { draftProposal } from "../../../../../../src/lib/proposal";

export const runtime = "nodejs";
export const maxDuration = 60;

// Ask DeepSeek for a proposal draft. It is saved for review, never sent from here.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  try {
    const { data } = await rest(`dealers?id=eq.${id}&select=name,city,address,website,status`);
    const d = data?.[0];
    if (!d) return NextResponse.json({ error: "Dealer not found" }, { status: 404 });
    if (["sent", "unsubscribed"].includes(d.status)) return NextResponse.json({ error: `Already ${d.status}` }, { status: 409 });
    const draft = await draftProposal(d);
    const { data: row } = await rest(`dealers?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({ draft_subject: draft.subject, draft_body: draft.body, status: "drafted", error: null }),
    });
    return NextResponse.json(row?.[0]);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

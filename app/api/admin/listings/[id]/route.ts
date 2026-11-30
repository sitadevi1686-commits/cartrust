import { NextResponse } from "next/server";
import { rest } from "../../../../../src/lib/db";

const REVIEWS = ["confirmed_fake", "false_alarm", "unsure"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const body = await req.json().catch(() => ({}));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  if (body.review !== null && !REVIEWS.includes(body.review)) return NextResponse.json({ error: "Bad review" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.slice(0, 500) : null;
  try {
    const { data } = await rest(`listings?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({ review: body.review, review_note: note, reviewed_at: body.review ? new Date().toISOString() : null }),
    });
    return NextResponse.json(data?.[0] ?? null);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

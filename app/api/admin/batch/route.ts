import { NextResponse } from "next/server";
import { MARKET, MODEL } from "../../../../src/data/model";
import { scoreRows } from "../../../../src/lib/batch";
import { parseCsv } from "../../../../src/lib/csv";
import { dbConfigured, rest } from "../../../../src/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_BYTES = 4_000_000; // shortcut: Vercel caps bodies at 4.5 MB; bigger files go through `npm run predict`

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const csv = body?.csv, fileName = String(body?.fileName ?? "upload.csv").slice(0, 200);
  const asOf = body?.asOf == null ? MODEL.data_year : Number(body.asOf);
  if (typeof csv !== "string" || !csv.trim()) return NextResponse.json({ error: "No CSV received" }, { status: 400 });
  if (csv.length > MAX_BYTES) return NextResponse.json({ error: "CSV over 4 MB: use `npm run predict` locally" }, { status: 413 });
  if (!Number.isInteger(asOf) || asOf < MODEL.data_year || asOf > new Date().getFullYear() + 1)
    return NextResponse.json({ error: "Bad 'priced in' year" }, { status: 400 });

  const parsed = parseCsv(csv);
  if (!parsed.length || !("name" in parsed[0])) return NextResponse.json({ error: "Expected CarDekho columns: name, year, selling_price, km_driven, …" }, { status: 400 });
  let scored;
  try {
    scored = scoreRows(MODEL, MARKET, parsed, asOf);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }

  let batchId: string | null = null, saveError: string | null = null;
  if (dbConfigured()) {
    try {
      const { data } = await rest("batches", { method: "POST", body: JSON.stringify({ file_name: fileName, as_of: asOf, ...scored.summary }) });
      batchId = data[0].id;
      const n = (v: unknown) => (v === "" || v == null ? null : Number(v));
      const rows = scored.rows.map((r) => ({
        batch_id: batchId, name: String(r.name ?? "").slice(0, 120) || "(no name)", year: n(r.year), km_driven: n(r.km_driven), selling_price: n(r.selling_price),
        fuel: r.fuel || null, transmission: r.transmission || null, owner: r.owner || null,
        fair_price: n(r.fair_price), fair_low: n(r.fair_low), fair_high: n(r.fair_high), gap_pct: n(r.gap_pct),
        verdict: r.verdict, flags: r.flags ? String(r.flags).split("|") : [], reasons: r.reasons || null,
      }));
      for (let i = 0; i < rows.length; i += 1000)
        await rest("listings", { method: "POST", body: JSON.stringify(rows.slice(i, i + 1000)), headers: { Prefer: "return=minimal" } });
    } catch (e) {
      saveError = (e as Error).message;
    }
  }
  return NextResponse.json({ ...scored, batchId, saved: Boolean(batchId) && !saveError, saveError, dbConfigured: dbConfigured() });
}

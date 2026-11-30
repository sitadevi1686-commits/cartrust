// Public price check for the landing-page pit wall: prediction + market context, no listing is stored.
import { NextResponse } from "next/server";
import { MARKET, MODEL } from "../../../src/data/model";
import { marketContext } from "../../../src/lib/check";

export const runtime = "nodejs";
const str = (v: unknown, max = 80) => (typeof v === "string" ? v.slice(0, max) : undefined);

// Most-listed models, so the UI offers cars the model knows well.
export async function GET() {
  const c = Object.fromEntries(MARKET.cols.map((k, i) => [k, i]));
  const tally = new Map<string, { n: number; name: string; fuel: string; transmission: string }>();
  for (const r of MARKET.rows) {
    const m = String(r[c.model]);
    const t = tally.get(m) ?? { n: 0, name: String(r[c.name]), fuel: String(r[c.fuel]), transmission: String(r[c.transmission]) };
    t.n++;
    tally.set(m, t);
  }
  const models = [...tally].sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([model, t]) => ({ model, ...t }));
  return NextResponse.json({ dataYear: MODEL.data_year, models });
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const year = Number(b.year), km = Number(b.km_driven), asOf = Number(b.asOf ?? new Date().getFullYear());
  const name = str(b.name, 120);
  if (!name || !Number.isInteger(year) || year < 1950 || year > asOf || !(km >= 0 && km < 2e6) || !Number.isInteger(asOf))
    return NextResponse.json({ error: "Need name, year (≤ asOf) and km_driven" }, { status: 400 });
  const ctx = marketContext(MODEL, MARKET, { name, year, km_driven: km, owner: str(b.owner), fuel: str(b.fuel), transmission: str(b.transmission) }, asOf);
  return NextResponse.json(ctx ? { inMarket: true, dataYear: MODEL.data_year, thresholds: MODEL.thresholds, ...ctx } : { inMarket: false, dataYear: MODEL.data_year });
}

// Scores parsed CSV rows: shared by the admin Batch check route and scripts/predict.mjs.
import { checkListing, type Market } from "./check.ts";
import { MAX_ROWS, toListing } from "./csv.ts";
import type { PriceModel } from "./model.ts";

export function scoreRows(model: PriceModel, market: Market, input: Record<string, string>[], asOf = model.data_year) {
  if (input.length > MAX_ROWS) throw new Error(`Too many rows: ${input.length} (max ${MAX_ROWS})`);
  const rows = input.map((raw) => {
    const parsed = toListing(raw);
    const base = { name: raw.name, year: raw.year, km_driven: raw.km_driven, selling_price: raw.selling_price, fuel: raw.fuel, transmission: raw.transmission, owner: raw.owner };
    if ("error" in parsed) return { ...base, fair_price: "", fair_low: "", fair_high: "", gap_pct: "", verdict: "error", is_suspect: "", flags: "", reasons: parsed.error };
    const r = checkListing(model, market, parsed.listing, asOf);
    if (!r.inMarket) return { ...base, fair_price: "", fair_low: "", fair_high: "", gap_pct: "", verdict: "out_of_market", is_suspect: "", flags: "", reasons: "Brand not in the training data, so no fair price." };
    return {
      ...base,
      fair_price: Math.round(r.prediction.p50),
      fair_low: Math.round(r.prediction.p10),
      fair_high: Math.round(r.prediction.p90),
      gap_pct: Math.round(r.gap * 1000) / 10,
      verdict: r.verdict,
      is_suspect: r.verdict === "red" ? 1 : 0,
      flags: r.flags.map((f) => f.code).join("|"),
      reasons: r.flags.map((f) => `${f.title}: ${f.reason}`).join(" | "),
    };
  });
  const count = (v: string) => rows.filter((r) => r.verdict === v).length;
  const summary = { rows: rows.length, red: count("red"), amber: count("amber"), green: count("green"), out_of_market: count("out_of_market"), errors: count("error") };
  return { rows, summary };
}

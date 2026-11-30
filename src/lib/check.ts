// Full reality check for one market listing: model price range + rule flags + comparable cars.
// Pure: callers pass the parsed price-model.json and market.json (server routes, node scripts, tests).
import { assess, DEFAULT_THRESHOLDS, fmtINR, fmtKm, type Thresholds } from "./assess.ts";
import { predict, splitName, type CarInput, type PriceModel } from "./model.ts";

export type Market = { cols: string[]; rows: (string | number)[][] };
export type Comparable = { name: string; year: number; km: number; price: number };
export type Listing = CarInput & { selling_price: number };

// Yearly upkeep base by brand tier (₹). shortcut: no service-cost data in the dataset, swap for a fitted curve if one appears.
const PREMIUM = new Set(["BMW", "Mercedes-Benz", "Audi", "Volvo", "Jaguar", "Land Rover", "Lexus", "Mini", "Porsche", "Jeep"]);
const MID = new Set(["Honda", "Toyota", "Ford", "Mahindra", "Skoda", "Volkswagen", "Nissan", "Kia", "MG", "Isuzu", "Mitsubishi"]);
export const maintenanceBase = (brand: string) => (PREMIUM.has(brand) ? 70000 : MID.has(brand) ? 25000 : 15000);

type Row = { name: string; brand: string; model: string; year: number; km: number; price: number };
type Index = { byModel: Map<string, Row[]>; kmModel: Map<string, number>; kmBrand: Map<string, number>; kmAll: number };
const indexes = new WeakMap<Market, Index>();
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

function index(market: Market, dataYear: number): Index {
  let ix = indexes.get(market);
  if (ix) return ix;
  const c = Object.fromEntries(market.cols.map((k, i) => [k, i]));
  const rows: Row[] = market.rows.map((r) => ({ name: String(r[c.name]), brand: String(r[c.brand]), model: String(r[c.model]), year: +r[c.year], km: +r[c.km], price: +r[c.price] }));
  const group = (key: "brand" | "model") => {
    const g = new Map<string, Row[]>();
    for (const r of rows) g.set(r[key], [...(g.get(r[key]) ?? []), r]);
    return g;
  };
  const kmy = (rs: Row[]) => median(rs.map((r) => r.km / Math.max(dataYear - r.year, 0.5)));
  const typical = (g: Map<string, Row[]>) => new Map([...g].filter(([, rs]) => rs.length >= 5).map(([k, rs]) => [k, kmy(rs)]));
  const byModel = group("model");
  ix = { byModel, kmModel: typical(byModel), kmBrand: typical(group("brand")), kmAll: kmy(rows) };
  indexes.set(market, ix);
  return ix;
}

/** Prediction plus the market context the rule layer needs; null when the brand is outside the training data. */
export function marketContext(m: PriceModel, market: Market, car: CarInput, asOf = m.data_year) {
  const prediction = predict(m, car, asOf);
  if (!prediction) return null;
  const { brand, model } = splitName(m, car.name);
  const ix = index(market, m.data_year);
  const effYear = car.year - (asOf - m.data_year); // same age, in the dataset's year
  const comparables = (ix.byModel.get(model) ?? [])
    .map((r) => ({ r, d: Math.abs(r.year - effYear) + Math.abs(r.km - car.km_driven) / 30000 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map(({ r }) => ({ name: r.name, year: r.year, km: r.km, price: r.price }));
  return {
    brand,
    model,
    prediction,
    comparables,
    typicalKmYear: Math.round(ix.kmModel.get(model) ?? ix.kmBrand.get(brand) ?? ix.kmAll),
    maintenanceBase: maintenanceBase(brand),
  };
}

export type Context = NonNullable<ReturnType<typeof marketContext>>;

export function assessWithContext(listing: Listing, ctx: Context, asOf: number, th: Thresholds) {
  const p = ctx.prediction;
  const r = assess(
    { year: listing.year, km_driven: listing.km_driven, selling_price: listing.selling_price, owner: listing.owner ?? "First Owner", fair_price: p.p50, fair_low: p.p10, fair_high: p.p90 },
    { typicalKmYear: ctx.typicalKmYear, maintenanceBase: ctx.maintenanceBase, newPrice: 0 },
    asOf,
    th,
  );
  if (ctx.comparables.length) {
    const prices = ctx.comparables.map((c) => c.price);
    const evidence = ` ${ctx.comparables.length} similar ${ctx.model} listings (${ctx.comparables.map((c) => `${c.year}, ${fmtKm(c.km)}`).join("; ")}) sold for ${fmtINR(Math.min(...prices))}–${fmtINR(Math.max(...prices))}.`;
    for (const f of r.flags) if (f.code.startsWith("PRICE_")) f.reason += evidence;
  }
  return r;
}

/** One-call check used by the API routes, the batch scorer and scripts/evaluate.mjs. */
export function checkListing(m: PriceModel, market: Market, listing: Listing, asOf = m.data_year, th: Thresholds = { ...DEFAULT_THRESHOLDS, ...m.thresholds }) {
  const ctx = marketContext(m, market, listing, asOf);
  if (!ctx) return { inMarket: false as const };
  return { inMarket: true as const, ...ctx, ...assessWithContext(listing, ctx, asOf, th) };
}

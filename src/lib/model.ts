// Runtime for the price model trained by ml/train.py: three quantile gradient-boosted tree ensembles
// exported as flat arrays. Pure functions; callers pass the parsed price-model.json.
import { OWNER_RANK } from "./assess.ts";

type Tree = { f: number[]; t: number[]; l: number[]; r: number[]; v: number[] };
export type PriceModel = {
  data_year: number;
  base: number;
  features: string[];
  brand_te: Record<string, number>;
  model_te: Record<string, number>;
  codes: Record<string, Record<string, number>>;
  fill: Record<string, (number | null)[]>;
  fill_all: number[];
  two_word_brands: string[];
  trees: Record<"p10" | "p50" | "p90", Tree[]>;
  thresholds?: Record<string, number>;
};
export type CarInput = {
  name: string;
  year: number;
  km_driven: number;
  fuel?: string;
  seller_type?: string;
  transmission?: string;
  owner?: string;
  engine_cc?: number | null;
  power_bhp?: number | null;
  seats?: number | null;
};
export type Prediction = { p10: number; p50: number; p90: number };

export function splitName(model: PriceModel, name: string) {
  const w = name.trim().split(/\s+/);
  const n = model.two_word_brands.includes(w.slice(0, 2).join(" ")) ? 2 : 1;
  return { brand: w.slice(0, n).join(" "), model: w.slice(0, n + 1).join(" ") };
}

export const inMarket = (model: PriceModel, name: string) => splitName(model, name).brand in model.brand_te;

// asOf: the year the listing is priced in. Dataset rows use data_year; a live check in a later year is priced
// as a car of the same age in data_year (prices stay at data_year level).
export function features(m: PriceModel, car: CarInput, asOf = m.data_year) {
  const { brand, model } = splitName(m, car.name);
  const age = Math.max(asOf - car.year, 0.5);
  const fill = m.fill[model] ?? [null, null, null];
  const spec = (v: number | null | undefined, i: number) => v ?? fill[i] ?? m.fill_all[i];
  const brandTe = m.brand_te[brand];
  const code = (c: string, v?: string) => m.codes[c][String(v)] ?? -1;
  const x = {
    year: car.year - (asOf - m.data_year),
    log_km: Math.log1p(car.km_driven),
    km_per_year: car.km_driven / age,
    owner_rank: OWNER_RANK[car.owner ?? ""] ?? 1,
    brand_te: brandTe,
    model_te: m.model_te[model] ?? brandTe,
    fuel: code("fuel", car.fuel),
    seller_type: code("seller_type", car.seller_type),
    transmission: code("transmission", car.transmission),
    engine_cc: spec(car.engine_cc, 0),
    power_bhp: spec(car.power_bhp, 1),
    seats: spec(car.seats, 2),
  } as Record<string, number>;
  return Float32Array.from(m.features, (f) => x[f]); // sklearn splits on float32 values
}

const prepared = new WeakMap<Tree, Float32Array>();
function sum(trees: Tree[], x: Float32Array) {
  let s = 0;
  for (const tr of trees) {
    let t = prepared.get(tr);
    if (!t) prepared.set(tr, (t = Float32Array.from(tr.t)));
    let n = 0;
    while (tr.f[n] >= 0) n = x[tr.f[n]] <= t[n] ? tr.l[n] : tr.r[n];
    s += tr.v[n];
  }
  return s;
}

/** Fair-price quantiles in ₹, or null when the brand is outside the training market. */
export function predict(m: PriceModel, car: CarInput, asOf = m.data_year): Prediction | null {
  if (!inMarket(m, car.name)) return null;
  const x = features(m, car, asOf);
  const [p10, p50, p90] = (["p10", "p50", "p90"] as const).map((q) => Math.exp(m.base + sum(m.trees[q], x))).sort((a, b) => a - b);
  return { p10, p50, p90 };
}

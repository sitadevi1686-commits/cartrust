// Scores the holdout with the exported model (same code path as the site), tunes the red-flag thresholds on
// simulated tampering, and writes the report. Run after ml/train.py:  node scripts/evaluate.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { DEFAULT_THRESHOLDS, fmtINR } from "../src/lib/assess.ts";
import { marketContext, assessWithContext } from "../src/lib/check.ts";
import { parseCsv, toCsv, toListing } from "../src/lib/csv.ts";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const MODEL = "src/data/model/price-model.json";
const model = JSON.parse(read(MODEL));
const market = JSON.parse(read("src/data/model/market.json"));
const metrics = JSON.parse(read("src/data/model/metrics.json"));
const Y = model.data_year;
const MAX_FALSE_ALARMS = 0.05;

const holdout = parseCsv(read("data/clean/holdout.csv")).map((r) => ({ raw: r, ...toListing(r) })).filter((r) => r.listing);

// ── price accuracy ──
const scored = holdout.map((r) => ({ ...r, ctx: marketContext(model, market, r.listing, Y) })).filter((r) => r.ctx);
const err = scored.map(({ listing: l, ctx }) => ({ abs: Math.abs(ctx.prediction.p50 - l.selling_price), ape: Math.abs(ctx.prediction.p50 - l.selling_price) / l.selling_price, inside: l.selling_price >= ctx.prediction.p10 && l.selling_price <= ctx.prediction.p90 }));
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

// Baseline: median price of the same model and year in the training market (fallback model, then brand).
const groups = new Map();
for (const r of market.rows) {
  const [, brand, mdl, year, , price] = r;
  for (const k of [`${mdl}|${year}`, mdl, brand]) groups.set(k, [...(groups.get(k) ?? []), price]);
}
const base = scored.map(({ listing: l, ctx }) => {
  const p = med(groups.get(`${ctx.model}|${l.year}`) ?? groups.get(ctx.model) ?? groups.get(ctx.brand));
  return Math.abs(p - l.selling_price) / l.selling_price;
});
const baseAbs = scored.map(({ listing: l, ctx }) => Math.abs(med(groups.get(`${ctx.model}|${l.year}`) ?? groups.get(ctx.model) ?? groups.get(ctx.brand)) - l.selling_price));

// ── simulated tampering ──
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const between = (a, b) => a + (b - a) * rand();
const KINDS = {
  price: (l) => ({ ...l, selling_price: Math.round(l.selling_price * between(0.4, 0.7)) }), // too good to be true
  odometer: (l) => ({ ...l, km_driven: Math.round(l.km_driven * between(0.1, 0.3)) }), // rolled back
  year: (l) => ({ ...l, year: Math.min(Y, l.year + 2 + Math.floor(rand() * 3)) }), // claims a newer car
};
const kinds = Object.keys(KINDS);
const tampered = scored
  .map((r, i) => ({ kind: kinds[i % kinds.length], listing: KINDS[kinds[i % kinds.length]](r.listing), raw: r.raw }))
  .filter((t) => JSON.stringify(t.listing) !== JSON.stringify(scored.find((s) => s.raw === t.raw).listing)) // year bump can be a no-op at Y
  .map((t) => ({ ...t, ctx: marketContext(model, market, t.listing, Y) }));

const isRed = (r, th) => assessWithContext(r.listing, r.ctx, Y, th).verdict === "red";
const rate = (rows, th) => rows.filter((r) => isRed(r, th)).length / rows.length;

let best = null;
for (let pl = 0.1; pl <= 0.451; pl += 0.025)
  for (let kl = 0.1; kl <= 0.501; kl += 0.05) {
    const th = { ...DEFAULT_THRESHOLDS, priceLow: +pl.toFixed(3), kmLow: +kl.toFixed(2) };
    const fa = rate(scored, th);
    if (fa > MAX_FALSE_ALARMS) continue;
    const rec = rate(tampered, th);
    if (!best || rec > best.recall || (rec === best.recall && fa < best.falseAlarms)) best = { th, recall: rec, falseAlarms: fa };
  }
best ??= { th: DEFAULT_THRESHOLDS, recall: rate(tampered, DEFAULT_THRESHOLDS), falseAlarms: rate(scored, DEFAULT_THRESHOLDS) };
const byKind = Object.fromEntries(kinds.map((k) => [k, rate(tampered.filter((t) => t.kind === k), best.th)]));

const evaluation = {
  holdout_rows: holdout.length, out_of_market: holdout.length - scored.length,
  mae: Math.round(mean(err.map((e) => e.abs))), mape: +mean(err.map((e) => e.ape)).toFixed(4), median_ape: +med(err.map((e) => e.ape)).toFixed(4),
  p10_p90_coverage: +mean(err.map((e) => (e.inside ? 1 : 0))).toFixed(4),
  baseline: { name: "median price of same model + year", mae: Math.round(mean(baseAbs)), mape: +mean(base).toFixed(4) },
  tampering: { rows: tampered.length, recall: +best.recall.toFixed(4), false_alarm_rate: +best.falseAlarms.toFixed(4), recall_by_kind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, +v.toFixed(4)])), max_false_alarms: MAX_FALSE_ALARMS },
  thresholds: best.th,
};
model.thresholds = best.th;
writeFileSync(new URL(MODEL, root), JSON.stringify(model));
writeFileSync(new URL("src/data/model/metrics.json", root), JSON.stringify({ ...metrics, eval: evaluation }, null, 2));

// Rules-lab data: enough to re-run the rule layer in the browser with any thresholds.
const OWNERS = ["Test Drive Car", "First Owner", "Second Owner", "Third Owner", "Fourth & Above Owner"];
const lab = [...scored.map((r) => [r, 0]), ...tampered.map((r) => [r, 1])].map(([{ listing: l, ctx }, t]) =>
  [l.year, l.km_driven, l.selling_price, Math.round(ctx.prediction.p50), Math.max(0, OWNERS.indexOf(l.owner)), ctx.typicalKmYear, t]);
writeFileSync(new URL("src/data/model/rules-lab.json", root), JSON.stringify({ data_year: Y, owners: OWNERS, rows: lab }));

// Sample batch for the admin "Batch check" demo: 150 clean holdout rows + 15 tampered, shuffled, no labels.
const sample = [...scored.slice(0, 150).map((r) => r.raw), ...tampered.slice(0, 15).map((t) => ({ ...t.raw, year: t.listing.year, km_driven: t.listing.km_driven, selling_price: t.listing.selling_price }))]
  .map((r) => [rand(), r]).sort((a, b) => a[0] - b[0]).map(([, r]) => r);
mkdirSync(new URL("public/sample/", root), { recursive: true });
writeFileSync(new URL("public/sample/listings-sample.csv", root), toCsv(sample));

const pct = (v) => `${(v * 100).toFixed(1)}%`;
writeFileSync(new URL("ml/report.md", root), `# Reality Check: model report

Generated ${new Date().toISOString().slice(0, 10)} from \`${metrics.file}\` (${metrics.source}${metrics.source === "synthetic" ? " — **dev stand-in, not real data**" : ""}). Prices are at ${Y} market level.

## Price model (holdout, ${evaluation.holdout_rows} rows never seen in training)

| Metric | Model | Baseline (${evaluation.baseline.name}) |
|---|---|---|
| MAE | ${fmtINR(evaluation.mae)} | ${fmtINR(evaluation.baseline.mae)} |
| MAPE | ${pct(evaluation.mape)} | ${pct(evaluation.baseline.mape)} |
| Median APE | ${pct(evaluation.median_ape)} | |
| Actual price inside P10–P90 | ${pct(evaluation.p10_p90_coverage)} (target 80%) | |
| 5-fold CV MAPE (train split) | ${pct(metrics.cv_mape)} | |

Out-of-market holdout rows (brand unseen in training): ${evaluation.out_of_market}.

## Red-flag detector (simulated tampering)

Each holdout row got one tampered copy: price cut to 40–70%, odometer rolled back to 10–30%, or model year bumped +2–4.
Thresholds were tuned for the highest recall with at most ${pct(MAX_FALSE_ALARMS)} of clean listings flagged red.

| | |
|---|---|
| Recall (tampered → red) | **${pct(best.recall)}** on ${tampered.length} listings |
| False alarms (clean → red) | ${pct(best.falseAlarms)} |
${kinds.map((k) => `| Recall, ${k} tampering | ${pct(byKind[k])} |`).join("\n")}
| Tuned thresholds | price ≥ ${pct(best.th.priceLow)} under fair, km/yr < ${pct(best.th.kmLow)} of normal |

The organizers' tampering method is unknown, so this recall is an estimate.

## Features by importance

${Object.entries(metrics.feature_importance).map(([k, v]) => `- ${k}: ${pct(v)}`).join("\n")}
`);
console.log(`MAPE ${pct(evaluation.mape)} (baseline ${pct(evaluation.baseline.mape)}) · coverage ${pct(evaluation.p10_p90_coverage)} · recall ${pct(best.recall)} @ ${pct(best.falseAlarms)} false alarms · th ${JSON.stringify(best.th)}`);

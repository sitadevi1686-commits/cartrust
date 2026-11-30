// Score any CarDekho-format CSV:  node scripts/predict.mjs listings.csv scored.csv [asOfYear]
// Adds fair price range, verdict, flag codes and plain-language reasons. Same code path as the site and admin panel.
import { readFileSync, writeFileSync } from "node:fs";
import { parseCsv, toCsv } from "../src/lib/csv.ts";
import { scoreRows } from "../src/lib/batch.ts";

const [input, output, asOf] = process.argv.slice(2);
if (!input || !output) {
  console.error("usage: node scripts/predict.mjs <in.csv> <out.csv> [asOfYear]");
  process.exit(1);
}
const json = (p) => JSON.parse(readFileSync(new URL(`../src/data/model/${p}`, import.meta.url), "utf8"));
const { rows, summary } = scoreRows(json("price-model.json"), json("market.json"), parseCsv(readFileSync(input, "utf8")), asOf ? Number(asOf) : undefined);
writeFileSync(output, toCsv(rows));
console.log(summary);

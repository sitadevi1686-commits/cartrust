import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { predict, splitName } from "./model.ts";

const model = JSON.parse(readFileSync(new URL("../data/model/price-model.json", import.meta.url)));

test("JS tree walker matches scikit-learn on the golden rows", () => {
  for (const { input, expected } of model.golden) {
    const num = (s) => (s == null ? null : Number(String(s).match(/\d+(\.\d+)?/)?.[0] ?? NaN) || null);
    const p = predict(model, { ...input, engine_cc: num(input.engine), power_bhp: num(input.max_power), seats: input.seats });
    const sorted = [expected.p10, expected.p50, expected.p90].sort((a, b) => a - b);
    [p.p10, p.p50, p.p90].forEach((v, i) => assert.ok(Math.abs(v / sorted[i] - 1) < 1e-3, `${input.name}: ${v} vs ${sorted[i]}`));
  }
});

test("unknown brands are out of market", () => {
  assert.equal(predict(model, { name: "Lamborghini Gallardo LP560", year: 2012, km_driven: 20000 }), null);
});

test("two-word brands split correctly", () => {
  assert.deepEqual(splitName(model, "Land Rover Discovery Sport"), { brand: "Land Rover", model: "Land Rover Discovery" });
});

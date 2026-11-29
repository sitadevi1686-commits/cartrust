import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, fmtINR } from "./assess.ts";
import { CARS } from "../data/cars.ts";
import { LISTINGS } from "../data/listings.ts";

const byId = (id) => LISTINGS.find((l) => l.id === id);
const run = (id) => assess(byId(id), CARS[byId(id).car], 2026);
const codes = (id) => run(id).flags.map((f) => f.code);

test("clean listing gets a green flag", () => {
  assert.equal(run("gtr-2017-pun").verdict, "green");
});

test("planted tampered listings are all caught as red", () => {
  assert.deepEqual(codes("gal-2010-del"), ["ODOMETER_SUSPECT", "MANY_OWNERS"]);
  assert.deepEqual(codes("gtr-2015-hyd"), ["PRICE_TOO_LOW"]);
  assert.deepEqual(codes("sen-2020-gur"), ["PRICE_TOO_LOW"]);
  for (const id of ["gal-2010-del", "gtr-2015-hyd", "sen-2020-gur"]) assert.equal(run(id).verdict, "red");
});

test("overpriced and heavy-use listings are amber", () => {
  assert.deepEqual(codes("gal-2013-blr"), ["PRICE_HIGH"]);
  assert.deepEqual(codes("gtr-2016-che"), ["HEAVY_USE", "MANY_OWNERS"]);
});

test("maintenance forecast rises year on year", () => {
  const m = run("gal-2011-mum").maintenance;
  assert.equal(m.length, 5);
  assert.ok(m.every((v, i) => i === 0 || v > m[i - 1]));
});

test("INR formatting uses lakh / crore", () => {
  assert.equal(fmtINR(1.32e7), "₹1.32 Cr");
  assert.equal(fmtINR(650000), "₹6.5 L");
});

test("porsche listings: the two planted fakes are red", async () => {
  const { SERIES } = await import("../data/cars.ts");
  const { PORSCHE_LISTINGS } = await import("../data/listings.ts");
  const verdicts = Object.fromEntries(PORSCHE_LISTINGS.map((l) => [l.id, assess(l, SERIES[l.car], 2026).verdict]));
  assert.deepEqual(verdicts, {
    "p911-gt3-2021-del": "green", "p911-ts-2020-mum": "red", "p911-c4gts-2022-blr": "amber",
    "ptay-4s-2021-pun": "green", "pmac-gts-2019-hyd": "amber", "pcay-gts-2018-che": "green",
    "p930-1977-mum": "amber", "p996-2000-blr": "green", "gt3r-2024-che": "red",
  });
});

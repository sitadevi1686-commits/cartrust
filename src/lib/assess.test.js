import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, fmtINR } from "./assess.js";
import { CARS } from "../data/cars.js";
import { LISTINGS } from "../data/listings.js";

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

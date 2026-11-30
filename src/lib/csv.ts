// Minimal RFC 4180 CSV reader/writer plus the CarDekho row mapping (trust boundary for uploads).
import type { Listing } from "./check.ts";

export const MAX_ROWS = 20000;

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) rows.push(row);
  const [head = [], ...body] = rows;
  const keys = head.map((h) => h.replace(/^﻿/, "").trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const esc = (v: unknown) => {
  if (typeof v === "number") return String(v);
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; // also defuses spreadsheet formulas
};
export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
}

const num = (s?: string) => {
  const m = s?.match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
};

/** Map a CarDekho-format row to a Listing, or explain why it can't be scored. */
export function toListing(r: Record<string, string>): { listing: Listing } | { error: string } {
  const year = Number(r.year), km = Number(r.km_driven), price = Number(r.selling_price);
  if (!r.name) return { error: "missing name" };
  if (!Number.isInteger(year) || year < 1950 || year > 2100) return { error: `bad year "${r.year}"` };
  if (!Number.isFinite(km) || km < 0) return { error: `bad km_driven "${r.km_driven}"` };
  if (!Number.isFinite(price) || price <= 0) return { error: `bad selling_price "${r.selling_price}"` };
  return {
    listing: {
      name: r.name.slice(0, 120), year, km_driven: km, selling_price: price,
      fuel: r.fuel, seller_type: r.seller_type, transmission: r.transmission, owner: r.owner,
      engine_cc: num(r.engine), power_bhp: num(r.max_power), seats: num(r.seats),
    },
  };
}

export type AssessmentListing = {
  year: number;
  km_driven: number;
  selling_price: number;
  fair_price: number;
  /** model P10 / P90; without them a ±PRICE_BAND band is drawn around fair_price */
  fair_low?: number;
  fair_high?: number;
  owner: string;
};
export type AssessmentCar = {
  typicalKmYear: number;
  maintenanceBase: number;
  newPrice: number;
};
// Rule layer of the CarTrust check. The price model (backend) supplies `fair_price`; everything
// below is deterministic so every flag can be explained in plain language.

export const PRICE_BAND = 0.07; // ± band drawn around the fair price (≈ target hold-out MAPE)
// Flag cut-offs: price gap vs fair price, and km/yr as a multiple of normal use for the model.
// scripts/evaluate.mjs tunes priceLow / kmLow on simulated tampering and stores them in the model JSON.
export const DEFAULT_THRESHOLDS = { priceLow: 0.2, priceHigh: 0.1, kmLow: 0.25, kmHigh: 3 };
export type Thresholds = typeof DEFAULT_THRESHOLDS;
export const OWNER_RANK: Record<string, number> = {
  "First Owner": 1,
  "Second Owner": 2,
  "Third Owner": 3,
  "Fourth & Above Owner": 4,
  "Test Drive Car": 0,
};

export function assess(
  listing: AssessmentListing,
  car: AssessmentCar,
  now = new Date().getFullYear(),
  th: Thresholds = DEFAULT_THRESHOLDS,
) {
  const age = Math.max(now - listing.year, 0.5);
  const kmPerYear = Math.round(listing.km_driven / age);
  const gap = (listing.selling_price - listing.fair_price) / listing.fair_price;
  const owners = OWNER_RANK[listing.owner] ?? 1;
  const flags: {
    level: "red" | "amber";
    code: string;
    title: string;
    reason: string;
  }[] = [];
  const pct = Math.round(Math.abs(gap) * 100);

  if (listing.year > now)
    flags.push({
      level: "red",
      code: "FUTURE_YEAR",
      title: "Model year in the future",
      reason: `The listing claims a ${listing.year} car in ${now}. The registration year has been edited or mistyped: check the RC book.`,
    });

  if (gap <= -th.priceLow)
    flags.push({
      level: "red",
      code: "PRICE_TOO_LOW",
      title: "Priced far below market",
      reason: `Asking is ${pct}% under the fair estimate. Genuine sellers rarely leave this much on the table: ask about accident, flood or pending-loan history before paying anything.`,
    });
  else if (gap >= th.priceHigh)
    flags.push({
      level: "amber",
      code: "PRICE_HIGH",
      title: "Priced above market",
      reason: `Asking is ${pct}% over the fair estimate for this year and mileage. Use the fair range to negotiate.`,
    });

  const typical = car.typicalKmYear;
  if (age >= 3 && kmPerYear < typical * th.kmLow)
    flags.push({
      level: "red",
      code: "ODOMETER_SUSPECT",
      title: "Mileage implausibly low",
      reason: `${fmtKm(kmPerYear)}/year over ${Math.round(age)} years is under ${Math.round(th.kmLow * 100)}% of normal use for this model (${fmtKm(typical)}/year). Check service records for a rolled-back odometer.`,
    });
  else if (kmPerYear > typical * th.kmHigh)
    flags.push({
      level: "amber",
      code: "HEAVY_USE",
      title: "Very heavy use",
      reason: `${fmtKm(kmPerYear)}/year is over ${th.kmHigh}× normal use for this model. Expect worn clutch, suspension and brakes.`,
    });

  if (owners >= 3)
    flags.push({
      level: "amber",
      code: "MANY_OWNERS",
      title: `${owners >= 4 ? "4+" : "3"} previous owners`,
      reason:
        "Frequent changes of hands can hide recurring faults. Ask each owner's service invoices.",
    });

  if (owners === 0 && age > 2)
    flags.push({
      level: "amber",
      code: "OLD_TEST_DRIVE",
      title: "Old 'test drive' car",
      reason: `Test-drive cars are normally sold within a year; this one is ${Math.round(age)} years old. Ask why it was never registered to an owner.`,
    });

  const verdict = flags.some((f) => f.level === "red")
    ? "red"
    : flags.length
      ? "amber"
      : "green";
  return {
    age,
    kmPerYear,
    gap,
    flags,
    verdict,
    fairLow: listing.fair_low ?? listing.fair_price * (1 - PRICE_BAND),
    fairHigh: listing.fair_high ?? listing.fair_price * (1 + PRICE_BAND),
    maintenance: maintenanceForecast(
      car.maintenanceBase,
      age,
      listing.km_driven,
    ),
  };
}

// Yearly running-cost estimate for the next 5 years: grows with age and accumulated km.
// shortcut: hand-tuned curve, replace with a fitted regression once service-cost data exists.
export function maintenanceForecast(
  base: number,
  age: number,
  km: number,
  kmPerYear = 10000,
) {
  return Array.from(
    { length: 5 },
    (_, i) =>
      Math.round(
        (base * (1 + 0.07 * (age + i)) * (1 + (km + kmPerYear * i) / 200000)) /
          1000,
      ) * 1000,
  );
}

export const VERDICT = {
  green: { label: "Green flag", short: "Fair deal" },
  amber: { label: "Yellow flag", short: "Proceed with caution" },
  red: { label: "Red flag", short: "Stop and verify" },
};

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export function fmtINR(v: number) {
  if (v >= 1e7) return `₹${inr.format(v / 1e7)} Cr`;
  if (v >= 1e5) return `₹${inr.format(v / 1e5)} L`;
  return `₹${inr.format(v)}`;
}
export function fmtKm(v: number) {
  return `${inr.format(Math.round(v))} km`;
}

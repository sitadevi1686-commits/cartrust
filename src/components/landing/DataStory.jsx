"use client";
import { LISTINGS } from "../../data/listings";
import { CARS } from "../../data/cars";
import { assess, fmtINR, fmtKm } from "../../lib/assess";
const rows = LISTINGS.map((l) => ({ ...l, result: assess(l, CARS[l.car]) }));
const colors = { green: "#157a41", amber: "#8a5a00", red: "#b12a14" };
export default function DataStory() {
  const priceMax = Math.max(
    ...rows.flatMap((l) => [l.selling_price, l.fair_price]),
  );
  const kmMax = Math.max(...rows.map((l) => l.result.kmPerYear));
  const upkeepMax = Math.max(...rows.flatMap((l) => l.result.maintenance));
  return (
    <section aria-label="The data story">
      {[
        "The price tells half the story.",
        "Every kilometre has a history.",
        "The next five years count, too.",
      ].map((title, chart) => (
        <article className="data-chart" key={title}>
          <p className="kicker">The evidence / 0{chart + 1}</p>
          <h2>{title}</h2>
          <p className="chart-legend">
            {chart === 0
              ? "Asking ● versus illustrative fair price ○ · INR"
              : chart === 1
                ? "Annual usage ▰ versus model norm │ · km/year"
                : "Year 1 → Year 5 · annual maintenance estimate in INR"}
          </p>
          <svg viewBox="0 0 1000 470" role="img" aria-label={title}>
            <title>{title}</title>
            {rows.map((l, i) => {
              const y = 32 + i * 48,
                c = colors[l.result.verdict],
                label = `${l.year} ${CARS[l.car].model.split(" ")[0]} · ${l.city}`;
              return (
                <g key={l.id}>
                  <text x="0" y={y + 4}>
                    {label}
                  </text>
                  {chart === 0 ? (
                    <g className="chart-mark">
                      <line
                        x1={300 + (l.selling_price / priceMax) * 500}
                        x2={300 + (l.fair_price / priceMax) * 500}
                        y1={y}
                        y2={y}
                        stroke={c}
                        strokeWidth="4"
                      />
                      <circle
                        cx={300 + (l.selling_price / priceMax) * 500}
                        cy={y}
                        r="6"
                        fill={c}
                      />
                      <circle
                        cx={300 + (l.fair_price / priceMax) * 500}
                        cy={y}
                        r="6"
                        stroke={c}
                        strokeWidth="2"
                        fill="#f2ece6"
                      />
                      <text x="825" y={y + 4}>
                        {fmtINR(l.selling_price)}
                      </text>
                    </g>
                  ) : chart === 1 ? (
                    <g className="chart-mark">
                      <rect
                        x="300"
                        y={y - 9}
                        width={(l.result.kmPerYear / kmMax) * 500}
                        height="18"
                        fill={c}
                      />
                      <line
                        x1={300 + (CARS[l.car].typicalKmYear / kmMax) * 500}
                        x2={300 + (CARS[l.car].typicalKmYear / kmMax) * 500}
                        y1={y - 15}
                        y2={y + 15}
                        stroke="#141414"
                        strokeWidth="3"
                      />
                      <text x="825" y={y + 4}>
                        {fmtKm(l.result.kmPerYear)}
                      </text>
                    </g>
                  ) : (
                    <g className="chart-mark">
                      <polyline
                        points={l.result.maintenance
                          .map(
                            (v, j) =>
                              `${300 + j * 120},${y + 16 - (v / upkeepMax) * 35}`,
                          )
                          .join(" ")}
                        fill="none"
                        stroke={c}
                        strokeWidth="3"
                      />
                      {l.result.maintenance.map((v, j) => (
                        <circle
                          key={j}
                          cx={300 + j * 120}
                          cy={y + 16 - (v / upkeepMax) * 35}
                          r="4"
                          fill={c}
                        />
                      ))}
                      <text x="825" y={y + 4}>
                        {fmtINR(l.result.maintenance[4])}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
          <details>
            <summary>Read chart values</summary>
            <table>
              <caption>{title} — demo data</caption>
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>
                    {chart === 0
                      ? "Asking / fair"
                      : chart === 1
                        ? "Km per year / norm"
                        : "Annual upkeep, years 1–5"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id}>
                    <th>
                      {l.year} {CARS[l.car].model} · {l.city}
                    </th>
                    <td>
                      {chart === 0
                        ? `${fmtINR(l.selling_price)} / ${fmtINR(l.fair_price)}`
                        : chart === 1
                          ? `${fmtKm(l.result.kmPerYear)} / ${fmtKm(CARS[l.car].typicalKmYear)}`
                          : l.result.maintenance.map(fmtINR).join(" / ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </article>
      ))}
    </section>
  );
}

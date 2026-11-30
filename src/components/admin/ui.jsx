// Presentational pieces shared by the admin server pages and client views (no hooks, so usable from both).
import { fmtINR } from "../../lib/assess";

export const VERDICT_LABEL = { red: "Red", amber: "Amber", green: "Green", out_of_market: "No data", error: "Error" };

export function Verdict({ v }) {
  return <span className={`adm-pill adm-pill--${v}`}>{VERDICT_LABEL[v] ?? v}</span>;
}

export function Kpi({ label, value, note = "", tone = "" }) {
  return (
    <div className={`adm-kpi${tone ? ` adm-kpi--${tone}` : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export const pct = (v, d = 1) => (v == null ? "–" : `${(v * 100).toFixed(d)}%`);

/** Fair range (P10–P90) with the asking price marked. */
export function RangeBar({ low, fair, high, ask }) {
  if (!low || !high) return null;
  const min = Math.min(low, ask) * 0.85, max = Math.max(high, ask) * 1.1;
  const at = (v) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="adm-range" role="img" aria-label={`Fair ${fmtINR(low)} to ${fmtINR(high)}, asking ${fmtINR(ask)}`}>
      <div className="adm-range__band" style={{ left: at(low), width: `calc(${at(high)} - ${at(low)})` }} />
      <div className="adm-range__fair" style={{ left: at(fair) }} />
      <div className="adm-range__ask" style={{ left: at(ask) }}><span>Asking {fmtINR(ask)}</span></div>
      <div className="adm-range__labels"><span>{fmtINR(low)}</span><span>Fair {fmtINR(fair)}</span><span>{fmtINR(high)}</span></div>
    </div>
  );
}

export function Notice({ tone = "info", children }) {
  return <p className={`adm-notice adm-notice--${tone}`}>{children}</p>;
}

"use client";
import { useMemo, useState } from "react";
import { assess } from "../../lib/assess";
import LAB from "../../data/model/rules-lab.json";
import { Kpi, pct } from "./ui";

const SLIDERS = [
  ["priceLow", "Red: asking at least this far under fair price", 0.05, 0.5, 0.025, (v) => `${Math.round(v * 100)}% under`],
  ["kmLow", "Red: km/yr below this share of normal use", 0.05, 0.6, 0.05, (v) => `< ${Math.round(v * 100)}% of normal`],
  ["priceHigh", "Amber: asking at least this far over fair price", 0.05, 0.5, 0.025, (v) => `${Math.round(v * 100)}% over`],
  ["kmHigh", "Amber: km/yr above this multiple of normal", 1.5, 5, 0.25, (v) => `> ${v}× normal`],
];

export default function RulesLab({ trained }) {
  const [th, setTh] = useState(trained);
  const m = useMemo(() => {
    const c = { tp: 0, fn: 0, fp: 0, tn: 0, amberClean: 0 };
    for (const [year, km, price, fair, o, typical, tampered] of LAB.rows) {
      const v = assess({ year, km_driven: km, selling_price: price, fair_price: fair, owner: LAB.owners[o] }, { typicalKmYear: typical, maintenanceBase: 0, newPrice: 0 }, LAB.data_year, th).verdict;
      if (tampered) v === "red" ? c.tp++ : c.fn++;
      else { v === "red" ? c.fp++ : c.tn++; if (v === "amber") c.amberClean++; }
    }
    return { ...c, recall: c.tp / (c.tp + c.fn), fa: c.fp / (c.fp + c.tn), precision: c.tp / (c.tp + c.fp || 1), amber: c.amberClean / (c.fp + c.tn) };
  }, [th]);
  const changed = SLIDERS.some(([k]) => th[k] !== trained[k]);

  return (
    <div className="adm-lab">
      <section className="adm-card">
        {SLIDERS.map(([k, label, min, max, step, out]) => (
          <label key={k} className="adm-slider">
            <span>{label}<output>{out(th[k])}{th[k] === trained[k] ? " · trained" : ""}</output></span>
            <input type="range" min={min} max={max} step={step} value={th[k]} onChange={(e) => setTh({ ...th, [k]: Number(e.target.value) })} />
          </label>
        ))}
        <button type="button" className="adm-btn adm-btn--ghost" disabled={!changed} onClick={() => setTh(trained)}>Reset to trained thresholds</button>
        <p className="adm-muted">What-if only. The live thresholds are set by <code>npm run train</code> (best recall with ≤ 5% false alarms).</p>
      </section>
      <section>
        <div className="adm-kpis">
          <Kpi label="Recall" value={pct(m.recall)} tone={m.recall >= 0.8 ? "green" : "amber"} note="tampered listings caught (red)" />
          <Kpi label="False alarms" value={pct(m.fa)} tone={m.fa <= 0.05 ? "green" : "red"} note="clean listings flagged red" />
          <Kpi label="Precision" value={pct(m.precision)} note="red flags that are real" />
          <Kpi label="Amber on clean" value={pct(m.amber)} note="cautions on honest listings" />
        </div>
        <table className="adm-table adm-confusion">
          <caption>Holdout listings ({LAB.rows.length}): clean rows plus one simulated tampered copy of each</caption>
          <thead><tr><th></th><th>Flagged red</th><th>Not red</th></tr></thead>
          <tbody>
            <tr><th>Tampered</th><td className="is-good">{m.tp}</td><td className="is-bad">{m.fn}</td></tr>
            <tr><th>Clean</th><td className="is-bad">{m.fp}</td><td className="is-good">{m.tn}</td></tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}

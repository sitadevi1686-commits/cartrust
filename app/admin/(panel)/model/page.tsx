import { Notice, pct } from "../../../../src/components/admin/ui";
import { METRICS, MODEL } from "../../../../src/data/model";
import { fmtINR } from "../../../../src/lib/assess";

const NAMES: Record<string, string> = {
  year: "Model year", log_km: "Odometer (log)", km_per_year: "Km per year", owner_rank: "Number of owners", brand_te: "Brand",
  model_te: "Model", fuel: "Fuel", seller_type: "Seller type", transmission: "Transmission", engine_cc: "Engine CC", power_bhp: "Power (bhp)", seats: "Seats",
};

export default function ModelCard() {
  const m = METRICS, ev = m.eval, th = MODEL.thresholds;
  return (
    <>
      <header className="adm-head">
        <p className="adm-kicker">Model card</p>
        <h1>What the model knows, and doesn&apos;t.</h1>
      </header>
      <div className="adm-cols">
        <section className="adm-card">
          <h3>Data</h3>
          <dl className="adm-dl">
            <div><dt>Source</dt><dd>{m.source === "synthetic" ? "Synthetic stand-in (dev only)" : `CarDekho, ${m.file}`}</dd></div>
            <div><dt>Rows</dt><dd>{m.rows_raw} raw → {m.rows_clean} after cleaning</dd></div>
            <div><dt>Split</dt><dd>{m.rows_train} train / {m.rows_holdout} holdout</dd></div>
            <div><dt>Coverage</dt><dd>{m.brands} brands, {m.models} models</dd></div>
            <div><dt>Price level</dt><dd>{m.data_year} listings</dd></div>
            <div><dt>Trained</dt><dd>{new Date(m.trained_at).toLocaleString("en-IN")}</dd></div>
          </dl>
        </section>
        <section className="adm-card">
          <h3>Accuracy (holdout)</h3>
          {ev ? (
            <table className="adm-table">
              <thead><tr><th></th><th>Model</th><th>Baseline</th></tr></thead>
              <tbody>
                <tr><th>MAE</th><td>{fmtINR(ev.mae)}</td><td>{fmtINR(ev.baseline.mae)}</td></tr>
                <tr><th>MAPE</th><td>{pct(ev.mape)}</td><td>{pct(ev.baseline.mape)}</td></tr>
                <tr><th>Median APE</th><td>{pct(ev.median_ape)}</td><td></td></tr>
                <tr><th>Inside P10–P90</th><td>{pct(ev.p10_p90_coverage)}</td><td></td></tr>
                <tr><th>5-fold CV MAPE</th><td>{pct(m.cv_mape)}</td><td></td></tr>
              </tbody>
            </table>
          ) : <Notice tone="amber">Run <code>npm run train</code>.</Notice>}
          {ev && <p className="adm-muted">Baseline: {ev.baseline.name}.</p>}
        </section>
      </div>
      <div className="adm-cols">
        <section className="adm-card">
          <h3>Red-flag detector</h3>
          {ev && (
            <dl className="adm-dl">
              <div><dt>Recall</dt><dd>{pct(ev.tampering.recall)} of {ev.tampering.rows} simulated tampered listings</dd></div>
              <div><dt>False alarms</dt><dd>{pct(ev.tampering.false_alarm_rate)} of clean listings</dd></div>
              {Object.entries(ev.tampering.recall_by_kind).map(([k, v]) => <div key={k}><dt>{k} tampering</dt><dd>{pct(v as number)} caught</dd></div>)}
              {th && <div><dt>Thresholds</dt><dd>red when ≥ {pct(th.priceLow, 0)} under fair, or km/yr &lt; {pct(th.kmLow, 0)} of normal</dd></div>}
            </dl>
          )}
        </section>
        <section className="adm-card">
          <h3>What drives the price</h3>
          <ul className="adm-bars">
            {Object.entries(m.feature_importance).map(([k, v]) => (
              <li key={k}><span>{NAMES[k] ?? k}</span><i style={{ width: `${(v as number) * 100}%` }} /><b>{pct(v as number)}</b></li>
            ))}
          </ul>
        </section>
      </div>
      <section className="adm-card adm-prose">
        <h3>Method</h3>
        <p>Three gradient-boosted tree models (scikit-learn, quantile loss) predict the 10th, 50th and 90th percentile of log price from year, mileage, ownership, brand, model, fuel, transmission and engine specs. The 50th percentile is the fair price and 10th–90th the fair range. The trees are exported to JSON and run in TypeScript, with a parity test against scikit-learn.</p>
        <p>Flags come from rules on top of the model: the asking price&apos;s gap to the fair price, km per year against the median for the same model, impossible years and ownership oddities. Each flag cites its numbers and up to three comparable listings.</p>
        <h3>Known limits</h3>
        <ul>
          <li>Prices are at {m.data_year} market level; live checks price a car of the same age as if listed in {m.data_year}.</li>
          <li>Brands missing from the data (Lamborghini, McLaren, Porsche) get no fair price rather than a guess.</li>
          <li>Tampering recall is measured on simulated edits; the organizers&apos; tampering may differ.</li>
          <li>Maintenance cost is a brand-tier heuristic, as the data has no service records.</li>
        </ul>
      </section>
    </>
  );
}

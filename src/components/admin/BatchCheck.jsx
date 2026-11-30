"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { fmtINR, fmtKm } from "../../lib/assess";
import { toCsv } from "../../lib/csv";
import { Kpi, Notice, Verdict } from "./ui";

const TABS = [["all", "All"], ["red", "Red"], ["amber", "Amber"], ["green", "Green"], ["other", "No data / errors"]];
const SHOW = 200;

export default function BatchCheck({ dataYear }) {
  const [file, setFile] = useState(null); // { name, text }
  const [asOf, setAsOf] = useState(dataYear);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState("all");
  const now = new Date().getFullYear();

  const pick = async (f) => f && setFile({ name: f.name, text: await f.text() });
  const sample = async () => setFile({ name: "listings-sample.csv", text: await (await fetch("/sample/listings-sample.csv")).text() });

  const run = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    const res = await fetch("/api/admin/batch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csv: file.text, fileName: file.name, asOf }) });
    const body = await res.json().catch(() => ({ error: "Server error" }));
    setBusy(false);
    if (!res.ok) return setError(body.error);
    setResult(body);
    setTab(body.summary.red ? "red" : "all");
  };

  const rows = useMemo(() => {
    if (!result) return [];
    const order = { red: 0, amber: 1, green: 2 };
    const r = tab === "all" ? result.rows : result.rows.filter((x) => (tab === "other" ? !(x.verdict in order) : x.verdict === tab));
    return [...r].sort((a, b) => (order[a.verdict] ?? 3) - (order[b.verdict] ?? 3));
  }, [result, tab]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(result.rows)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: file.name.replace(/\.csv$/i, "") + "-scored.csv" }).click();
    URL.revokeObjectURL(url);
  };

  const s = result?.summary;
  return (
    <>
      <section className="adm-card adm-upload">
        <label className="adm-drop">
          <input type="file" accept=".csv,text/csv" onChange={(e) => pick(e.target.files?.[0])} />
          <strong>{file ? file.name : "Choose a CarDekho-format CSV"}</strong>
          <span>{file ? `${(file.text.length / 1024).toFixed(0)} KB · ${file.text.split("\n").length - 1} rows` : "Columns: name, year, selling_price, km_driven, fuel, seller_type, transmission, owner (engine, max_power, seats optional)"}</span>
        </label>
        <div className="adm-upload__side">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={sample}>Use the sample CSV</button>
          <label className="adm-field">
            <span>Prices are from</span>
            <select value={asOf} onChange={(e) => setAsOf(Number(e.target.value))}>
              <option value={dataYear}>{dataYear} (dataset listings)</option>
              <option value={now}>{now} (today's listings)</option>
            </select>
          </label>
          <button type="button" className="adm-btn" disabled={!file || busy} onClick={run}>{busy ? "Scoring…" : "Run reality check"}</button>
        </div>
      </section>
      {error && <Notice tone="red">{error}</Notice>}

      {result && (
        <>
          <div className="adm-kpis">
            <Kpi label="Rows" value={s.rows} />
            <Kpi label="Red" value={s.red} tone="red" note="likely tampered" />
            <Kpi label="Amber" value={s.amber} tone="amber" />
            <Kpi label="Green" value={s.green} tone="green" />
            <Kpi label="No data / errors" value={s.out_of_market + s.errors} />
          </div>
          {result.saved ? (
            <Notice tone="green">Saved as a batch. <Link href={`/admin/listings?batch=${result.batchId}`}>Open in Listings</Link> or work through the <Link href="/admin/review">review queue</Link>.</Notice>
          ) : (
            <Notice tone={result.saveError ? "red" : "info"}>{result.saveError ? `Scored, but saving failed: ${result.saveError}` : "Scored, not saved: Supabase isn't configured."}</Notice>
          )}
          <div className="adm-toolbar">
            <div className="adm-tabs" role="tablist">
              {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>)}
            </div>
            <button type="button" className="adm-btn adm-btn--ghost" onClick={download}>Download scored CSV</button>
          </div>
          <div className="adm-table-wrap" data-lenis-prevent>
            <table className="adm-table">
              <thead><tr><th>Verdict</th><th>Car</th><th>Year</th><th>Km</th><th>Asking</th><th>Fair range</th><th>Gap</th><th>Why</th></tr></thead>
              <tbody>
                {rows.slice(0, SHOW).map((r, i) => (
                  <tr key={i}>
                    <td><Verdict v={r.verdict} /></td>
                    <td>{r.name}</td>
                    <td>{r.year}</td>
                    <td>{fmtKm(Number(r.km_driven))}</td>
                    <td>{fmtINR(Number(r.selling_price))}</td>
                    <td>{r.fair_low ? `${fmtINR(r.fair_low)} – ${fmtINR(r.fair_high)}` : "–"}</td>
                    <td className={r.gap_pct < 0 ? "is-neg" : ""}>{r.gap_pct === "" ? "–" : `${r.gap_pct > 0 ? "+" : ""}${r.gap_pct}%`}</td>
                    <td className="adm-why">{r.reasons || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > SHOW && <p className="adm-muted">Showing {SHOW} of {rows.length}. The download has every row.</p>}
        </>
      )}
    </>
  );
}

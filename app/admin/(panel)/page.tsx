import Link from "next/link";
import { Kpi, Notice, pct, Verdict } from "../../../src/components/admin/ui";
import { METRICS } from "../../../src/data/model";
import { fmtINR } from "../../../src/lib/assess";
import { count, dbConfigured, rest } from "../../../src/lib/db";

export const dynamic = "force-dynamic";

async function loadDb() {
  if (!dbConfigured()) return { off: true as const };
  try {
    const [total, red, amber, green, fakes, alarms, batches, recent] = await Promise.all([
      count("listings"), count("listings", "verdict=eq.red"), count("listings", "verdict=eq.amber"), count("listings", "verdict=eq.green"),
      count("listings", "review=eq.confirmed_fake"), count("listings", "review=eq.false_alarm"),
      rest("batches?select=*&order=created_at.desc&limit=5"),
      rest("listings?select=id,name,year,selling_price,fair_price,gap_pct,flags&verdict=eq.red&order=id.desc&limit=6"),
    ]);
    return { total, red, amber, green, fakes, alarms, batches: batches.data, recent: recent.data };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export default async function Overview() {
  const ev = METRICS.eval;
  const db = await loadDb();
  return (
    <>
      <header className="adm-head">
        <p className="adm-kicker">Overview</p>
        <h1>Is the reality check working?</h1>
      </header>

      <h2 className="adm-h2">Model on the holdout set</h2>
      {ev ? (
        <div className="adm-kpis">
          <Kpi label="MAPE" value={pct(ev.mape)} note={`baseline ${pct(ev.baseline.mape)}`} tone={ev.mape < ev.baseline.mape ? "green" : "red"} />
          <Kpi label="MAE" value={fmtINR(ev.mae)} note={`baseline ${fmtINR(ev.baseline.mae)}`} />
          <Kpi label="Price inside fair range" value={pct(ev.p10_p90_coverage)} note="P10–P90, target 80%" />
          <Kpi label="Tampering recall" value={pct(ev.tampering.recall)} tone="green" note={`${pct(ev.tampering.false_alarm_rate)} false alarms`} />
        </div>
      ) : <Notice tone="amber">No evaluation yet: run <code>npm run train</code>.</Notice>}

      <h2 className="adm-h2">Scored listings</h2>
      {"off" in db ? (
        <Notice>Supabase isn't configured, so nothing is stored yet. Batch check still scores files. Add the keys from <code>.env.example</code> to <code>.env.local</code> to keep history.</Notice>
      ) : "error" in db ? (
        <Notice tone="red">Supabase error: {db.error}</Notice>
      ) : (
        <>
          <div className="adm-kpis">
            <Kpi label="Listings" value={db.total} />
            <Kpi label="Red" value={db.red} tone="red" />
            <Kpi label="Amber" value={db.amber} tone="amber" />
            <Kpi label="Green" value={db.green} tone="green" />
            <Kpi label="Reviewed precision" value={db.fakes + db.alarms ? pct(db.fakes / (db.fakes + db.alarms)) : "–"} note={`${db.fakes} fakes · ${db.alarms} false alarms`} />
          </div>
          {db.total > 0 && (
            <div className="adm-split" aria-hidden="true">
              {(["red", "amber", "green"] as const).map((v) => <span key={v} className={`adm-split--${v}`} style={{ flex: db[v] }} />)}
            </div>
          )}
          <div className="adm-cols">
            <section className="adm-card">
              <h3>Recent batches</h3>
              {db.batches.length ? (
                <ul className="adm-list">
                  {db.batches.map((b: any) => (
                    <li key={b.id}>
                      <Link href={`/admin/listings?batch=${b.id}`}>{b.file_name}</Link>
                      <span className="adm-muted">{new Date(b.created_at).toLocaleString("en-IN")} · {b.rows} rows · <b className="t-red">{b.red} red</b></span>
                    </li>
                  ))}
                </ul>
              ) : <p className="adm-muted">None yet. <Link href="/admin/batch">Run a batch check</Link>.</p>}
            </section>
            <section className="adm-card">
              <h3>Latest red flags</h3>
              {db.recent.length ? (
                <ul className="adm-list">
                  {db.recent.map((l: any) => (
                    <li key={l.id}>
                      <span><Verdict v="red" /> {l.name} ({l.year})</span>
                      <span className="adm-muted">{fmtINR(l.selling_price)} vs fair {fmtINR(l.fair_price)} · {l.flags.join(", ")}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="adm-muted">No red flags stored.</p>}
              <Link className="adm-btn adm-btn--ghost" href="/admin/review">Open review queue</Link>
            </section>
          </div>
        </>
      )}
    </>
  );
}

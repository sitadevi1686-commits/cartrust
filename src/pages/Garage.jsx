import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Wordmark } from "../components/Wordmark";
import { assess, fmtINR, fmtKm, PRICE_BAND, VERDICT } from "../lib/assess";
import { CARS } from "../data/cars";
import { LISTINGS } from "../data/listings";
import "../styles/garage.css";

const NOW = new Date().getFullYear();
const ROWS = LISTINGS.map((l) => ({ ...l, car_: CARS[l.car], r: assess(l, CARS[l.car]) }));
const FACETS = [
  { key: "verdict", label: "Verdict", get: (x) => x.r.verdict, show: (v) => VERDICT[v].label },
  { key: "seller_type", label: "Seller", get: (x) => x.seller_type },
  { key: "transmission", label: "Transmission", get: (x) => x.transmission },
  { key: "owner", label: "Owners", get: (x) => x.owner },
];
const EMPTY = { verdict: [], seller_type: [], transmission: [], owner: [] };
const countBy = (rows, get) => rows.reduce((m, x) => m.set(get(x), (m.get(get(x)) ?? 0) + 1), new Map());

export default function Garage() {
  const [params, setParams] = useSearchParams();
  const series = params.get("series") ?? "all";
  const checkId = params.get("check");
  const [picked, setPicked] = useState(EMPTY);
  const [menu, setMenu] = useState(false);

  const setParam = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: k === "series" }); };
  const toggle = (key, v) => setPicked((s) => ({ ...s, [key]: s[key].includes(v) ? s[key].filter((x) => x !== v) : [...s[key], v] }));

  const visible = useMemo(() => ROWS.filter((x) => (series === "all" || x.car === series)
    && FACETS.every((f) => !picked[f.key].length || picked[f.key].includes(f.get(x)))), [series, picked]);
  const groups = Object.keys(CARS).map((id) => [id, visible.filter((x) => x.car === id)]).filter(([, rows]) => rows.length);
  const seriesCounts = countBy(ROWS, (x) => x.car);
  const checked = ROWS.find((x) => x.id === checkId);

  return (
    <div className="gx">
      <header className="gx-bar">
        <button className="gx-bar__menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <span className="burger" aria-hidden="true"><i /><i /><i /></span> Menu
        </button>
        <Wordmark />
        <Link to="/#pit-wall" className="gx-bar__icon" aria-label="Run a quick check">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.6" /></svg>
        </Link>
        {menu && (
          <nav className="gx-menu" aria-label="Site">
            <Link to="/">Home</Link><Link to="/garage">Garage</Link><Link to="/#flags">Flag system</Link><Link to="/#method">Method</Link>
          </nav>
        )}
      </header>

      <main className="gx-main">
        <div className="gx-head">
          <div>
            <h1>Garage overview</h1>
            <p>Every listing, reality-checked</p>
          </div>
          <div className="gx-head__aside">
            <span>Found a car somewhere else?</span>
            <Link to="/#pit-wall" className="gbtn gbtn--dark">Run a quick check</Link>
          </div>
        </div>

        <div className="gx-layout">
          <aside className="gx-filters" aria-label="Filters">
            <fieldset className="gx-series">
              <legend>Model series</legend>
              {[["all", "All", ROWS.length], ...Object.entries(CARS).map(([id, c]) => [id, `${c.make} ${c.model.split(" ")[0]}`, seriesCounts.get(id)])].map(([id, label, n]) => (
                <label key={id} className={series === id ? "is-on" : ""}>
                  <input type="radio" name="series" checked={series === id} onChange={() => setParam("series", id === "all" ? null : id)} />
                  <span className="radio" aria-hidden="true" />
                  {label} <small>({n})</small>
                </label>
              ))}
            </fieldset>
            <p className="gx-filters__hint">Fair prices come from the trained model with a ±{Math.round(PRICE_BAND * 100)}% band. Flags are rule-based, each with a written reason.</p>
            {FACETS.map((f) => {
              const counts = countBy(ROWS, f.get);
              return (
                <details key={f.key} className="facet" open={f.key === "verdict"}>
                  <summary>{f.label}{picked[f.key].length > 0 && <b>{picked[f.key].length}</b>}</summary>
                  {[...counts.keys()].map((v) => (
                    <label key={v} className="check">
                      <input type="checkbox" checked={picked[f.key].includes(v)} onChange={() => toggle(f.key, v)} />
                      <span className="box" aria-hidden="true" />
                      {f.show ? f.show(v) : v} <small>({counts.get(v)})</small>
                    </label>
                  ))}
                </details>
              );
            })}
            <button className="gbtn gbtn--grey gx-reset" onClick={() => { setPicked(EMPTY); setParam("series", null); }}>Reset Filter</button>
          </aside>

          <section className="gx-results" aria-live="polite">
            {groups.length === 0 && <p className="gx-empty">No listings match these filters.</p>}
            {groups.map(([id, rows]) => (
              <div key={id} className="gx-group">
                <h2>{CARS[id].make} {CARS[id].model} <span>listings</span></h2>
                <div className="gx-grid">
                  {rows.map((x) => <ListingCard key={x.id} x={x} onCheck={() => setParam("check", x.id)} />)}
                </div>
              </div>
            ))}
          </section>
        </div>
      </main>

      {checked && <CheckDrawer x={checked} onClose={() => setParam("check", null)} />}
    </div>
  );
}

function ListingCard({ x, onCheck }) {
  const navigate = useNavigate();
  const { r } = x;
  return (
    <article className="card">
      <div className="card__img">
        <img src={`/thumbs/${x.id}-side.png`} alt={`Side view of the ${x.year} ${x.car_.make} ${x.car_.model}`} loading="lazy" />
      </div>
      <div className="card__body">
        <div className="card__title">
          <h3>{x.car_.model}</h3>
          <span className={`verdict verdict--${r.verdict}`}>{VERDICT[r.verdict].label}</span>
        </div>
        <p className="card__price">
          Asking <b>{fmtINR(x.selling_price)}</b>
          <span className="sep" aria-hidden="true" />
          Fair {fmtINR(r.fairLow)} – {fmtINR(r.fairHigh)}
          <button className="info" onClick={onCheck} aria-label="How this price is judged">i</button>
        </p>
        <ul className="chips">
          <li className="chip chip--dark">{x.year}</li>
          <li className="chip">{x.fuel}</li>
          <li className="chip">{x.transmission}</li>
          <li className="chip">{x.owner.replace(" & Above", "+")}</li>
          <li className="chip">{x.city}</li>
        </ul>
        <dl className="stats">
          <div><dd>{fmtKm(x.km_driven)}</dd><dt>Odometer</dt></div>
          <div><dd>{fmtKm(r.kmPerYear)}</dd><dt>Average per year</dt></div>
          <div><dd>{fmtINR(r.maintenance[0])}</dd><dt>Est. upkeep, next 12 months</dt></div>
        </dl>
        <p className="fine">
          {r.flags.length ? `${r.flags.length} flag${r.flags.length > 1 ? "s" : ""}: ${r.flags.map((f) => f.title.toLowerCase()).join(", ")}.` : "No flags raised. Price, mileage and ownership line up."}
          {" "}Gap to fair price: {r.gap > 0 ? "+" : ""}{Math.round(r.gap * 100)}%. Sold by {x.seller_type.toLowerCase()}.
        </p>
        <button className="link" onClick={onCheck}>Full reality check and running costs</button>
        <div className="card__ctas">
          <button className="gbtn gbtn--dark" onClick={onCheck}>Reality Check</button>
          <button className="gbtn gbtn--grey" onClick={() => navigate(`/showroom/${x.id}`)}>View in Showroom</button>
        </div>
      </div>
    </article>
  );
}

function CheckDrawer({ x, onClose }) {
  const { r } = x;
  const closeRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  const min = Math.min(x.selling_price, r.fairLow) * 0.8, max = Math.max(x.selling_price, r.fairHigh) * 1.15;
  const pos = (v) => `${((v - min) / (max - min)) * 100}%`;
  const peak = Math.max(...r.maintenance);

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <button className="drawer__scrim" aria-label="Close reality check" onClick={onClose} tabIndex={-1} />
      <div className={`drawer__panel drawer__panel--${r.verdict}`}>
        <div className="drawer__flagbar" />
        <header className="drawer__head">
          <div>
            <p className="drawer__kicker">Reality check · {x.city}</p>
            <h2 id="drawer-title">{x.year} {x.car_.make} {x.car_.model}</h2>
          </div>
          <button ref={closeRef} className="drawer__close" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="drawer__verdict">
          <strong>{VERDICT[r.verdict].label}</strong>
          <span>{VERDICT[r.verdict].short}</span>
        </div>

        <section>
          <h3>Price vs market</h3>
          <div className="pbar">
            <div className="pbar__band" style={{ left: pos(r.fairLow), width: `calc(${pos(r.fairHigh)} - ${pos(r.fairLow)})` }}><span>Fair range</span></div>
            <div className="pbar__ask" style={{ left: pos(x.selling_price) }}><span>Asking {fmtINR(x.selling_price)}</span></div>
          </div>
          <p className="drawer__note">
            Fair estimate {fmtINR(x.fair_price)} ({fmtINR(r.fairLow)} – {fmtINR(r.fairHigh)}). This listing is{" "}
            <b>{Math.abs(Math.round(r.gap * 100))}% {r.gap >= 0 ? "above" : "below"}</b> it.
          </p>
        </section>

        <section>
          <h3>Flags</h3>
          <ul className="dflags">
            {r.flags.length === 0 && <li className="is-green"><b>All clear.</b> Price, mileage and ownership line up for a {NOW - x.year}-year-old {x.car_.model}.</li>}
            {r.flags.map((f) => <li key={f.code} className={`is-${f.level}`}><b>{f.title}</b>{f.reason}</li>)}
          </ul>
        </section>

        <section>
          <h3>Running cost, next five years</h3>
          <ol className="mbars">
            {r.maintenance.map((v, i) => (
              <li key={i}>
                <span className="mbars__bar" style={{ height: `${(v / peak) * 100}%` }} />
                <b>{fmtINR(v)}</b>
                <small>{NOW + i}</small>
              </li>
            ))}
          </ol>
          <p className="drawer__note">Estimate grows with age and kilometres. Five-year total: <b>{fmtINR(r.maintenance.reduce((a, b) => a + b, 0))}</b>.</p>
        </section>

        <section>
          <h3>Listing data</h3>
          <dl className="spec">
            {[["Year", x.year], ["Kilometres", fmtKm(x.km_driven)], ["Fuel", x.fuel], ["Transmission", x.transmission], ["Owner", x.owner], ["Seller", x.seller_type]].map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>

        <div className="drawer__ctas">
          <button className="gbtn gbtn--dark" onClick={() => navigate(`/showroom/${x.id}`)}>View in Showroom</button>
          <button className="gbtn gbtn--grey" onClick={onClose}>Back to garage</button>
        </div>
      </div>
    </div>
  );
}

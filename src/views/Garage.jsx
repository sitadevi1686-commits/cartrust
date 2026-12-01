"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "../lib/navigation";
import { Wordmark } from "../components/Wordmark";
import { assess, fmtINR, fmtKm, PRICE_BAND, VERDICT } from "../lib/assess";
import { SERIES } from "../data/cars";
import { ALL_LISTINGS } from "../data/listings";
import "../styles/garage.css";

const NOW = new Date().getFullYear();
const ROWS = ALL_LISTINGS.map((l) => ({ ...l, car_: SERIES[l.car], r: assess(l, SERIES[l.car]),
  name: l.model ?? SERIES[l.car].model, img: l.image ?? `/thumbs/${l.id}-side.png` }));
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
  const picked = Object.fromEntries(FACETS.map(f=>[f.key,params.getAll(f.key)]));
  const [menu, setMenu] = useState(false);
  const [compare, setCompare] = useState([]); // up to 3 listing ids
  const toggleCompare = (id) => setCompare((c) => c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c);

  const setParam = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: k === "series" }); };
  const toggle = (key,v) => {const p=new URLSearchParams(params);const values=p.getAll(key);p.delete(key);(values.includes(v)?values.filter(x=>x!==v):[...values,v]).forEach(x=>p.append(key,x));setParams(p,{replace:true});};

  const visible = useMemo(() => ROWS.filter((x) => (series === "all" || x.car === series)
    && FACETS.every((f) => !picked[f.key].length || picked[f.key].includes(f.get(x)))), [series, picked]);
  const groups = Object.keys(SERIES).map((id) => [id, visible.filter((x) => x.car === id)]).filter(([, rows]) => rows.length);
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
              {[["all", "All", ROWS.length], ...Object.entries(SERIES).map(([id, c]) => [id, `${c.make} ${"short" in c ? c.short : c.model.split(" ")[0]}`, seriesCounts.get(id)])].map(([id, label, n]) => (
                <label key={id} className={series === id ? "is-on" : ""}>
                  <input type="radio" name="series" checked={series === id} onChange={() => setParam("series", id === "all" ? null : id)} />
                  <span className="radio" aria-hidden="true" />
                  {label} <small>({n})</small>
                </label>
              ))}
            </fieldset>
            <p className="gx-filters__hint">Demo fair prices are illustrative estimates with a ±{Math.round(PRICE_BAND * 100)}% band. Flags are rule-based, each with a written reason.</p>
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
            <button className="gbtn gbtn--grey gx-reset" onClick={() => { setParams(new URLSearchParams(),{replace:true}); }}>Reset Filter</button>
          </aside>

          <section className="gx-results" aria-live="polite">
            {groups.length === 0 && <p className="gx-empty">No listings match these filters.</p>}
            {groups.map(([id, rows]) => (
              <div key={id} className="gx-group">
                <h2>{SERIES[id].make} {SERIES[id].model} <span>listings</span></h2>
                <div className="gx-grid">
                  {rows.map((x) => <ListingCard key={x.id} x={x} onCheck={() => setParam("check", x.id)}
                    compared={compare.includes(x.id)} compareFull={compare.length >= 3} onCompare={() => toggleCompare(x.id)} />)}
                </div>
              </div>
            ))}
          </section>
        </div>
      </main>

      {compare.length > 0 && <CompareTray rows={compare.map((id) => ROWS.find((x) => x.id === id))} onRemove={toggleCompare} onClear={() => setCompare([])} />}
      {checked && <CheckDrawer x={checked} onClose={() => setParam("check", null)} />}
    </div>
  );
}

function ListingCard({ x, onCheck, compared, compareFull, onCompare }) {
  const navigate = useNavigate();
  const { r } = x;
  return (
    <article className="card">
      <div className="card__img">
        <Image width={1000} height={372} src={x.img} unoptimized={!!x.image} alt={`Side view of the ${x.year} ${x.car_.make} ${x.name}`} loading="lazy" />
      </div>
      <div className="card__body">
        <div className="card__title">
          <h3>{x.name}</h3>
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
          {" "}Gap to fair price: {Math.round(r.gap * 100) > 0 ? "+" : ""}{Math.round(r.gap * 100)}%. Sold by {x.seller_type.toLowerCase()}.
        </p>
        <button className="link" onClick={onCheck}>Full reality check and running costs</button>
        <div className="card__ctas">
          <button className="gbtn gbtn--dark" onClick={onCheck}>Check this car</button>
          {x.car_.photoOnly
            ? <button className="gbtn gbtn--grey" disabled title="Photo listing: no 3D model">Photos only</button>
            : <button className="gbtn gbtn--grey" onClick={() => navigate(`/showroom/${x.id}`)}>View in Showroom</button>}
        </div>
        <label className="check card__compare">
          <input type="checkbox" checked={compared} disabled={!compared && compareFull} onChange={onCompare} />
          <span className="box" aria-hidden="true" />
          Compare{!compared && compareFull ? " (max 3)" : ""}
        </label>
      </div>
    </article>
  );
}

function CompareTray({ rows, onRemove, onClear }) {
  const lines = [
    ["Verdict", (x) => <span className={`verdict verdict--${x.r.verdict}`}>{VERDICT[x.r.verdict].label}</span>],
    ["Asking", (x) => fmtINR(x.selling_price)],
    ["Gap to fair", (x) => `${Math.round(x.r.gap * 100) > 0 ? "+" : ""}${Math.round(x.r.gap * 100)}%`],
    ["Per year", (x) => fmtKm(x.r.kmPerYear)],
    ["Upkeep, next 12 months", (x) => fmtINR(x.r.maintenance[0])],
  ];
  return (
    <section className="tray" aria-label="Compare listings">
      <table>
        <thead>
          <tr>
            <th scope="col"><span>Compare</span><button className="link" onClick={onClear}>Clear</button></th>
            {rows.map((x) => (
              <th key={x.id} scope="col">
                <Image width={200} height={74} src={x.img} unoptimized={!!x.image} alt="" />
                <span>{x.year} {x.name}</span>
                <button className="tray__x" onClick={() => onRemove(x.id)} aria-label={`Remove ${x.year} ${x.name} from compare`}>✕</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map(([k, f]) => <tr key={k}><th scope="row">{k}</th>{rows.map((x) => <td key={x.id}>{f(x)}</td>)}</tr>)}
        </tbody>
      </table>
    </section>
  );
}

function CheckDrawer({ x, onClose }) {
  const { r } = x;
  const closeRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const previous=document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if(e.key==='Escape')onClose();
      if(e.key==='Tab'){
        const nodes=Array.from(document.querySelectorAll('.drawer__panel button,.drawer__panel a[href],.drawer__panel input')).filter(el=>!el.disabled);
        const first=nodes[0],last=nodes[nodes.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; previous?.focus(); };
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
            <h2 id="drawer-title">{x.year} {x.car_.make} {x.name}</h2>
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
            {r.flags.length === 0 && <li className="is-green"><b>All clear.</b> Price, mileage and ownership line up for a {NOW - x.year}-year-old {x.name}.</li>}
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
          {!x.car_.photoOnly && <button className="gbtn gbtn--dark" onClick={() => navigate(`/showroom/${x.id}`)}>View in Showroom</button>}
          <button className="gbtn gbtn--grey" onClick={onClose}>Back to garage</button>
        </div>
      </div>
    </div>
  );
}

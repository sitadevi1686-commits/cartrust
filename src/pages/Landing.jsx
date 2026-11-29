import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Wordmark } from "../components/Wordmark";
import { useReveal, useScrollProgress } from "../lib/hooks";
import { assess, demoFairPrice, fmtINR, fmtKm, VERDICT } from "../lib/assess";
import { CARS } from "../data/cars";
import { LISTINGS } from "../data/listings";
import "../styles/landing.css";

const QUESTIONS = [
  "Is the price fair?",
  "Is the odometer honest?",
  "How many hands has it passed through?",
  "What will it cost to keep?",
  "Is this listing even real?",
];

export default function Landing() {
  const root = useRef(null);
  const { hash } = useLocation();
  useReveal(root);
  useEffect(() => { if (hash) document.querySelector(hash)?.scrollIntoView(); }, [hash]); // router links don't scroll to #ids
  return (
    <div className="lp" ref={root}>
      <TopBar />
      <LightsIntro />
      <Lede />
      <FlagSystem />
      <PitWall />
      <Method />
      <GarageTeaser />
      <Footer />
    </div>
  );
}

function TopBar() {
  return (
    <header className="lp-bar">
      <Wordmark className="wordmark--on-red" />
      <nav aria-label="Primary">
        <a href="#problem">The problem</a>
        <a href="#flags">Flags</a>
        <a href="#pit-wall">Try it</a>
        <a href="#method">Method</a>
        <Link to="/garage" className="lp-bar__cta">Garage →</Link>
      </nav>
    </header>
  );
}

function LightsIntro() {
  const ref = useRef(null);
  const p = useScrollProgress(ref);
  const lit = Math.min(5, Math.floor(p / 0.1));
  const out = p >= 0.6;
  const drive = Math.min(1, Math.max(0, (p - 0.6) / 0.25));
  return (
    <section className={`lights ${out ? "is-out" : ""}`} ref={ref} aria-label="Introduction">
      <div className="lights__stage">
        <div className="lights__brush" aria-hidden="true" />
        <p className="lights__kicker">A used-car intelligence project</p>

        <div className="lights__gantry" role="img" aria-label={`${out ? 0 : lit} of 5 start lights on`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <div className={`pod ${!out && i < lit ? "is-on" : ""}`} key={i}>
              <span /><span /><span /><span />
            </div>
          ))}
        </div>

        <p className="lights__question" aria-live="polite">
          {lit === 0 ? "Every used car hides five questions." : QUESTIONS[lit - 1]}
        </p>

        <div className="lights__hero">
          <h1>
            <span>Lights out.</span>
            <span>Know the car</span>
            <span className="is-red">before you buy it.</span>
          </h1>
          <p>
            Reality Check prices every listing against a trained model, raises a flag on the ones that don’t add up,
            and forecasts what the car will cost to keep, each in plain language.
          </p>
          <div className="lights__ctas">
            <Link to="/garage" className="btn btn--red">Enter the garage</Link>
            <a href="#pit-wall" className="btn btn--ghost">Check a car now</a>
          </div>
        </div>
        <img className="lights__car" src="/thumbs/gallardo-side.png" alt="" style={{ "--drive": drive }} />
        <div className="lights__speed" style={{ "--drive": drive }} aria-hidden="true" />

        <div className="lights__hint" aria-hidden="true"><span>Scroll to start the lights</span><i /></div>
      </div>
    </section>
  );
}

const STRIP_CARS = [
  { id: "gallardo", lane: 22, speed: 1.0, label: "2011 Gallardo", tag: "green" },
  { id: "senna", lane: 50, speed: 1.35, label: "2020 Senna · 38% under", tag: "red" },
  { id: "gtr", lane: 78, speed: 0.8, label: "2016 GT-R · 26,800 km/yr", tag: "amber" },
];

function Lede() {
  const ref = useRef(null);
  const p = useScrollProgress(ref);
  return (
    <section className="lede" id="problem" ref={ref}>
      <div className="lede__text">
        <article>
          <h2 className="eyebrow-title" data-reveal>The problem</h2>
          <p className="dropcap" data-reveal>
            A first-time used-car buyer walks onto a lot with a budget and a hunch. The seller walks on with the car’s
            entire history. That gap, between what the listing says and what the car has actually lived through, is
            where most bad deals are made.
          </p>
          <p data-reveal>
            Buyers can’t verify a car’s past, judge its condition from photos, or guess what it will cost to run for the
            next five years. So they fall back on the asking price, which is the one number designed to be on the
            seller’s side.
          </p>
        </article>

        <article>
          <h2 className="eyebrow-title" data-reveal>Three blind spots</h2>
          <ol className="blind" data-reveal>
            <li><b>History</b><span>Odometers can be rolled back. Ownership changes can be glossed over.</span></li>
            <li><b>Condition</b><span>A price far below market usually has a reason the listing won’t mention.</span></li>
            <li><b>Future cost</b><span>Age and mileage decide what the car will drain from you every year after purchase.</span></li>
          </ol>
        </article>

        <article>
          <h2 className="eyebrow-title" data-reveal>What we built</h2>
          <p data-reveal>
            A price model trained on real used-car sales predicts what a listing <em>should</em> cost from its year,
            mileage, fuel, transmission and ownership. Every listing is then measured against that fair price and
            against simple, explainable rules: kilometres per year, owner count, distance from market. The result is a
            flag, a reason and a running-cost forecast for each car.
          </p>
          <aside className="pull" data-reveal>
            “The asking price is the seller’s opinion. The fair price is the market’s.”
          </aside>
        </article>
      </div>

      <div className="lede__strip" aria-hidden="true">
        <div className="strip">
          <div className="strip__curb" />
          <div className="strip__lanes" style={{ backgroundPositionY: `${p * 1600}px` }} />
          {STRIP_CARS.map((c) => (
            <div className="strip__car" key={c.id}
              style={{ left: `${c.lane}%`, transform: `translate(-50%, ${110 - p * 150 * c.speed}vh)` }}>
              <img src={`/thumbs/${c.id}-top.png`} alt="" />
              <span className={`strip__tag strip__tag--${c.tag}`}>{c.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FLAGS = [
  { key: "green", title: "Green flag", line: "Fair deal", body: "Asking price sits inside the model’s fair range. Mileage and ownership look normal for the age.", eg: "2017 GT-R NISMO · 1% over fair · 4,089 km/yr" },
  { key: "amber", title: "Yellow flag", line: "Proceed with caution", body: "Something is off but explainable: overpriced, very heavy use, or many previous owners. Negotiate, inspect.", eg: "2013 Gallardo · 14% over fair price" },
  { key: "red", title: "Red flag", line: "Stop and verify", body: "Too cheap to be true, or mileage that is physically implausible. Classic signs of a tampered or fraudulent listing.", eg: "2010 Gallardo · 263 km/yr over 16 years" },
];

function FlagSystem() {
  return (
    <section className="flags" id="flags">
      <div className="flags__head" data-reveal>
        <p className="kicker kicker--light">Race control</p>
        <h2>Three flags.<br />One glance.</h2>
        <p>Every listing in the garage gets exactly one flag, with the reasons written out, never a black-box score.</p>
      </div>
      <div className="flags__grid">
        {FLAGS.map((f, i) => (
          <article className={`flag flag--${f.key}`} key={f.key} data-reveal style={{ transitionDelay: `${i * 120}ms` }}>
            <div className="flag__cloth" aria-hidden="true"><span /></div>
            <h3>{f.title}</h3>
            <p className="flag__line">{f.line}</p>
            <p>{f.body}</p>
            <p className="flag__eg">{f.eg}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const OWNERS = ["First Owner", "Second Owner", "Third Owner", "Fourth & Above Owner"];
const NOW = new Date().getFullYear();

function PitWall() {
  const [carId, setCarId] = useState("gallardo");
  const [year, setYear] = useState(2012);
  const [km, setKm] = useState(30000);
  const [owner, setOwner] = useState(OWNERS[1]);
  const car = CARS[carId];
  const fair = useMemo(() => demoFairPrice(car, year, km), [car, year, km]);
  const [askPct, setAskPct] = useState(0); // asking price as % above/below fair
  const listing = { year, km_driven: km, owner, fair_price: fair, selling_price: fair * (1 + askPct / 100) };
  const r = assess(listing, car);
  const min = r.fairLow * 0.6, max = r.fairHigh * 1.4;
  const pos = (v) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`;

  return (
    <section className="pit" id="pit-wall">
      <div className="pit__head" data-reveal>
        <p className="kicker">Pit wall</p>
        <h2>Run a reality check.</h2>
        <p>Move the sliders and watch the rule engine react. Try a 15-year-old car with 5,000 km, or an asking price 30% under market.</p>
      </div>

      <div className="pit__grid" data-reveal>
        <form className="pit__controls" onSubmit={(e) => e.preventDefault()}>
          <fieldset className="seg">
            <legend>Model</legend>
            {Object.entries(CARS).map(([id, c]) => (
              <label key={id} className={carId === id ? "is-on" : ""}>
                <input type="radio" name="car" value={id} checked={carId === id} onChange={() => setCarId(id)} />
                {c.make} {c.model.split(" ")[0]}
              </label>
            ))}
          </fieldset>
          <Range label="Year" value={year} min={2008} max={NOW} step={1} onChange={setYear} out={year} />
          <Range label="Odometer" value={km} min={0} max={300000} step={500} onChange={setKm} out={fmtKm(km)} />
          <Range label="Asking vs fair" value={askPct} min={-50} max={40} step={1} onChange={setAskPct}
            out={`${askPct > 0 ? "+" : ""}${askPct}% · ${fmtINR(listing.selling_price)}`} />
          <label className="pit__select">
            <span>Ownership</span>
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              {OWNERS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        </form>

        <div className={`telemetry telemetry--${r.verdict}`} aria-live="polite">
          <div className="telemetry__top">
            <span className="mono">Verdict</span>
            <strong>{VERDICT[r.verdict].label}</strong>
            <span>{VERDICT[r.verdict].short}</span>
          </div>
          <div className="meter">
            <div className="meter__band" style={{ left: pos(r.fairLow), right: `calc(100% - ${pos(r.fairHigh)})` }} />
            <div className="meter__ask" style={{ left: pos(listing.selling_price) }}><span>Asking</span></div>
            <div className="meter__labels mono"><span>{fmtINR(min)}</span><span>Fair {fmtINR(r.fairLow)} – {fmtINR(r.fairHigh)}</span><span>{fmtINR(max)}</span></div>
          </div>
          <dl className="telemetry__stats">
            <div><dt>Usage</dt><dd>{fmtKm(r.kmPerYear)}<small>/yr</small></dd></div>
            <div><dt>Upkeep, next year</dt><dd>{fmtINR(r.maintenance[0])}</dd></div>
            <div><dt>Flags</dt><dd>{r.flags.length}</dd></div>
          </dl>
          <ul className="telemetry__flags">
            {r.flags.length === 0 && <li className="is-green"><b>All clear.</b> Price, mileage and ownership line up for a {NOW - year}-year-old {car.model}.</li>}
            {r.flags.map((f) => <li key={f.code} className={`is-${f.level}`}><b>{f.title}.</b> {f.reason}</li>)}
          </ul>
          <p className="telemetry__note mono">Preview: rules run live here; the fair price is a demo curve until the trained model API is connected.</p>
        </div>
      </div>
    </section>
  );
}

function Range({ label, out, onChange, ...props }) {
  return (
    <label className="range">
      <span className="range__top"><span>{label}</span><output className="mono">{out}</output></span>
      <input type="range" {...props} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

const LAPS = [
  { n: "01", t: "Clean & encode", d: "Normalise the used-car sales data. Encode brand, fuel, transmission and ownership." },
  { n: "02", t: "Train the price model", d: "Gradient-boosted trees learn fair price from year, mileage and spec. Trains in seconds." },
  { n: "03", t: "Measure the gap", d: "Compare each asking price with its predicted fair range. Far outliers get flagged." },
  { n: "04", t: "Apply the rules", d: "Kilometres per year, owner count and price gap: every check is a rule a buyer can read." },
  { n: "05", t: "Explain it", d: "Each flag ships with a sentence of reasoning and a five-year running-cost forecast." },
];

function Method() {
  return (
    <section className="method" id="method">
      <div className="method__head" data-reveal>
        <p className="kicker">Method</p>
        <h2>Five laps from raw listing to verdict.</h2>
      </div>
      <ol className="laps">
        {LAPS.map((l, i) => (
          <li key={l.n} data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
            <span className="laps__n">{l.n}</span>
            <h3>{l.t}</h3>
            <p>{l.d}</p>
          </li>
        ))}
      </ol>
      <div className="scored" data-reveal>
        <div><span className="mono">Scored on</span><strong>MAE / MAPE</strong><p>Price error on a hidden hold-out set of listings.</p></div>
        <div><span className="mono">Scored on</span><strong>Recall</strong><p>Share of planted, tampered listings the flags catch.</p></div>
      </div>
    </section>
  );
}

function GarageTeaser() {
  const counts = LISTINGS.reduce((acc, l) => ({ ...acc, [l.car]: (acc[l.car] ?? 0) + 1 }), {});
  return (
    <section className="teaser">
      <div className="teaser__head" data-reveal>
        <p className="kicker kicker--light">The garage is open</p>
        <h2>Nine listings. Three planted fakes. Can you spot them?</h2>
        <Link to="/garage" className="btn btn--red">Enter the garage →</Link>
      </div>
      <div className="teaser__row">
        {Object.entries(CARS).map(([id, c], i) => (
          <Link to={`/garage?series=${id}`} className="teaser__car" key={id} data-reveal style={{ transitionDelay: `${i * 120}ms` }}>
            <img src={`/thumbs/${id}-side.png`} alt={`${c.make} ${c.model}`} loading="lazy" />
            <span className="mono">{c.make}</span>
            <strong>{c.model}</strong>
            <em>{counts[id]} listings · view in 3D</em>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-foot">
      <div className="lp-foot__checker" aria-hidden="true" />
      <div className="lp-foot__inner">
        <Wordmark />
        <p>Built for first-time used-car buyers. Listings shown are demo data; prices are illustrative.</p>
        <p className="lp-foot__credits">
          3D models (CC BY 4.0):{" "}
          {Object.values(CARS).map((c, i) => (
            <span key={c.credit.href}>{i > 0 && " · "}<a href={c.credit.href} target="_blank" rel="noreferrer">{c.credit.title}</a> by {c.credit.author}</span>
          ))}. Studio scene adapted from FormDrive (MIT). Car makers are not affiliated with this project.
        </p>
      </div>
    </footer>
  );
}

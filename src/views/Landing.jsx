"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { Hero, NineListings, Inspection, Finish } from "../components/landing/Espn";
import { Link } from "../lib/navigation";
import { Wordmark } from "../components/Wordmark";
import { assess, DEFAULT_THRESHOLDS, fmtINR, fmtKm, VERDICT } from "../lib/assess";
import { CARS, SERIES } from "../data/cars";
import { ALL_LISTINGS, LISTINGS } from "../data/listings";
import "../styles/landing.css";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Landing() {
  return (
    <main className="lp">
      <TopBar />
      <ProgressRail />
      <VideoHero />
      <Hero />
      <NineListings />
      <StatBand />
      <Inspection />
      <FlagSystem />
      <PitWall />
      <Method />
      <GarageTeaser />
      <Finish />
      <Footer />
    </main>
  );
}

// Light text over the hero film, paper bar once the film has scrolled away.
function TopBar() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const hero = document.querySelector(".vh");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: "-60px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <header className={`lp-bar ${solid ? "is-solid" : ""}`}>
      <Wordmark className="wordmark--on-red" />
      <nav aria-label="Primary">
        <a href="#flags">Flags</a>
        <a href="#pit-wall">Try it</a>
        <a href="#method">Method</a>
        <Link to="/garage" className="lp-bar__cta">Garage →</Link>
      </nav>
    </header>
  );
}

// Thin reading-progress line with chapter marks, fixed to the right edge (desktop only).
const CHAPTERS = [["#listing", "Meet a listing"], ["#garage-run", "The garage"], ["#inspection", "Inspection"], ["#flags", "Flags"], ["#pit-wall", "Try it"], ["#method", "Method"]];
function ProgressRail() {
  const fill = useRef(null);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      fill.current?.style.setProperty("--p", String(max > 0 ? scrollY / max : 0));
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return (
    <nav className="rail" aria-label="Chapters">
      <span className="rail__track" aria-hidden="true"><span className="rail__fill" ref={fill} /></span>
      <ol>
        {CHAPTERS.map(([href, label], i) => (
          <li key={href}><a href={href} title={label}><span className="rail__n">{String(i + 1).padStart(2, "0")}</span><span className="rail__label">{label}</span></a></li>
        ))}
      </ol>
    </nav>
  );
}

// Floating renders around the headline (the reference's scattered photos), each with its own scroll speed.
const HERO_TILES = [
  { src: "/thumbs/gal-2011-mum-side.png", x: 6, y: 16, w: 17, speed: -60 },
  { src: "/espn/bg-3.jpg", x: 78, y: 10, w: 12, speed: -110 },
  { src: "/thumbs/sen-2020-gur-side.png", x: 74, y: 64, w: 19, speed: -40 },
  { src: "/espn/bg-7.jpg", x: 4, y: 70, w: 10, speed: -130 },
  { src: "/thumbs/gtr-2015-hyd-side.png", x: 38, y: 84, w: 15, speed: -80 },
];

function VideoHero() {
  const ref = useRef(null);
  const video = useRef(null);
  useEffect(() => {
    const v = video.current;
    let io;
    if (reduced()) v.pause(); // reduced motion: the poster frame only
    else {
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
      io.observe(v);
    }
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top top", end: "+=130%", scrub: 0.6, pin: true } });
      tl.fromTo(".vh__frame", { clipPath: "inset(0% 0% 0% 0% round 0px)" }, { clipPath: "inset(16% 24% 16% 24% round 18px)", ease: "none" }, 0)
        .to(".vh__line--a", { xPercent: -7, ease: "none" }, 0)
        .to(".vh__line--c", { xPercent: 7, ease: "none" }, 0)
        .to(".vh__foot", { opacity: 0, y: 40, ease: "none" }, 0)
        .fromTo(".vh__tile", { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, ease: "none", stagger: 0.04 }, 0.15);
      gsap.utils.toArray(".vh__tile").forEach((el) => tl.to(el, { y: Number(el.dataset.speed), ease: "none" }, 0));
    }, ref);
    return () => { io?.disconnect(); mm.revert(); };
  }, []);
  return (
    <section className="vh espn-pin" ref={ref} aria-label="CarTrust">
      <div className="vh__frame">
        <video ref={video} className="vh__video" autoPlay muted loop playsInline preload="metadata" poster="/video/hero-poster.jpg" aria-hidden="true">
          <source src="/video/hero-mobile.mp4" type="video/mp4" media="(max-width: 767px)" />
          <source src="/video/hero.mp4" type="video/mp4" />
        </video>
        <div className="vh__shade" aria-hidden="true" />
      </div>
      {HERO_TILES.map((t) => (
        <img key={t.src} src={t.src} alt="" aria-hidden="true" className="vh__tile" data-speed={t.speed}
          style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}vw` }} />
      ))}
      <h1 className="vh__title">
        <span className="vh__line vh__line--a">Know the car</span>
        <span className="vh__line vh__line--b"><em>before</em></span>
        <span className="vh__line vh__line--c">you buy it</span>
      </h1>
      <div className="vh__foot">
        <p>CarTrust prices every used-car listing against a fair range, flags the ones that don’t add up, and explains each flag in plain language.</p>
        <div className="vh__ctas">
          <Link to="/garage" className="btn btn--light">Enter the garage</Link>
          <a href="#pit-wall" className="btn btn--outline">Check a car now</a>
        </div>
      </div>
      <p className="vh__hint" aria-hidden="true">Scroll</p>
    </section>
  );
}

// Full-bleed still from the hero film, with the one number that matters.
const RED_SHARE = (() => {
  const reds = LISTINGS.filter((l) => assess(l, CARS[l.car]).verdict === "red").length;
  return { reds, total: LISTINGS.length };
})();
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

function StatBand() {
  const ref = useRef(null);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".stat__bg", { yPercent: -12 }, { yPercent: 12, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
    }, ref);
    return () => mm.revert();
  }, []);
  return (
    <section className="stat" ref={ref} aria-label="Key finding">
      <img src="/video/hero-poster.jpg" alt="" className="stat__bg" aria-hidden="true" />
      <p className="stat__text">
        In our demo garage, <em>{WORDS[RED_SHARE.reds] ?? RED_SHARE.reds} of {WORDS[RED_SHARE.total] ?? RED_SHARE.total} listings</em> hide a red flag that the photos never show.
      </p>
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
        <p className="kicker kicker--light">[04] Race control</p>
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

// Pit wall: the trained price model (via /api/check) + the same rule layer as the admin panel.
function useMarketModels() {
  const [models, setModels] = useState(null);
  useEffect(() => {
    fetch("/api/check").then((r) => r.json()).then((d) => setModels(d.models)).catch(() => setModels([]));
  }, []);
  return models;
}

function PitWall() {
  const models = useMarketModels();
  const [pick, setPick] = useState(0);
  const [year, setYear] = useState(2015);
  const [km, setKm] = useState(60000);
  const [owner, setOwner] = useState(OWNERS[0]);
  const [askPct, setAskPct] = useState(0); // asking price as % above/below fair
  const [ctx, setCtx] = useState(null);
  const [error, setError] = useState("");
  const car = models?.[pick];

  useEffect(() => {
    if (!car) return;
    const ac = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/check", { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: car.name, fuel: car.fuel, transmission: car.transmission, year, km_driven: km, owner, asOf: NOW }) })
        .then((r) => r.json()).then((d) => { setCtx(d.inMarket ? d : null); setError(d.inMarket ? "" : d.error ?? "No market data for this car"); })
        .catch((e) => e.name !== "AbortError" && setError("Price model unavailable"));
    }, 200);
    return () => { clearTimeout(t); ac.abort(); };
  }, [car, year, km, owner]);

  const fair = ctx?.prediction.p50;
  const listing = fair && { year, km_driven: km, owner, fair_price: fair, fair_low: ctx.prediction.p10, fair_high: ctx.prediction.p90, selling_price: fair * (1 + askPct / 100) };
  const r = listing && assess(listing, { typicalKmYear: ctx.typicalKmYear, maintenanceBase: ctx.maintenanceBase, newPrice: 0 }, NOW, { ...DEFAULT_THRESHOLDS, ...ctx.thresholds });
  const min = r ? Math.min(r.fairLow, listing.selling_price) * 0.85 : 0, max = r ? Math.max(r.fairHigh, listing.selling_price) * 1.1 : 1;
  const pos = (v) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`;

  return (
    <section className="pit" id="pit-wall">
      <div className="pit__head" data-reveal>
        <p className="kicker">[05] Try it</p>
        <h2>Run a reality check.</h2>
        <p>Pick a car and move the sliders: the trained price model and the flag rules react live. Try a 10-year-old car with 5,000 km, or an asking price 35% under market.</p>
      </div>

      <div className="pit__grid" data-reveal>
        <form className="pit__controls" onSubmit={(e) => e.preventDefault()}>
          <fieldset className="seg">
            <legend>Model</legend>
            {!models && <span className="mono">Loading market…</span>}
            {models?.map((c, i) => (
              <label key={c.model} className={pick === i ? "is-on" : ""}>
                <input type="radio" name="car" value={i} checked={pick === i} onChange={() => setPick(i)} />
                {c.model}
              </label>
            ))}
          </fieldset>
          <Range label="Year" value={year} min={2005} max={NOW} step={1} onChange={setYear} out={year} />
          <Range label="Odometer" value={km} min={0} max={250000} step={500} onChange={setKm} out={fmtKm(km)} />
          <Range label="Asking vs fair" value={askPct} min={-50} max={40} step={1} onChange={setAskPct}
            out={`${askPct > 0 ? "+" : ""}${askPct}%${listing ? ` · ${fmtINR(listing.selling_price)}` : ""}`} />
          <label className="pit__select">
            <span>Ownership</span>
            <select value={owner} onChange={(e) => setOwner(e.target.value)}>
              {OWNERS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        </form>

        {r ? (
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
            {ctx.comparables.length > 0 && (
              <p className="telemetry__note mono">Comparable listings: {ctx.comparables.map((c) => `${c.year} · ${fmtKm(c.km)} · ${fmtINR(c.price)}`).join("  /  ")}</p>
            )}
            <p className="telemetry__note mono">Fair range = P10–P90 of a gradient-boosted model trained on used-car listings, at {ctx.dataYear} price levels.</p>
          </div>
        ) : (
          <div className="telemetry" aria-live="polite"><p className="telemetry__note mono">{error || "Pricing…"}</p></div>
        )}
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
        <p className="kicker">[06] Method</p>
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
  const counts = ALL_LISTINGS.reduce((acc, l) => ({ ...acc, [l.car]: (acc[l.car] ?? 0) + 1 }), {});
  const all = ALL_LISTINGS.map((l) => assess(l, SERIES[l.car]));
  return (
    <section className="teaser">
      <div className="teaser__head" data-reveal>
        <p className="kicker kicker--light">The garage is open</p>
        <h2>{all.length} listings. {all.filter((r) => r.verdict === "red").length} red flags. Can you spot them?</h2>
        <Link to="/garage" className="btn btn--red">Enter the garage →</Link>
      </div>
      <div className="teaser__row">
        {Object.entries(CARS).map(([id, c], i) => (
          <Link to={`/garage?series=${id}`} className="teaser__car" key={id} data-reveal style={{ transitionDelay: `${i * 120}ms` }}>
            <Image width={1000} height={372} src={`/thumbs/${id}-side.png`} alt={`${c.make} ${c.model}`} loading="lazy" />
            <span className="mono">{c.make}</span>
            <strong>{c.model}</strong>
            <em>{counts[id]} listing{counts[id] === 1 ? "" : "s"} · view in 3D</em>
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
          3D models:{" "}
          {Object.values(CARS).map((c, i) => (
            <span key={c.credit.href}>{i > 0 && " · "}<a href={c.credit.href} target="_blank" rel="noreferrer">{c.credit.title}</a> by {c.credit.author} ({c.credit.license})</span>
          ))}. Studio scene adapted from FormDrive (MIT). Car makers are not affiliated with this project.
          {" "}Demo build for judges: F1 artwork and video from ESPN’s “History of F1 design” feature and model photos from porsche.com and the hero film footage (from YouTube) are used for illustration only; none of their owners is involved.
        </p>
      </div>
    </footer>
  );
}

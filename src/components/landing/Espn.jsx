"use client";
// Scenes rebuilt from the ESPN "History of F1 design" feature, retold for Reality Check.
// Assets in /public/espn come from the saved ESPN page: judges-only demo build, credited in the footer.
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Link } from "../../lib/navigation";
import { assess, fmtINR, fmtKm, VERDICT } from "../../lib/assess";
import { CARS } from "../../data/cars";
import { ALL_LISTINGS, LISTINGS } from "../../data/listings";
import dynamic from "next/dynamic";

const Bay = dynamic(() => import("../../three/InspectionBay"), { ssr: false }); // three.js loads only near this section
const HeroCar = dynamic(() => import("../../three/HeroPorsche"), { ssr: false });
const P996 = ALL_LISTINGS.find((l) => l.id === "p996-2000-blr");
const P996_R = assess(P996, CARS.p996);

const E = (f) => `/espn/${f}`;
const RUN = LISTINGS.map((l) => ({ ...l, car_: CARS[l.car], r: assess(l, CARS[l.car]) }));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Start-light loader (ESPN loader frames) ─────────────────────────── */
export function Loader() {
  const [step, setStep] = useState(0); // 1-4 lights on, 5 lights out, 6 gone
  useEffect(() => {
    if (reduced()) { setStep(6); return; }
    const ids = [1, 2, 3, 4, 5, 6].map((s) => setTimeout(() => setStep(s), s * 380 + (s >= 5 ? 300 : 0)));
    return () => ids.forEach(clearTimeout);
  }, []);
  if (step >= 6) return null;
  return (
    <div className={`es-loader ${step >= 5 ? "is-out" : ""}`} role="status" aria-label="Loading">
      <div className="es-loader__brush" aria-hidden="true" />
      <div className="es-loader__gantry" aria-hidden="true">
        <img src={E("loader-base.png")} alt="" />
        {[1, 2, 3, 4].map((n) => <img key={n} src={E(`loader-${n}.png`)} alt="" className={step >= n && step < 5 ? "is-on" : ""} />)}
      </div>
    </div>
  );
}

/* ── Hero: era-morph video → lead car, tyres, FIG 1 ──────────────────── */
const VIEWS = [["orbit", "360°"], ["side", "Side"], ["top", "Top"]];

export function Hero() {
  const ref = useRef(null);
  const [ended, setEnded] = useState(false);
  const [view, setView] = useState("orbit");
  const [auto, setAuto] = useState(true); // cycles views until the visitor picks one
  useEffect(() => {
    if (!auto || reduced()) return;
    const t = setInterval(() => setView((v) => VIEWS[(VIEWS.findIndex(([k]) => k === v) + 1) % VIEWS.length][0]), 6000);
    return () => clearInterval(t);
  }, [auto]);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top top", end: "+=110%", scrub: 0.6, pin: true } })
        .to(".es-hero__head", { yPercent: -60, opacity: 0, ease: "none" }, 0)
        .to(".es-hero__porsche", { xPercent: -24, scale: 0.84, ease: "none" }, 0)
        .to(".es-hero__caption, .es-hero__views", { opacity: 0, ease: "none" }, 0)
        .to(".es-hero__stage", { xPercent: -42, yPercent: 4, scale: 0.86, ease: "none" }, 0)
        .to(".es-hero__tire--front", { xPercent: -30, yPercent: 18, rotate: -18, ease: "none" }, 0)
        .to(".es-hero__tire--back", { xPercent: 26, yPercent: -10, rotate: 14, ease: "none" }, 0)
        .fromTo(".es-hero__intro", { opacity: 0, y: 60 }, { opacity: 1, y: 0, ease: "none" }, 0.35)
        .to(".es-hero__hint", { opacity: 0, ease: "none" }, 0);
    }, ref);
    return () => mm.revert();
  }, []);
  return (
    <section className="es-hero espn-pin" ref={ref} aria-label="Introduction">
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <filter id="es-neutral" colorInterpolationFilters="sRGB">
          {/* per-channel gain: video backdrop rgb(240,236,228) -> rgb(250,251,255) */}
          <feColorMatrix type="matrix" values="1.042 0 0 0 0  0 1.064 0 0 0  0 0 1.118 0 0  0 0 0 1 0" />
        </filter>
      </svg>
      <div className="es-hero__head">
        <span className="es-tag">Used-car reality check</span>
        <h1 className="es-serif">How to read<br />a used car</h1>
      </div>
      <div className="es-hero__porsche" aria-hidden="true"><HeroCar view={view} paint={P996.paint} /></div>
      <div className="es-hero__views" role="group" aria-label="Car view">
        {VIEWS.map(([k, label]) => (
          <button key={k} className={view === k ? "is-on" : ""} aria-pressed={view === k} onClick={() => { setAuto(false); setView(k); }}>{label}</button>
        ))}
      </div>
      <div className="es-hero__caption">
        <p><img src={E("fig-2.svg")} alt="Fig 2" />{P996.year} {CARS.p996.make} {CARS.p996.model} · {P996.city}</p>
        <dl>
          <div><dd>{fmtINR(P996.selling_price)}</dd><dt>Asking</dt></div>
          <div><dd>{fmtINR(P996_R.fairLow)} – {fmtINR(P996_R.fairHigh)}</dd><dt>Fair range</dt></div>
          <div><dd>{fmtKm(P996_R.kmPerYear)}</dd><dt>Per year</dt></div>
          <div><dd className={`es-verdict es-verdict--${P996_R.verdict}`}>{VERDICT[P996_R.verdict].label}</dd><dt>Verdict</dt></div>
        </dl>
      </div>
      {/* The F1 car plays its era-morph once, then laps the kerb like an RC car. */}
      <div className={`es-hero__stage ${ended ? "is-done" : ""}`} aria-hidden="true">
        <video className={ended ? "is-done" : ""} src={E("lead.mp4")} poster={E("lead-car.png")} muted playsInline autoPlay onEnded={() => setEnded(true)}
          // Pinning re-parents the section and browsers pause a <video> moved in the DOM; resume it.
          onPause={(e) => { if (!e.currentTarget.ended) e.currentTarget.play().catch(() => {}); }} />
        <img className={`es-hero__car ${ended ? "is-on" : ""}`} src={E("lead-car.png")} alt="" />
        <img className="es-hero__tire es-hero__tire--back" src={E("tire-back.png")} alt="" />
        <img className="es-hero__tire es-hero__tire--front" src={E("tire-front.png")} alt="" />
        <img className="es-hero__fig" src={E("fig-intro.svg")} alt="" />
      </div>
      <div className="es-hero__intro">
        <p>
          A used car arrives with an asking price, a few photos and a story told by the seller. Everything that
          decides whether it is a good buy, its real history, its condition, what it will cost next year, is left
          for the buyer to guess.
        </p>
        <p><b>Reality Check prices every listing against a fair range, raises a flag on the ones that don’t add up, and explains each one in plain language.</b></p>
        <div className="es-hero__ctas">
          <Link to="/garage" className="btn btn--red">Enter the garage</Link>
          <a href="#pit-wall" className="btn btn--ghost">Check a car now</a>
        </div>
      </div>
      <p className="es-hero__hint" aria-hidden="true">Scroll to continue</p>
      <div className="es-rumble" aria-hidden="true" />
    </section>
  );
}

/* ── Nine listings: pinned sideways timeline (ESPN champions carousel) ─ */
const NINE = [...RUN].sort((a, b) => a.year - b.year);

function GapChart({ x }) {
  const lo = Math.min(x.selling_price, x.r.fairLow) * 0.85, hi = Math.max(x.selling_price, x.r.fairHigh) * 1.1;
  const px = (v) => 20 + ((v - lo) / (hi - lo)) * 270;
  const c = { green: "#1f9d55", amber: "#c98a00", red: "#d5001c" }[x.r.verdict];
  return (
    <svg viewBox="0 0 310 100" className="es-chart" role="img" aria-label={`Asking ${fmtINR(x.selling_price)} against a fair range of ${fmtINR(x.r.fairLow)} to ${fmtINR(x.r.fairHigh)}`}>
      <text x="0" y="14" className="es-chart__title">ASKING VS FAIR PRICE</text>
      <line x1="20" x2="290" y1="58" y2="58" stroke="#b9ab9b" />
      <rect x={px(x.r.fairLow)} y="50" width={px(x.r.fairHigh) - px(x.r.fairLow)} height="16" fill="#b9ab9b" opacity=".55" />
      <line x1={px(x.fair_price)} x2={px(x.selling_price)} y1="58" y2="58" stroke={c} strokeWidth="2.5" />
      <circle cx={px(x.fair_price)} cy="58" r="5" fill="#f2ece6" stroke="#5c534a" strokeWidth="1.5" />
      <circle cx={px(x.selling_price)} cy="58" r="6" fill={c} />
      <text x={px(x.selling_price)} y="40" textAnchor="middle" fill={c} className="es-chart__val">{fmtINR(x.selling_price)}</text>
      <text x="20" y="92" className="es-chart__axis">FAIR {fmtINR(x.r.fairLow)} – {fmtINR(x.r.fairHigh)}</text>
      <text x="290" y="92" textAnchor="end" className="es-chart__axis">{x.r.gap > 0 ? "+" : ""}{Math.round(x.r.gap * 100)}%</text>
    </svg>
  );
}

export function NineListings() {
  const ref = useRef(null);
  const track = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const dist = () => track.current.scrollWidth - innerWidth;
      gsap.to(track.current, {
        x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: (s) => setActive(Math.round(s.progress * (NINE.length - 1))) },
      });
    }, ref);
    return () => mm.revert();
  }, []);
  return (
    <section className="es-nine espn-pin" ref={ref} aria-labelledby="nine-title">
      <ol className="es-years" aria-hidden="true">
        {NINE.map((x, i) => <li key={x.id} className={i === active ? "is-on" : ""}><span>{x.year}</span></li>)}
      </ol>
      <div className="es-nine__track" ref={track}>
        <div className="es-nine__intro">
          <img src={E("big-arrow.svg")} alt="" className="es-nine__arrow" />
          <span className="es-tag">The garage</span>
          <h2 id="nine-title" className="es-serif">Nine listings.<br />Three are fakes.</h2>
          <p>Scroll through every car in the demo garage, oldest first. Each one is priced against its fair range and checked for mileage and ownership red flags.</p>
        </div>
        {NINE.map((x, i) => (
          <article className={`es-slide es-slide--${x.r.verdict}`} key={x.id}>
            <h3 className="es-serif">{x.car_.make}<span className="es-tag">{x.car_.model} · {x.year}</span></h3>
            <div className="es-slide__art">
              <img src={E(`bg-${i + 1}.jpg`)} alt="" className="es-slide__bg" />
              <img src={`/thumbs/${x.id}-side.png`} alt={`${x.year} ${x.car_.make} ${x.car_.model}, ${x.city}`} className="es-slide__car" /> {/* no lazy: slides arrive via transform, which never triggers it */}
              {x.r.verdict === "red" && <span className="es-stamp">Red flag</span>}
            </div>
            <div className="es-slide__foot">
              <div>
                <img src={E(`fig-${i + 1}.svg`)} alt={`Fig ${i + 1}`} className="es-fig" />
                <GapChart x={x} />
              </div>
              <p>
                <b className={`es-verdict es-verdict--${x.r.verdict}`}>{VERDICT[x.r.verdict].label}.</b>{" "}
                {x.r.flags[0]?.reason ?? `Asking price sits inside the fair range, and ${fmtKm(x.r.kmPerYear)} a year is normal use for a ${x.car_.model}.`}
                {" "}<Link to={`/showroom/${x.id}`} className="es-link">See it in 3D →</Link>
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── Under the bonnet: engine sounds + listing-vs-reality part pairs ─── */
const ENGINES = [
  { k: "v12", label: "V12", line: "Flagship twelve-cylinder", upkeep: null },
  { k: "v10", label: "V10", line: "Lamborghini Gallardo", car: "gallardo" },
  { k: "v8", label: "V8", line: "McLaren Senna", car: "senna" },
  { k: "v6", label: "V6", line: "Nissan GT-R", car: "gtr" },
];
const avgUpkeep = (car) => { const rows = RUN.filter((x) => x.car === car); return rows.reduce((s, x) => s + x.r.maintenance[0], 0) / rows.length; };
const ODO = RUN.find((x) => x.r.flags.some((f) => f.code === "ODOMETER_SUSPECT"));
const PAIRS = [
  { k: "tires", title: "Tyres", a: "Listing", b: "Reality", text: `“Barely driven” can mean ${fmtKm(ODO.r.kmPerYear)} a year for ${Math.round(ODO.r.age)} years. Implausibly low mileage is the classic sign of a rolled-back odometer.` },
  { k: "floor", title: "Underneath", a: "Listing", b: "Reality", text: "Flood and accident damage hide under the car, not in the photos. A price far below the fair range is often the only clue." },
  { k: "fin", title: "Bodywork", a: "Listing", b: "Reality", text: "Every change of hands is a chance for a fault to be passed on. Three or more owners earns a yellow flag." },
];

export function UnderTheBonnet() {
  const [playing, setPlaying] = useState(null);
  const audio = useRef(null);
  useEffect(() => () => audio.current?.pause(), []);
  const play = (k) => {
    audio.current?.pause();
    if (playing === k) { setPlaying(null); return; }
    const a = new Audio(`/espn/sound/${k}.mp3`);
    a.onended = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
    audio.current = a;
    setPlaying(k);
  };
  return (
    <section className="es-bonnet" aria-labelledby="bonnet-title">
      <div className="es-bonnet__lanes" aria-hidden="true" />
      <div className="es-panel es-panel--engines">
        <h2 id="bonnet-title" className="es-kicker-title">Engines</h2>
        <p>More cylinders, more to maintain. The running-cost forecast starts from each model’s service bill and grows with age and kilometres. Tap an engine to hear it.</p>
        <ul className="es-engines">
          {ENGINES.map((e) => (
            <li key={e.k}>
              <img src={E(`engine-${e.k}.png`)} alt={`${e.label} engine`} loading="lazy" />
              <button className={`es-play ${playing === e.k ? "is-on" : ""}`} onClick={() => play(e.k)} aria-pressed={playing === e.k} aria-label={`Play ${e.label} engine sound`} />
              <span><b>{e.label}</b>{e.line}<em>{e.car ? `Upkeep ≈ ${fmtINR(avgUpkeep(e.car))}/yr` : "Most expensive to run"}</em></span>
            </li>
          ))}
        </ul>
      </div>
      {PAIRS.map((p) => (
        <div className="es-panel es-panel--pair" key={p.k}>
          <div className="es-pair">
            <figure><figcaption>{p.a}</figcaption><img src={E(`${p.k}-new.jpg`)} alt="" loading="lazy" /></figure>
            <figure><figcaption>{p.b}</figcaption><img src={E(`${p.k}-old.jpg`)} alt="" loading="lazy" /></figure>
          </div>
          <div>
            <h3 className="es-kicker-title">{p.title}</h3>
            <p>{p.text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ── What we check: ESPN 2026 aerial car with highlight overlays ────── */
const CHECKS = [
  { hl: "hl-tire.svg", title: "Mileage", text: "Kilometres per year against the norm for that model. Under a quarter of normal use is a red flag; over three times is yellow." },
  { hl: "hl-engine.svg", title: "Running cost", text: "A five-year maintenance forecast from the model’s base service cost, the car’s age and its kilometres." },
  { hl: "hl-fin.svg", title: "Ownership", text: "How many hands the car has passed through. Three or more owners raises a yellow flag." },
  { hl: "hl-width.svg", title: "Price gap", text: "The asking price against a fair range from the price model. More than 20% under is too good to be true." },
];

export function WhatWeCheck() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top top", end: `+=${CHECKS.length * 70}%`, pin: true, scrub: 0.5,
        onUpdate: (s) => setStep(Math.min(CHECKS.length - 1, Math.floor(s.progress * CHECKS.length))) } })
        .fromTo(".es-check__car", { xPercent: 8, scale: 0.94 }, { xPercent: 0, scale: 1, ease: "none" });
    }, ref);
    return () => mm.revert();
  }, []);
  return (
    <section className="es-check espn-pin" ref={ref} aria-labelledby="check-title">
      <div className="es-check__card">
        <span className="es-tag">What we check</span>
        <h2 id="check-title" className="es-serif">Four checks.<br />One verdict.</h2>
        <ol className="es-check__list">
          {CHECKS.map((c, i) => (
            <li key={c.title} className={i === step ? "is-on" : ""}>
              <button onClick={() => setStep(i)} aria-pressed={i === step}><b>{String(i + 1).padStart(2, "0")}</b>{c.title}</button>
              <p>{c.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="es-check__car" aria-hidden="true">
        <img src={E("aerial-bg.jpg")} alt="" />
        <img src={E("aerial.png")} alt="" />
        {CHECKS.map((c, i) => <img key={c.hl} src={E(c.hl)} alt="" className={`es-check__hl ${i === step ? "is-on" : ""}`} />)}
        <img src={E("fig-4.svg")} alt="" className="es-fig es-check__fig" />
      </div>
    </section>
  );
}

/* ── Finish line ─────────────────────────────────────────────────────── */
export function Finish() {
  return (
    <section className="es-finish" aria-labelledby="finish-title">
      <div className="es-finish__line" aria-hidden="true" />
      <div className="es-finish__body">
        <h2 id="finish-title" className="es-serif">The chequered flag</h2>
        <p>
          A used car is never just its asking price. Before any money changes hands, read what the listing doesn’t say:
          the fair range, the kilometres, the owners and the bills still to come.
        </p>
        <Link to="/garage" className="btn btn--red">Enter the garage →</Link>
      </div>
    </section>
  );
}

/* ── Inspection bay: the 1975 930 Turbo, scanned on scroll ───────────── */
const P930 = ALL_LISTINGS.find((l) => l.id === "p930-1977-mum");
const P930_R = assess(P930, CARS.p930);

const STEPS = ["Odometer", "Price", "Owners", "Running cost"]; // the checks the scan ticks off

export function Inspection() {
  const ref = useRef(null);
  const progress = useRef(0);
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "800px 0px" });
    io.observe(ref.current);
    const mm = gsap.matchMedia();
    mm.add({ motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" }, (ctx) => {
      if (ctx.conditions.reduce) { progress.current = 1; setStep(STEPS.length + 1); return; }
      gsap.to({}, { scrollTrigger: { trigger: ref.current, start: "top top", end: "+=260%", pin: true, scrub: true,
        onUpdate: (st) => { progress.current = st.progress; setStep(Math.floor(st.progress * (STEPS.length + 1) + 0.15)); } } });
    }, ref);
    return () => { io.disconnect(); mm.revert(); };
  }, []);

  const done = step > STEPS.length;
  return (
    <section className="es-bay espn-pin" ref={ref} aria-labelledby="bay-title">
      <div className="es-bay__copy">
        <span className="es-tag">Inspection bay</span>
        <h2 id="bay-title" className="es-serif">1975 Porsche<br />911 Turbo</h2>
        <p>The blueprint is what the listing claims. The paint is what Reality Check has verified. Scroll to run the scan.</p>
        <ol className="es-bay__steps">
          {STEPS.map((t, i) => <li key={t} className={i < step ? "is-on" : ""}><b>{String(i + 1).padStart(2, "0")}</b>{t}</li>)}
        </ol>
        <div className={`es-bay__verdict es-bay__verdict--${P930_R.verdict} ${done ? "is-on" : ""}`} aria-live="polite">
          <strong>{VERDICT[P930_R.verdict].label}</strong>
          <span>{P930_R.flags[0]?.title ?? "All checks pass"} · {P930.city} · {fmtINR(P930.selling_price)}</span>
          <Link to={`/showroom/${P930.id}`} className="btn btn--red">Open in the showroom →</Link>
        </div>
      </div>
      <div className="es-bay__stage" aria-hidden="true">
        {near && <Bay progress={progress} paint={P930.paint} />}
      </div>
      <p className="es-bay__credit">Model: {CARS.p930.credit.title} by {CARS.p930.credit.author} ({CARS.p930.credit.license})</p>
    </section>
  );
}

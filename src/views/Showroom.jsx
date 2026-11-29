"use client";
import { useReducedMotion } from "framer-motion";
import { EffectComposer, Bloom, Vignette, SMAA } from "@react-three/postprocessing";
import { Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "../lib/navigation";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html, MeshReflectorMaterial, OrbitControls, useProgress } from "@react-three/drei";
import { MathUtils, Vector3 } from "three";
import { CarModel, StudioEnvironment } from "../three/CarModel";
import { Wordmark } from "../components/Wordmark";
import { assess, fmtINR, fmtKm, VERDICT } from "../lib/assess";
import { CARS, PAINTS } from "../data/cars";
import { ALL_LISTINGS } from "../data/listings";

const LISTINGS = ALL_LISTINGS.filter((l) => CARS[l.car]); // only listings with a 3D model
import "../styles/showroom.css";

const VIEWS = {
  hero: { label: "Studio", pos: [6.2, 1.9, 6.6], target: [-0.35, 0.55, 0.35] }, // slight offset keeps the car clear of the title
  front: { label: "Front", pos: [0.01, 1.2, 7.4], target: [0, 0.55, 0] },
  side: { label: "Profile", pos: [7.6, 1.0, 0.01], target: [0, 0.55, 0] },
  rear: { label: "Rear", pos: [-3.6, 1.5, -6.4], target: [0, 0.6, 0] },
  top: { label: "Top", pos: [0.01, 9.5, 0.4], target: [0, 0, 0] },
  interior: { label: "Interior", pos: [0, 1.0, -0.25], target: [0, 0.92, 2] }, // driver's eye line, looking forward
};

export default function Showroom() {
  const reduced = useReducedMotion();
  const [hidden,setHidden]=useState(false);
  useEffect(()=>{const change=()=>setHidden(document.hidden);document.addEventListener("visibilitychange",change);return ()=>document.removeEventListener("visibilitychange",change);},[]);
  const { id } = useParams();
  const navigate = useNavigate();
  const index = Math.max(0, LISTINGS.findIndex((l) => l.id === id));
  const listing = LISTINGS[index];
  const car = CARS[listing.car];
  const r = assess(listing, car);
  const [paint, setPaint] = useState(listing.paint);
  const [view, setView] = useState("hero");
  const [spin, setSpin] = useState(true);
  const [inside, setInside] = useState(false); // survives user orbit so zoom limits don't eject the camera
  const [lights, setLights] = useState(false);
  const shot = useRef(false);
  const pick = (k) => { setView(k); setInside(k === "interior"); };

  useEffect(() => { setPaint(listing.paint); pick("hero"); }, [listing]);
  useEffect(() => { // warm the HTTP cache for neighbours without tripping the loading manager (and the loader overlay)
    [-1, 1].forEach((d) => fetch(CARS[LISTINGS[(index + d + LISTINGS.length) % LISTINGS.length].car].url).catch(() => {}));
  }, [index]);
  const go = (step) => navigate(`/showroom/${LISTINGS[(index + step + LISTINGS.length) % LISTINGS.length].id}`, { replace: true });

  return (
    <div className="sr">
      <Canvas frameloop={hidden?"never":"always"} shadows dpr={[1, 1.8]} camera={{ fov: 32, position: [14, 4, 14] }} gl={{ antialias: true }}>
        <color attach="background" args={["#010205"]} />
        <fog attach="fog" args={["#010205", 14, 34]} />
        <hemisphereLight args={["#ffffff", "#1a1a22", 0.35]} />
        <spotLight position={[0, 10, 2]} angle={0.5} penumbra={1} intensity={120} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0001} />
        <Suspense fallback={null}>
          <StudioEnvironment />
          <RollIn key={listing.id} reduced={reduced}>
            <CarModel id={listing.car} paint={paint} lights={lights} />
            {!inside && <Hotspots listing={listing} car={car} r={r} />}
          </RollIn>
          <ContactShadows position={[0, 0.005, 0]} opacity={0.85} scale={12} blur={2.4} far={2} />
        </Suspense>
        <Stage />
        <EffectComposer><Bloom intensity={0.25} luminanceThreshold={1}/><Vignette darkness={0.35}/><SMAA/></EffectComposer>
        <Rig reduced={reduced} view={view} inside={inside} spin={spin&&!reduced} onGrab={() => setView(null)} />
        <Snapshot request={shot} name={`${listing.id}-showroom.png`} />
      </Canvas>

      <Loader label={`${car.make} ${car.model}`} />

      <header className="sr-top">
        <Link to="/garage" className="sr-back"><span aria-hidden="true">←</span> Garage</Link>
        <Wordmark className="wordmark--light" />
        <span className="sr-count mono">{String(index + 1).padStart(2, "0")} / {String(LISTINGS.length).padStart(2, "0")}</span>
      </header>

      <div className="sr-title">
        <p className="mono">Showroom · {listing.city} · {listing.seller_type}</p>
        <h1><span>{listing.year} {car.make}</span>{car.model}</h1>
        <div className="sr-title__price">
          <div><small className="mono">Asking</small><strong>{fmtINR(listing.selling_price)}</strong></div>
          <div><small className="mono">Fair range</small><strong>{fmtINR(r.fairLow)} – {fmtINR(r.fairHigh)}</strong></div>
        </div>
      </div>

      <aside className={`sr-card sr-card--${r.verdict}`} aria-label="Reality check summary">
        <p className="mono">Reality check</p>
        <strong className="sr-card__verdict">{VERDICT[r.verdict].label}</strong>
        <span className="sr-card__short">{VERDICT[r.verdict].short}</span>
        <ul>
          {r.flags.length === 0 && <li className="is-green">No flags raised</li>}
          {r.flags.map((f) => <li key={f.code} className={`is-${f.level}`}>{f.title}</li>)}
        </ul>
        <dl>
          <div><dt>Odometer</dt><dd>{fmtKm(listing.km_driven)}</dd></div>
          <div><dt>Per year</dt><dd>{fmtKm(r.kmPerYear)}</dd></div>
          <div><dt>Upkeep / yr</dt><dd>{fmtINR(r.maintenance[0])}</dd></div>
          <div><dt>Owner</dt><dd>{listing.owner.replace(" Owner", "").replace(" & Above", "+")}</dd></div>
        </dl>
        <Link to={`/garage?check=${listing.id}`} className="sr-card__link">Read the full report →</Link>
      </aside>

      <div className="sr-dock" role="toolbar" aria-label="Showroom controls">
        {car.paint.length > 0 && <div className="sr-dock__group" role="radiogroup" aria-label="Paint">
          {PAINTS.map((p) => (
            <button key={p.hex} role="radio" aria-checked={paint === p.hex} aria-label={p.name} title={p.name}
              className={`swatch ${paint === p.hex ? "is-on" : ""}`} style={{ "--c": p.hex }} onClick={() => setPaint(p.hex)} />
          ))}
        </div>}
        {car.paint.length > 0 && <span className="sr-dock__rule" />}
        <div className="sr-dock__group">
          {Object.entries(VIEWS).map(([k, v]) => (
            <button key={k} className={`chipbtn ${view === k ? "is-on" : ""}`} aria-pressed={view === k} onClick={() => pick(k)}>{v.label}</button>
          ))}
        </div>
        <span className="sr-dock__rule" />
        <button className={`chipbtn ${spin ? "is-on" : ""}`} aria-pressed={spin} onClick={() => setSpin(!spin)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          Spin
        </button>
        <button className={`chipbtn ${lights ? "is-on" : ""}`} aria-pressed={lights} onClick={() => setLights(!lights)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6c5 0 8 2.5 8 6s-3 6-8 6zM3 9h4M3 12h4M3 15h4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          Lights
        </button>
        <button className="chipbtn" onClick={() => { shot.current = true; }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          Screenshot
        </button>
      </div>

      <nav className="sr-nav" aria-label="Other listings">
        <button onClick={() => go(-1)} aria-label="Previous listing">←</button>
        <button onClick={() => go(1)} aria-label="Next listing">→</button>
      </nav>

      <p className="sr-credit">Model: <a href={car.credit.href} target="_blank" rel="noreferrer">{car.credit.title}</a> by {car.credit.author}, {car.credit.license}</p>
    </div>
  );
}

function Stage() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <MeshReflectorMaterial blur={[400, 120]} resolution={1024} mixBlur={1} mixStrength={28} roughness={0.85} depthScale={1.1}
          minDepthThreshold={0.4} maxDepthThreshold={1.3} color="#0c0c0f" metalness={0.6} mirror={0} />
      </mesh>
      {/* neon rings, in the brand red and a cold blue */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[3.55, 3.6, 128]} />
        <meshBasicMaterial color="#ff3b1f" toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[3.85, 3.875, 128, 1, 0.4, Math.PI * 1.55]} />
        <meshBasicMaterial color="#4f7bff" toneMapped={false} />
      </mesh>
    </group>
  );
}

// Camera presets that ease into place; grabbing the car hands control back to the user.
// Pattern adapted from FormDrive's CameraRig (MIT).
function Rig({ view, inside, spin, onGrab, reduced }) {
  const controls = useRef();
  const camera = useThree((s) => s.camera);
  const goalPos = useRef(new Vector3(...VIEWS.hero.pos));
  const goalTarget = useRef(new Vector3(...VIEWS.hero.target));
  const moving = useRef(true);

  useEffect(() => {
    if (!view) return;
    goalPos.current.set(...VIEWS[view].pos);
    goalTarget.current.set(...VIEWS[view].target);
    moving.current = true;
  }, [view]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!moving.current || !c) return;
    if(reduced){camera.position.copy(goalPos.current);c.target.copy(goalTarget.current);c.update();moving.current=false;return;}
    camera.position.x = MathUtils.damp(camera.position.x, goalPos.current.x, 3.2, dt);
    camera.position.y = MathUtils.damp(camera.position.y, goalPos.current.y, 3.2, dt);
    camera.position.z = MathUtils.damp(camera.position.z, goalPos.current.z, 3.2, dt);
    c.target.lerp(goalTarget.current, 1 - Math.exp(-3.6 * dt));
    c.update();
    if (camera.position.distanceTo(goalPos.current) < 0.01) moving.current = false;
  });

  return (
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.06} enablePan={false}
      minDistance={inside ? 0.5 : 3.6} maxDistance={inside ? 3 : 13} maxPolarAngle={Math.PI * (inside ? 0.62 : 0.49)}
      autoRotate={spin && !inside && view !== "top"} autoRotateSpeed={0.6}
      onStart={() => { moving.current = false; onGrab(); }} />
  );
}

// New listings drive in from behind the stage.
function RollIn({ reduced, children }) {
  const g = useRef();
  useFrame((_, dt) => { if (g.current) g.current.position.z = MathUtils.damp(g.current.position.z, 0, 2.6, dt); });
  return <group ref={g} position-z={reduced ? 0 : -9}>{children}</group>;
}

// Glass tooltips anchored to the car, each tied to one part of the reality check.
function Hotspots({ listing, car, r }) {
  const [open, setOpen] = useState(null);
  const has = (...codes) => r.flags.find((f) => codes.includes(f.code));
  const spots = [
    { id: "odo", label: "Odometer", pos: [-0.35, 0.95, 0.55], flag: has("ODOMETER_SUSPECT", "HEAVY_USE"),
      text: `${fmtKm(listing.km_driven)} in ${Math.round(r.age)} years, ${fmtKm(r.kmPerYear)} a year (normal for this model: ${fmtKm(car.typicalKmYear)}).` },
    { id: "cockpit", label: "Price", pos: [0, 1.25, 0.1], flag: has("PRICE_TOO_LOW", "PRICE_HIGH"),
      text: `Asking ${fmtINR(listing.selling_price)} against a fair ${fmtINR(r.fairLow)} – ${fmtINR(r.fairHigh)}: ${Math.abs(Math.round(r.gap * 100))}% ${r.gap >= 0 ? "above" : "below"}.` },
    { id: "engine", label: "Service history", pos: car.engine === "rear" ? [0, 1.0, -1.35] : [0, 0.9, 1.6], flag: has("MANY_OWNERS"),
      text: `${listing.owner}, sold by ${listing.seller_type.toLowerCase()}. Ask for every service invoice.` },
    { id: "wheels", label: "Wheels & brakes", pos: [1.0, 0.4, 1.45], flag: null,
      text: `Wear parts scale with kilometres. Estimated upkeep: ${fmtINR(r.maintenance[0])} next year, ${fmtINR(r.maintenance.reduce((a, b) => a + b, 0))} over five.` },
  ];
  return spots.map((s) => (
    <Html key={s.id} position={s.pos} center zIndexRange={[20, 0]}>
      <div className={`hotspot ${s.flag ? `hotspot--${s.flag.level}` : ""} ${open === s.id ? "is-open" : ""}`}>
        <button className="hotspot__dot" aria-expanded={open === s.id} aria-label={s.label} onClick={() => setOpen(open === s.id ? null : s.id)} />
        {open === s.id && (
          <div className="hotspot__tip" role="tooltip">
            <b>{s.label}{s.flag ? ` · ${s.flag.title}` : ""}</b>
            <span>{s.text}</span>
          </div>
        )}
      </div>
    </Html>
  ));
}

// Reads the canvas right after the post-processing pass (priority 1) has drawn, so no preserveDrawingBuffer is needed.
function Snapshot({ request, name }) {
  const gl = useThree((s) => s.gl);
  useFrame(() => {
    if (!request.current) return;
    request.current = false;
    const a = document.createElement("a");
    a.href = gl.domElement.toDataURL("image/png");
    a.download = name;
    a.click();
  }, 2);
  return null;
}

function Loader({ label }) {
  const { progress, active } = useProgress();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (active) { setGone(false); return; }
    const t = setTimeout(() => setGone(true), 650);
    return () => clearTimeout(t);
  }, [active]);
  if (gone) return null;
  return (
    <div className={`sr-loader ${active ? "" : "is-done"}`} role="status" aria-live="polite">
      <div className="ring" style={{ "--p": progress / 100 }}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="ring__blue" cx="60" cy="60" r="50" pathLength="1" />
          <circle className="ring__red" cx="60" cy="60" r="38" pathLength="1" />
        </svg>
        <span className="mono">{Math.round(progress)}%</span>
      </div>
      <p className="mono">Rolling the {label} onto the stage</p>
    </div>
  );
}

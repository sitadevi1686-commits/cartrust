import { Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, MeshReflectorMaterial, OrbitControls, useProgress } from "@react-three/drei";
import { MathUtils, Vector3 } from "three";
import { CarModel, StudioEnvironment } from "../three/CarModel";
import { Wordmark } from "../components/Wordmark";
import { assess, fmtINR, fmtKm, VERDICT } from "../lib/assess";
import { CARS, PAINTS } from "../data/cars";
import { LISTINGS } from "../data/listings";
import "../styles/showroom.css";

const VIEWS = {
  hero: { label: "Studio", pos: [6.2, 1.9, 6.6], target: [-0.35, 0.55, 0.35] }, // slight offset keeps the car clear of the title
  front: { label: "Front", pos: [0.01, 1.2, 7.4], target: [0, 0.55, 0] },
  side: { label: "Profile", pos: [7.6, 1.0, 0.01], target: [0, 0.55, 0] },
  rear: { label: "Rear", pos: [-3.6, 1.5, -6.4], target: [0, 0.6, 0] },
  top: { label: "Top", pos: [0.01, 9.5, 0.4], target: [0, 0, 0] },
};

export default function Showroom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const index = Math.max(0, LISTINGS.findIndex((l) => l.id === id));
  const listing = LISTINGS[index];
  const car = CARS[listing.car];
  const r = assess(listing, car);
  const [paint, setPaint] = useState(listing.paint);
  const [view, setView] = useState("hero");
  const [spin, setSpin] = useState(true);

  useEffect(() => { setPaint(listing.paint); setView("hero"); }, [listing]);
  const go = (step) => navigate(`/showroom/${LISTINGS[(index + step + LISTINGS.length) % LISTINGS.length].id}`, { replace: true });

  return (
    <div className="sr">
      <Canvas shadows dpr={[1, 1.8]} camera={{ fov: 32, position: [14, 4, 14] }} gl={{ antialias: true }}>
        <color attach="background" args={["#060608"]} />
        <fog attach="fog" args={["#060608", 14, 34]} />
        <hemisphereLight args={["#ffffff", "#1a1a22", 0.35]} />
        <spotLight position={[0, 10, 2]} angle={0.5} penumbra={1} intensity={120} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0001} />
        <Suspense fallback={null}>
          <StudioEnvironment />
          <CarModel key={listing.car} id={listing.car} paint={paint} />
          <ContactShadows position={[0, 0.005, 0]} opacity={0.85} scale={12} blur={2.4} far={2} />
        </Suspense>
        <Stage />
        <Rig view={view} spin={spin} onGrab={() => setView(null)} />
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
        <div className="sr-dock__group" role="radiogroup" aria-label="Paint">
          {PAINTS.map((p) => (
            <button key={p.hex} role="radio" aria-checked={paint === p.hex} aria-label={p.name} title={p.name}
              className={`swatch ${paint === p.hex ? "is-on" : ""}`} style={{ "--c": p.hex }} onClick={() => setPaint(p.hex)} />
          ))}
        </div>
        <span className="sr-dock__rule" />
        <div className="sr-dock__group">
          {Object.entries(VIEWS).map(([k, v]) => (
            <button key={k} className={`chipbtn ${view === k ? "is-on" : ""}`} aria-pressed={view === k} onClick={() => setView(k)}>{v.label}</button>
          ))}
        </div>
        <span className="sr-dock__rule" />
        <button className={`chipbtn ${spin ? "is-on" : ""}`} aria-pressed={spin} onClick={() => setSpin(!spin)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          Spin
        </button>
      </div>

      <nav className="sr-nav" aria-label="Other listings">
        <button onClick={() => go(-1)} aria-label="Previous listing">←</button>
        <button onClick={() => go(1)} aria-label="Next listing">→</button>
      </nav>

      <p className="sr-credit">Model: <a href={car.credit.href} target="_blank" rel="noreferrer">{car.credit.title}</a> by {car.credit.author}, CC BY 4.0</p>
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
function Rig({ view, spin, onGrab }) {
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
    camera.position.x = MathUtils.damp(camera.position.x, goalPos.current.x, 3.2, dt);
    camera.position.y = MathUtils.damp(camera.position.y, goalPos.current.y, 3.2, dt);
    camera.position.z = MathUtils.damp(camera.position.z, goalPos.current.z, 3.2, dt);
    c.target.lerp(goalTarget.current, 1 - Math.exp(-3.6 * dt));
    c.update();
    if (camera.position.distanceTo(goalPos.current) < 0.01) moving.current = false;
  });

  return (
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.06} enablePan={false}
      minDistance={3.6} maxDistance={13} maxPolarAngle={Math.PI * 0.49}
      autoRotate={spin && view !== "top"} autoRotateSpeed={0.6}
      onStart={() => { moving.current = false; onGrab(); }} />
  );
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

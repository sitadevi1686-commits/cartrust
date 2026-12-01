"use client";
// Landing hero: a red 996 Carrera that switches between a 360° turntable, a side profile and a top view.
import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { MathUtils, Vector3 } from "three";
import { CarModel, StudioEnvironment } from "./CarModel";

const STILL = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const CAM = { front: [0, 0.7, 7.4], orbit: [0, 1.8, 10.6], side: [0, 0.8, 11.4], top: [0, 15, 0.01] }; // far enough that the whole car fits its panel
const LOOK = { front: [0, 0.5, 0], orbit: [0, 0.6, 0], side: [0, 0.6, 0], top: [0, 0, 0] };
const YAW = { front: 0, side: -Math.PI / 2, top: -Math.PI / 2 }; // front: nose at the camera; side/top: nose left

export default function HeroPorsche({ paint = "#c8261b", view = "front" }) {
  return (
    <Canvas dpr={[1, 1.8]} camera={{ fov: 24, position: CAM.orbit }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 8, 5]} intensity={1.4} />
      <Suspense fallback={null}>
        <StudioEnvironment accent="#1a44ea" />
        <Turntable view={view}><CarModel id="p996" paint={paint} /></Turntable>
        <ContactShadows position={[0, 0.002, 0]} opacity={0.5} scale={10} blur={2.4} far={2} color="#1a1b20" />
      </Suspense>
      <Rig view={view} />
    </Canvas>
  );
}

// Spins in 360° mode; otherwise eases to the nearest equivalent of that view's heading.
function Turntable({ view, children }) {
  const g = useRef();
  useFrame((_, dt) => {
    const r = g.current.rotation;
    if (view === "orbit") { if (!STILL) r.y += dt * 0.22; return; }
    const target = YAW[view] + Math.PI * 2 * Math.round((r.y - YAW[view]) / (Math.PI * 2));
    r.y = STILL ? target : MathUtils.damp(r.y, target, 3, dt);
  });
  return <group ref={g}>{children}</group>;
}

function Rig({ view }) {
  const goal = useRef(new Vector3());
  const look = useRef(new Vector3(...LOOK.orbit));
  useFrame(({ camera, pointer }, dt) => {
    const [x, y, z] = CAM[view];
    const sway = view === "orbit" ? 1 : view === "front" ? 0.35 : 0; // pointer parallax on the turntable, a touch on front
    goal.current.set(x + pointer.x * 1.4 * sway, y + pointer.y * 0.5 * sway, z);
    const k = STILL ? 1 : 1 - Math.exp(-2.6 * dt);
    camera.position.lerp(goal.current, k);
    look.current.lerp(new Vector3(...LOOK[view]), k);
    camera.lookAt(look.current);
  });
  return null;
}

"use client";
// Landing-page scan of the 1975 930 Turbo: a blueprint wireframe (the listing's story) turns into the
// painted car (what was verified) as a scanner beam sweeps nose to tail. Driven by scroll via `progress`.
import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html } from "@react-three/drei";
import { MathUtils, MeshBasicMaterial, Plane, Vector3 } from "three";
import { CarModel, StudioEnvironment } from "./CarModel";

const HALF = 2.5; // a little over half the 4.6 m normalised length

export default function InspectionBay({ progress, callouts, step, paint }) {
  return (
    <Canvas dpr={[1, 1.8]} camera={{ fov: 28, position: [6, 2, 8] }} gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; }}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 8, 4]} intensity={1.5} />
      <Suspense fallback={null}>
        <StudioEnvironment />
        <Scanned progress={progress} paint={paint} />
        <ContactShadows position={[0, 0.002, 0]} opacity={0.4} scale={11} blur={2.6} far={2} color="#5c4a3a" />
        {callouts.map((c, i) => (
          <Html key={c.id} position={c.pos} zIndexRange={[5, 0]}>
            <div className={`es-callout es-callout--${c.level} ${c.side === "left" ? "es-callout--left" : ""} ${i < step ? "is-on" : ""}`}>
              <i aria-hidden="true" />
              <b>{c.title}</b>
              <span>{c.text}</span>
            </div>
          </Html>
        ))}
      </Suspense>
      <Orbit progress={progress} />
    </Canvas>
  );
}

function Scanned({ progress, paint }) {
  const solid = useRef();
  const wire = useRef();
  const beam = useRef();
  // Solid keeps z >= s (already scanned, nose first); wireframe keeps z <= s.
  const keepSolid = useMemo(() => new Plane(new Vector3(0, 0, 1), -HALF), []);
  const keepWire = useMemo(() => new Plane(new Vector3(0, 0, -1), HALF), []);
  const wireMat = useMemo(() => new MeshBasicMaterial({ color: "#85776a", wireframe: true, transparent: true, opacity: 0.3, clippingPlanes: [keepWire] }), [keepWire]);

  useLayoutEffect(() => {
    solid.current.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.clippingPlanes = [keepSolid]; });
    });
    wire.current.traverse((o) => { if (o.isMesh) { o.material = wireMat; o.castShadow = false; } });
  }, [keepSolid, wireMat]);

  useFrame(() => {
    const p = progress.current;
    const s = MathUtils.lerp(HALF, -HALF, MathUtils.clamp(p / 0.9, 0, 1));
    keepSolid.constant = -s;
    keepWire.constant = s;
    beam.current.position.z = s;
    beam.current.visible = s < HALF - 0.05 && s > -HALF + 0.05;
  });

  return (
    <>
      <group ref={solid}><CarModel id="p930" paint={paint} /></group>
      <group ref={wire}><CarModel id="p930" /></group>
      <group ref={beam}>
        <mesh position-y={0.7}>
          <planeGeometry args={[2.6, 1.6]} />
          <meshBasicMaterial color="#ff3b1f" transparent opacity={0.12} toneMapped={false} depthWrite={false} side={2} />
        </mesh>
        <mesh position-y={0.7} rotation-y={Math.PI / 2}>
          <boxGeometry args={[0.012, 1.6, 0.012]} />
          <meshBasicMaterial color="#ff3b1f" toneMapped={false} />
        </mesh>
        <mesh position-y={0.005} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[2.8, 0.02]} />
          <meshBasicMaterial color="#ff3b1f" toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

// Camera circles the car as the scan progresses.
function Orbit({ progress }) {
  const camera = useThree((s) => s.camera);
  const goal = useMemo(() => new Vector3(), []);
  useFrame((_, dt) => {
    const a = MathUtils.lerp(0.95, -0.65, progress.current);
    goal.set(Math.sin(a) * 8.6, 1.9 + progress.current * 0.6, Math.cos(a) * 8.6);
    camera.position.x = MathUtils.damp(camera.position.x, goal.x, 4, dt);
    camera.position.y = MathUtils.damp(camera.position.y, goal.y, 4, dt);
    camera.position.z = MathUtils.damp(camera.position.z, goal.z, 4, dt);
    camera.lookAt(0, 0.55, 0);
  });
  return null;
}

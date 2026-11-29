"use client";
// Dev-only tool (route /thumbs): renders side + top PNGs of every car into public/thumbs.
import { Suspense, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { CarModel, StudioEnvironment } from "../three/CarModel";
import { CARS } from "../data/cars";
import { ALL_LISTINGS } from "../data/listings";

const DEFAULT_PAINT = { gallardo: "#e9b31b", gtr: "#e9e7e1", senna: "#c8261b", p930: "#c8261b", p996: "#6c7075" };
// One side + top shot per model (landing page) and one side shot per listing in its own paint (garage cards).
const JOBS = [
  ...Object.keys(CARS).flatMap((car) => ["side", "top"].map((view) => ({ name: `${car}-${view}`, car, view, paint: DEFAULT_PAINT[car] }))),
  ...ALL_LISTINGS.filter((l) => CARS[l.car]).map((l) => ({ name: `${l.id}-side`, car: l.car, view: "side", paint: l.paint })),
];
const SIZE = { side: [1000, 372], top: [400, 846] };

function Capture({ job, onDone }) {
  const gl = useThree((s) => s.gl);
  let frames = 0;
  useFrame(() => {
    if (++frames !== 12) return;
    gl.domElement.toBlob(async (blob) => {
      await fetch(`/api/save-thumb?name=${job.name}`, { method: "POST", body: blob });
      onDone();
    }, "image/png");
  });
  return null;
}

export default function Thumbs() {
  const [i, setI] = useState(0);
  const [only] = useState(() => new URLSearchParams(location.search).get("only")?.split(","));
  const jobs = only ? JOBS.filter((j) => only.some((o) => j.name.startsWith(o))) : JOBS;
  const job = jobs[i];
  if (!job) return <p style={{ padding: 40, fontFamily: "monospace" }} id="thumbs-done">All {jobs.length} thumbnails saved to public/thumbs.</p>;
  const [w, h] = SIZE[job.view];
  const side = job.view === "side";
  return (
    <div style={{ width: w, height: h, background: "repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0/20px 20px" }}>
      <p style={{ position: "fixed", right: 10, top: 10, fontFamily: "monospace" }}>{i + 1}/{jobs.length} {job.name}</p>
      <Canvas key={i} gl={{ preserveDrawingBuffer: true, alpha: true, antialias: true }} dpr={1} shadows>
        <OrthographicCamera makeDefault zoom={side ? 204 : 173} near={0.1} far={50}
          position={side ? [10, 0.62, 0] : [0, 10, 0]} up={side ? [0, 1, 0] : [0, 0, 1]} onUpdate={(c) => c.lookAt(0, side ? 0.62 : 0, 0)} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 8, 3]} intensity={1.6} />
        <Suspense fallback={null}>
          <StudioEnvironment />
          <CarModel id={job.car} paint={job.paint} />
          <Capture job={job} onDone={() => setI(i + 1)} />
        </Suspense>
      </Canvas>
    </div>
  );
}

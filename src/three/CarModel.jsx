import { useLayoutEffect, useMemo } from "react";
import { useGLTF, Environment, Lightformer } from "@react-three/drei";
import { Box3, Color, Group, Vector3 } from "three";
import { CARS } from "../data/cars";

// Loads a car, faces it down +z, scales it to `length` metres-ish and parks it on y=0 at the origin.
export function CarModel({ id, paint, length = 4.6, ...props }) {
  const car = CARS[id];
  const { scene } = useGLTF(car.url);

  const { root, paints } = useMemo(() => {
    const s = scene.clone(true);
    const paints = [];
    s.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        const c = m.clone();
        c.envMapIntensity = 1.6;
        if (car.paint.includes(m.name)) {
          // One consistent clear-coated finish; the GT-R's converted material ships ior 1000 (a mirror).
          Object.assign(c, { metalness: 0.45, roughness: 0.32, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.04 });
          paints.push(c);
        }
        return c;
      });
      o.material = Array.isArray(o.material) ? mats : mats[0];
    });
    const turn = new Group();
    turn.add(s);
    const box = new Box3().setFromObject(turn);
    const size = box.getSize(new Vector3());
    if (size.x > size.z) turn.rotation.y = Math.PI / 2;
    if (car.flip) turn.rotation.y += Math.PI;
    turn.updateMatrixWorld(true);
    box.setFromObject(turn).getSize(size);
    turn.scale.setScalar(length / size.z);
    turn.updateMatrixWorld(true);
    box.setFromObject(turn);
    const c = box.getCenter(new Vector3());
    turn.position.set(-c.x, -box.min.y, -c.z);
    const root = new Group();
    root.add(turn);
    return { root, paints };
  }, [scene, car, length]);

  useLayoutEffect(() => {
    if (paint) paints.forEach((m) => m.color.copy(new Color(paint)));
  }, [paint, paints]);

  return <primitive object={root} {...props} />;
}

// Studio reflections built from lightformers, so the scene needs no HDR download.
export function StudioEnvironment({ accent = "#DF4125" }) {
  return (
    <Environment resolution={512} frames={1}>
      <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 1, 1]} />
      <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 5, -3]} scale={[10, 1, 1]} />
      <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 5, 3]} scale={[10, 1, 1]} />
      <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 5, 9]} scale={[10, 1, 1]} />
      <Lightformer intensity={1.4} rotation-y={Math.PI / 2} position={[-12, 1, 0]} scale={[20, 2, 1]} />
      <Lightformer intensity={1.4} rotation-y={-Math.PI / 2} position={[12, 1, 0]} scale={[20, 2, 1]} />
      <Lightformer form="ring" color={accent} intensity={6} scale={4} position={[-6, 3, 10]} onUpdate={(self) => self.lookAt(0, 0, 0)} />
      <Lightformer form="ring" color="#3b6cff" intensity={4} scale={4} position={[8, 2, -10]} onUpdate={(self) => self.lookAt(0, 0, 0)} />
    </Environment>
  );
}

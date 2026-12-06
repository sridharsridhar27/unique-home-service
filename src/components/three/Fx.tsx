"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import * as THREE from "three";
import { C } from "./palette";

/**
 * Smoothly eases a 0 → 1 "activity" value towards `on` every frame.
 * Read `level.current` inside your own useFrame.
 */
export function useLevel(on: boolean, speed = 4): RefObject<number> {
  const level = useRef(0);
  useFrame((_, delta) => {
    level.current = THREE.MathUtils.damp(level.current, on ? 1 : 0, speed, Math.min(delta, 0.05));
  });
  return level;
}

/** Simple deterministic hash → 0..1 (keeps render pure) */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const dummy = new THREE.Object3D();

/**
 * A stream of small particles following `path(k, i)` where k goes 0 → 1 over `life` seconds.
 * Used for AC airflow, fridge mist, chimney smoke, sprinkler water, suds…
 * Fades in/out with `on`.
 */
export function Particles({
  on,
  count,
  life,
  size,
  color,
  opacity = 0.8,
  path,
  glow = false,
}: {
  on: boolean;
  count: number;
  life: number;
  size: number;
  color: string;
  opacity?: number;
  /** k: 0 → 1 along the particle's life, i: particle index → local position */
  path: (k: number, i: number) => [number, number, number];
  glow?: boolean;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const level = useLevel(on, 3);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const lv = level.current ?? 0;
    m.visible = lv > 0.01;
    if (!m.visible) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const k = (t / life + i / count + hash(i) * 0.15) % 1;
      const fade = Math.min(1, k * 6, (1 - k) * 4);
      const [x, y, z] = path(k, i);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(size * fade * lv * (0.7 + hash(i + 7) * 0.6));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} visible={false}>
      <sphereGeometry args={[1, 10, 10]} />
      {glow ? (
        <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
      ) : (
        <meshStandardMaterial color={color} transparent opacity={opacity} roughness={0.3} depthWrite={false} />
      )}
    </instancedMesh>
  );
}

/**
 * Soft sage halo that pulses around the service currently featured by the tour.
 * Always faces the camera.
 */
export function Halo({ position, radius, on }: { position: [number, number, number]; radius: number; on: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const level = useLevel(on, 3.5);

  useFrame(({ clock }) => {
    const lv = level.current ?? 0;
    const t = clock.elapsedTime;
    const a = ring.current;
    const b = ring2.current;
    if (!a || !b) return;
    a.visible = b.visible = lv > 0.01;
    if (!a.visible) return;
    const pulse = (t * 0.8) % 1;
    a.scale.setScalar(radius * (0.95 + Math.sin(t * 2.4) * 0.03) * (0.6 + 0.4 * lv));
    (a.material as THREE.MeshBasicMaterial).opacity = 0.55 * lv;
    b.scale.setScalar(radius * (1 + pulse * 0.45));
    (b.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - pulse) * lv;
  });

  return (
    <Billboard position={position}>
      <mesh ref={ring} visible={false}>
        <ringGeometry args={[0.96, 1, 64]} />
        <meshBasicMaterial color={C.sage} transparent opacity={0} toneMapped={false} depthWrite={false} depthTest={false} />
      </mesh>
      <mesh ref={ring2} visible={false}>
        <ringGeometry args={[0.985, 1, 64]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0} toneMapped={false} depthWrite={false} depthTest={false} />
      </mesh>
    </Billboard>
  );
}

/**
 * Fades every mesh inside it to `amount` of its original opacity while `open` is true.
 * Used to turn the outer walls into glass so the rooms show.
 */
export function Fade({ open, amount, children }: { open: boolean; amount: number; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const level = useLevel(open, 3.2);
  const last = useRef(-1);

  useFrame(() => {
    const g = group.current;
    const lv = level.current ?? 0;
    if (!g || Math.abs(lv - last.current) < 0.002) return;
    last.current = lv;
    const k = 1 - (1 - amount) * lv; // 1 → amount
    g.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const m = mat as THREE.Material & { userData: { baseOpacity?: number; baseTransparent?: boolean } };
        if (m.userData.baseOpacity === undefined) {
          m.userData.baseOpacity = m.opacity;
          m.userData.baseTransparent = m.transparent;
        }
        const fading = k < 0.999;
        const transparent = fading || !!m.userData.baseTransparent;
        if (m.transparent !== transparent) {
          m.transparent = transparent;
          m.needsUpdate = true; // only when the blend mode actually changes
        }
        m.opacity = (m.userData.baseOpacity ?? 1) * k;
        m.depthWrite = !fading;
      }
    });
    g.visible = k > 0.005;
  });

  return <group ref={group}>{children}</group>;
}

/** Lifts its children up and fades them out while `open` (the roof slabs). */
export function Lift({ open, height, children }: { open: boolean; height: number; children: React.ReactNode }) {
  const outer = useRef<THREE.Group>(null);
  const level = useLevel(open, 3);
  useFrame(() => {
    const g = outer.current;
    if (!g) return;
    g.position.y = (level.current ?? 0) * height;
  });
  return (
    <group ref={outer}>
      <Fade open={open} amount={0}>
        {children}
      </Fade>
    </group>
  );
}

"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STEP, goneAt, span, treatAt, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { Blob, Box, Puff, radial, tiles } from "./parts";

/*
 * Mosquito control — a balcony. Mosquitoes breed in the water left in a plant saucer and an open drum, and rest in
 * the shaded corner behind the chair. Under UV the larvae and the adults show; then the area is fogged.
 */

/** pins: the plant saucer, the water drum, the shaded corner */
export const MOSQUITO_SPOTS: V3[] = [
  [-2.55, 0.14, -0.95],
  [2.35, 1.02, -1.45],
  [0.85, 1.05, -1.97],
];

type Swarm = { spot: number; at: V3; count: number; r: number };
const SWARMS: Swarm[] = [
  { spot: 0, at: [-2.55, 0.55, -1.0], count: 4, r: 0.32 },
  { spot: 1, at: [2.35, 1.35, -1.45], count: 4, r: 0.36 },
  { spot: 2, at: [0.85, 1.05, -1.9], count: 5, r: 0.38 },
];

function Room() {
  const floorTex = useMemo(() => {
    const t = tiles("#d9a27c", "#b9805c", 3);
    t.repeat.set(6, 4);
    return t;
  }, []);
  const shadowTex = useMemo(() => radial("rgba(40,25,15,0.55)"), []);
  useEffect(
    () => () => {
      floorTex.dispose();
      shadowTex.dispose();
    },
    [floorTex, shadowTex]
  );
  const shadows = useRef<THREE.Group>(null);
  useLayer(shadows, NORMAL_ONLY);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.2, -2]}>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#efe4cf" roughness={1} />
      </mesh>
      <Box at={[0, 0.07, -1.985]} size={[18, 0.14, 0.03]} color="#c98d66" />

      {/* window with a grill */}
      <Box at={[-0.6, 2.05, -1.97]} size={[1.9, 1.5, 0.06]} color="#ffffff" />
      <mesh position={[-0.6, 2.05, -1.935]}>
        <planeGeometry args={[1.72, 1.32]} />
        <meshStandardMaterial color="#c9ddd5" roughness={0.2} />
      </mesh>
      {[-1.3, -0.95, -0.6, -0.25, 0.1].map((x) => (
        <Box key={x} at={[x, 2.05, -1.92]} size={[0.025, 1.32, 0.025]} color="#173d32" rough={0.4} />
      ))}
      <Box at={[-0.6, 1.25, -1.88]} size={[2.1, 0.07, 0.2]} color="#e6d8be" />

      {/* plant pot on a saucer of water */}
      <group position={[-2.55, 0, -1.0]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.42, 0.38, 0.06, 28]} />
          <meshStandardMaterial color="#b96a45" />
        </mesh>
        <mesh position={[0, 0.058, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.39, 28]} />
          <meshStandardMaterial color="#6f8d93" roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.3, 0.22, 0.5, 24]} />
          <meshStandardMaterial color="#c97a52" />
        </mesh>
        {[
          [0, 0.85, 0, 0.36],
          [-0.22, 0.75, 0.1, 0.26],
          [0.22, 0.78, -0.05, 0.28],
          [0.05, 1.05, -0.08, 0.24],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={i % 2 ? "#5f9a72" : "#4f8a68"} flatShading />
          </mesh>
        ))}
      </group>

      {/* cane chair + small table in the corner */}
      <group position={[0.85, 0, -1.35]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.42, 0.34, 0.12, 24]} />
          <meshStandardMaterial color="#c9a46e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.85, -0.3]} rotation-x={-0.25}>
          <torusGeometry args={[0.42, 0.06, 8, 28, Math.PI]} />
          <meshStandardMaterial color="#b98f58" roughness={0.9} />
        </mesh>
        {[
          [-0.25, -0.2],
          [0.25, -0.2],
          [-0.25, 0.2],
          [0.25, 0.2],
        ].map(([x, z]) => (
          <Box key={`${x}${z}`} at={[x, 0.2, z]} size={[0.04, 0.4, 0.04]} color="#8a6a3c" />
        ))}
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.06, 24]} />
          <meshStandardMaterial color="#8dbf9f" roughness={1} />
        </mesh>
      </group>
      <group position={[-1.75, 0, -1.55]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.04, 20]} />
          <meshStandardMaterial color="#f3ece0" />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.5, 8]} />
          <meshStandardMaterial color="#173d32" />
        </mesh>
      </group>

      {/* open water drum */}
      <group position={[2.35, 0, -1.45]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.45, 0.42, 1.0, 28, 1, true]} />
          <meshStandardMaterial color="#3d7fb8" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.0, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.45, 0.025, 8, 32]} />
          <meshStandardMaterial color="#2f6a9d" />
        </mesh>
        <mesh position={[0, 0.9, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.43, 28]} />
          <meshStandardMaterial color="#5f8389" roughness={0.1} metalness={0.2} />
        </mesh>
        {[0.25, 0.75].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.44, 0.015, 6, 32]} />
            <meshStandardMaterial color="#2f6a9d" />
          </mesh>
        ))}
      </group>

      {/* hanging plant */}
      <mesh position={[3.6, 2.4, -1.75]}>
        <cylinderGeometry args={[0.2, 0.15, 0.25, 20]} />
        <meshStandardMaterial color="#f3ece0" />
      </mesh>
      <mesh position={[3.6, 2.4, -1.75]}>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#4f8a68" flatShading />
      </mesh>
      <Box at={[3.6, 3.2, -1.75]} size={[0.01, 1.3, 0.01]} color="#8a6a46" />

      <group ref={shadows}>
        <Blob at={[-2.55, 0.004, -0.92]} size={[1.2, 1.0]} tex={shadowTex} opacity={0.5} />
        <Blob at={[0.85, 0.004, -1.3]} size={[1.3, 1.1]} tex={shadowTex} opacity={0.45} />
        <Blob at={[2.35, 0.004, -1.38]} size={[1.4, 1.1]} tex={shadowTex} opacity={0.6} />
        {/* the shaded corner behind the chair */}
        <mesh position={[0.85, 0.95, -1.99]}>
          <planeGeometry args={[1.6, 1.7]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.35} />
        </mesh>
      </group>
    </group>
  );
}

/** a mosquito: thin body, two flapping wings, long legs */
function Mosquito({ wings }: { wings: (el: THREE.Group | null) => void }) {
  return (
    <group>
      <mesh position={[0, 0, -0.03]} scale={[0.012, 0.012, 0.06]}>
        <sphereGeometry args={[1, 10, 6]} />
        <meshBasicMaterial color="#f4f0ff" />
      </mesh>
      <mesh position={[0, 0.004, 0.035]} scale={[0.014, 0.014, 0.018]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.0, 0.07]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.002, 0.002, 0.05, 4]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <group ref={wings} position={[0, 0.012, 0.02]}>
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * 0.035, 0, -0.01]} rotation={[-Math.PI / 2, 0, s * 0.2]}>
            <planeGeometry args={[0.07, 0.025]} />
            <meshBasicMaterial color="#b9ccff" transparent opacity={0.7} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {[-0.02, 0.01, 0.035].map((z, i) =>
        [1, -1].map((s) => (
          <mesh key={`${i}${s}`} position={[s * 0.03, -0.02, z]} rotation={[0, 0, s * 0.9]}>
            <boxGeometry args={[0.07, 0.002, 0.002]} />
            <meshBasicMaterial color="#e6e2ff" />
          </mesh>
        ))
      )}
    </group>
  );
}

/* ── adults flying round each spot, larvae wriggling in the water (UV view only) ── */
function Swarms({ clockRef, halo }: { clockRef: Clock; halo: THREE.Texture }) {
  const flies = useRef<(THREE.Group | null)[]>([]);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const larvae = useRef<(THREE.Group | null)[]>([]);
  const list = useMemo(() => SWARMS.flatMap((s) => Array.from({ length: s.count }, (_, i) => ({ s, i }))), []);
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    list.forEach(({ s, i }, n) => {
      const g = flies.current[n];
      if (!g) return;
      const gone = span(t, goneAt(s.spot), goneAt(s.spot) + 0.5);
      const a = e * (0.9 + i * 0.17) + i * 1.7 + s.spot;
      const x = s.at[0] + Math.sin(a) * s.r;
      const y = s.at[1] + Math.sin(a * 1.9 + i) * 0.14 + i * 0.05;
      const z = s.at[2] + Math.cos(a * 0.8) * s.r * 0.45;
      dir.set(x + Math.cos(a) * 0.1, y, z - Math.sin(a * 0.8) * 0.05);
      g.position.set(x, y, z);
      g.lookAt(dir);
      g.scale.setScalar(Math.max(0.0001, 2.1 * (1 - gone)));
      const w = wings.current[n];
      if (w) w.rotation.z = Math.sin(e * 60 + n) * 0.6;
    });
    larvae.current.forEach((g, i) => {
      if (!g) return;
      const spot = i < 6 ? 0 : 1;
      const gone = span(t, goneAt(spot), goneAt(spot) + 0.5);
      g.rotation.y = Math.sin(e * 6 + i * 2) * 0.8 + i;
      g.scale.setScalar(Math.max(0.0001, 1 - gone));
    });
  });

  const LARVAE: V3[] = [
    ...Array.from({ length: 6 }, (_, i): V3 => [-2.55 + Math.cos(i * 1.05) * 0.24, 0.062, -1.0 + Math.sin(i * 1.05) * 0.24]),
    ...Array.from({ length: 7 }, (_, i): V3 => [2.35 + Math.cos(i * 0.9) * 0.27, 0.905, -1.45 + Math.sin(i * 0.9) * 0.27]),
  ];
  return (
    <>
      {/* the breeding water glows faintly */}
      {[
        [-2.55, 0.06, -1.0, 0.95],
        [2.35, 0.905, -1.45, 1.05],
      ].map(([x, y, z, s]) => (
        <mesh key={x} position={[x, y, z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[s, s]} />
          <meshBasicMaterial map={halo} color="#5fb8ff" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      {LARVAE.map((p, i) => (
        <group
          key={i}
          ref={(el) => {
            larvae.current[i] = el;
          }}
          position={p}
        >
          <mesh rotation-z={0.3} scale={[0.008, 0.006, 0.035]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#e9fbff" />
          </mesh>
        </group>
      ))}
      {list.map((_, n) => (
        <group
          key={n}
          ref={(el) => {
            flies.current[n] = el;
          }}
        >
          <mesh>
            <planeGeometry args={[0.22, 0.22]} />
            <meshBasicMaterial map={halo} color="#8ea8ff" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <Mosquito
            wings={(el) => {
              wings.current[n] = el;
            }}
          />
        </group>
      ))}
    </>
  );
}

export default function Balcony({ clockRef }: { clockRef: Clock }) {
  const halo = useMemo(() => radial("rgba(255,255,255,1)"), []);
  const mist = useMemo(() => radial("rgba(255,255,255,0.9)"), []);
  useEffect(
    () => () => {
      halo.dispose();
      mist.dispose();
    },
    [halo, mist]
  );
  const uv = useRef<THREE.Group>(null);
  useLayer(uv, UV_LAYER);
  return (
    <>
      <Room />
      <group ref={uv}>
        <Swarms clockRef={clockRef} halo={halo} />
      </group>
      {/* fogging: a big puff at each spot, plus one drifting through the middle */}
      <Puff clockRef={clockRef} at={[-2.55, 0.6, -0.8]} from={treatAt(0)} tex={mist} scale={2.4} />
      <Puff clockRef={clockRef} at={[2.35, 1.2, -1.2]} from={treatAt(1)} tex={mist} scale={2.4} />
      <Puff clockRef={clockRef} at={[0.85, 1.0, -1.6]} from={treatAt(2)} tex={mist} scale={2.6} />
      <Puff clockRef={clockRef} at={[-0.8, 0.7, -1.0]} from={STEP * 2 + 0.8} tex={mist} scale={2.8} />
    </>
  );
}

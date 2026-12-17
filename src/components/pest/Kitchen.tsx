"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STEP, goneAt, span, treatAt as gelAt, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { Box, radial, seeded, surfaceRot, tiles, type Surface } from "./parts";
import Crew from "./Crew";
import { KITCHEN_CREW } from "./crews";

/*
 * Cockroach control — a small kitchen with three hiding spots:
 * under the sink, the gap beside the fridge, and behind the stove.
 */

/** where the pins go (one per hiding spot), in the order the lens visits them */
export const KITCHEN_SPOTS: V3[] = [
  [-1.25, 0.08, -0.82],
  [2.37, 1.05, -1.95],
  [1.0, 2.42, -1.95],
];

type RoachDef = { spot: number; at: V3; on: Surface; r: number; speed: number; phase: number; size: number };

const ROACHES: RoachDef[] = [
  { spot: 0, at: [-1.5, 0.012, -0.78], on: "floor", r: 0.16, speed: 1.1, phase: 0, size: 1 },
  { spot: 0, at: [-1.0, 0.012, -0.7], on: "floor", r: 0.12, speed: -1.4, phase: 2, size: 0.85 },
  { spot: 1, at: [2.37, 0.95, -1.985], on: "wall", r: 0.05, speed: 0.9, phase: 1, size: 0.8 },
  { spot: 2, at: [0.82, 2.25, -1.985], on: "wall", r: 0.15, speed: 1.2, phase: 0.5, size: 0.95 },
  { spot: 2, at: [1.22, 2.5, -1.985], on: "wall", r: 0.11, speed: -1.0, phase: 3.5, size: 0.8 },
];



/* ── the room ── */
function Room() {
  const floorTex = useMemo(() => {
    const t = tiles("#e9dfca", "#d6c8ab", 4);
    t.repeat.set(5, 4);
    return t;
  }, []);
  const splashTex = useMemo(() => {
    const t = tiles("#e7efe9", "#c9d6cd", 8, true);
    t.repeat.set(3, 1.3);
    return t;
  }, []);
  const shadowTex = useMemo(() => radial("rgba(20,30,25,0.55)"), []);
  useEffect(
    () => () => {
      floorTex.dispose();
      splashTex.dispose();
      shadowTex.dispose();
    },
    [floorTex, splashTex, shadowTex]
  );
  const shadows = useRef<THREE.Group>(null);
  useLayer(shadows, NORMAL_ONLY);

  // base cabinet doors between x = -3.7 and 2.2
  const doors = [-3.22, -2.25, -1.28, -0.31, 0.66, 1.63];

  return (
    <group>
      {/* floor + wall */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.2, -2]}>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#f5f2e9" roughness={1} />
      </mesh>
      <mesh position={[-0.75, 2.52, -1.995]}>
        <planeGeometry args={[5.9, 1.25]} />
        <meshStandardMaterial map={splashTex} roughness={0.5} />
      </mesh>

      {/* base cabinets, kick plate, counter */}
      <Box at={[-0.75, 0.96, -1.55]} size={[5.9, 1.68, 0.9]} color="#173d32" />
      <Box at={[-0.75, 0.06, -1.62]} size={[5.9, 0.12, 0.76]} color="#0e261f" />
      <Box at={[-0.75, 1.85, -1.5]} size={[6.0, 0.1, 1.0]} color="#faf7ef" rough={0.35} />
      {doors.map((x) => (
        <group key={x} position={[x, 0.96, -1.09]}>
          <Box at={[0, 0, 0]} size={[0.9, 1.5, 0.03]} color="#1d4a3d" rough={0.6} />
          <Box at={[x < -0.8 ? 0.33 : -0.33, 0.45, 0.03]} size={[0.04, 0.32, 0.04]} color="#8dbf9f" rough={0.3} />
        </group>
      ))}

      {/* sink + tap */}
      <Box at={[-1.25, 1.905, -1.5]} size={[1.05, 0.02, 0.6]} color="#9fb0aa" rough={0.25} />
      <Box at={[-1.25, 1.91, -1.5]} size={[0.92, 0.02, 0.48]} color="#6f8580" rough={0.2} />
      <mesh position={[-1.25, 2.12, -1.88]}>
        <cylinderGeometry args={[0.035, 0.045, 0.44, 12]} />
        <meshStandardMaterial color="#c9d2cf" metalness={0.6} roughness={0.25} />
      </mesh>
      <Box at={[-1.25, 2.32, -1.74]} size={[0.06, 0.06, 0.3]} color="#c9d2cf" rough={0.25} />

      {/* stove */}
      <Box at={[1.0, 1.91, -1.5]} size={[1.1, 0.03, 0.62]} color="#1e2422" rough={0.2} />
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[1.0 + x, 1.93, -1.5]} rotation-x={-Math.PI / 2}>
          <torusGeometry args={[0.13, 0.022, 8, 28]} />
          <meshStandardMaterial color="#4a5350" roughness={0.4} />
        </mesh>
      ))}
      {/* hood */}
      <Box at={[1.0, 3.55, -1.72]} size={[1.0, 0.5, 0.55]} color="#d8e2dc" rough={0.4} />
      <Box at={[1.0, 4.3, -1.85]} size={[0.38, 1.0, 0.3]} color="#d8e2dc" rough={0.4} />

      {/* wall cabinets */}
      <Box at={[-1.7, 3.85, -1.8]} size={[4.0, 1.1, 0.4]} color="#c7d9cb" />
      {[-3.2, -2.2, -1.2, -0.2].map((x) => (
        <Box key={x} at={[x, 3.85, -1.59]} size={[0.92, 1.0, 0.02]} color="#d4e3d7" />
      ))}
      <Box at={[1.92, 3.85, -1.8]} size={[0.56, 1.1, 0.4]} color="#c7d9cb" />

      {/* fridge */}
      <Box at={[3.2, 1.85, -1.6]} size={[1.3, 3.7, 0.8]} color="#e4ebe6" rough={0.35} />
      <Box at={[3.2, 2.45, -1.195]} size={[1.28, 0.03, 0.02]} color="#b9c6bf" />
      <Box at={[2.7, 3.0, -1.17]} size={[0.05, 0.6, 0.05]} color="#9fb0aa" rough={0.3} />
      <Box at={[2.7, 1.75, -1.17]} size={[0.05, 0.8, 0.05]} color="#9fb0aa" rough={0.3} />

      {/* plant, jars, window, clock */}
      <mesh position={[-3.2, 2.05, -1.6]}>
        <cylinderGeometry args={[0.16, 0.12, 0.3, 16]} />
        <meshStandardMaterial color="#c7d9cb" />
      </mesh>
      <mesh position={[-3.2, 2.38, -1.6]}>
        <icosahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color="#4f8a68" flatShading />
      </mesh>
      {[1.75, 1.95].map((x, i) => (
        <mesh key={x} position={[x, 2.0 + i * 0.03, -1.75]}>
          <cylinderGeometry args={[0.08, 0.08, 0.26 + i * 0.06, 14]} />
          <meshStandardMaterial color={i ? "#e9d3a8" : "#d9b98a"} />
        </mesh>
      ))}
      <Box at={[-5.1, 2.9, -1.96]} size={[1.6, 1.8, 0.06]} color="#ffffff" />
      <mesh position={[-5.1, 2.9, -1.92]}>
        <planeGeometry args={[1.4, 1.6]} />
        <meshStandardMaterial color="#cfe3da" roughness={0.2} />
      </mesh>
      <Box at={[-5.1, 2.9, -1.9]} size={[0.05, 1.6, 0.02]} color="#ffffff" />
      <mesh position={[5.0, 3.6, -1.96]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.38, 0.38, 0.06, 32]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[5.0, 3.6, -1.92]}>
        <torusGeometry args={[0.38, 0.03, 8, 40]} />
        <meshStandardMaterial color="#173d32" />
      </mesh>

      {/* soft contact shadows (normal view only) */}
      <group ref={shadows}>
        <mesh rotation-x={-Math.PI / 2} position={[-0.75, 0.004, -1.0]}>
          <planeGeometry args={[7, 0.9]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.6} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[3.2, 0.004, -1.05]}>
          <planeGeometry args={[1.9, 0.8]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.7} />
        </mesh>
      </group>
    </group>
  );
}

/* ── one cockroach (only ever drawn in the UV view) ── */
const LEGS: [number, number, number][] = [
  // [z along the body, side, splay angle]
  [0.1, 1, 0.7],
  [0.02, 1, 0.1],
  [-0.07, 1, -0.6],
  [0.1, -1, -0.7],
  [0.02, -1, -0.1],
  [-0.07, -1, 0.6],
];

function Roach({ def, clockRef, halo }: { def: RoachDef; clockRef: Clock; halo: THREE.Texture }) {
  const walker = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const legs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const w = walker.current;
    const b = body.current;
    if (!w || !b) return;
    const gone = span(t, goneAt(def.spot), goneAt(def.spot) + 0.5);
    const a = clock.elapsedTime * def.speed + def.phase;
    // scuttle round its hiding place, pausing now and then like the real thing
    const wobble = def.r * (0.75 + 0.25 * Math.sin(a * 0.7));
    w.position.set(Math.cos(a) * wobble, 0, Math.sin(a) * wobble * 0.7);
    w.rotation.y = -a + (def.speed > 0 ? 0 : Math.PI);
    const sc = def.size * (1 - gone * 0.6);
    b.scale.setScalar(sc);
    if (mat.current) mat.current.opacity = 1 - gone;
    if (haloMat.current) haloMat.current.opacity = 0.85 * (1 - gone);
    legs.current.forEach((leg, i) => {
      if (leg) leg.rotation.y = LEGS[i][2] + Math.sin(clock.elapsedTime * 22 * Math.abs(def.speed) + i * Math.PI * 0.5) * 0.35;
    });
  });

  return (
    <group position={def.at} rotation={surfaceRot(def.on)}>
      <group ref={walker}>
        <group ref={body}>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]}>
            <planeGeometry args={[0.95, 0.95]} />
            <meshBasicMaterial ref={haloMat} map={halo} color="#b9ff4a" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh position={[0, 0.055, -0.02]} scale={[0.11, 0.05, 0.19]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshBasicMaterial ref={mat} color="#dcff7a" transparent />
          </mesh>
          <mesh position={[0, 0.06, 0.15]} scale={[0.095, 0.045, 0.065]}>
            <sphereGeometry args={[1, 14, 8]} />
            <meshBasicMaterial color="#c8f25a" transparent opacity={0.95} />
          </mesh>
          <mesh position={[0, 0.05, 0.22]} scale={[0.055, 0.035, 0.04]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#b4e04a" />
          </mesh>
          {LEGS.map(([z, side, splay], i) => (
            <mesh
              key={i}
              ref={(el) => {
                legs.current[i] = el;
              }}
              position={[side * 0.1, 0.03, z]}
              rotation={[0, splay, 0]}
            >
              <boxGeometry args={[0.2, 0.012, 0.014]} />
              <meshBasicMaterial color="#c8f25a" />
            </mesh>
          ))}
          {[1, -1].map((side) => (
            <mesh key={side} position={[side * 0.07, 0.06, 0.39]} rotation={[Math.PI / 2 - 0.15, 0, side * -0.35]}>
              <cylinderGeometry args={[0.004, 0.007, 0.34, 5]} />
              <meshBasicMaterial color="#e6ff9a" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ── glowing trails + droppings around each spot, and the gel bait ── */
function Traces({ clockRef }: { clockRef: Clock }) {
  const dots = useRef<THREE.InstancedMesh>(null);
  const dotMat = useRef<THREE.MeshBasicMaterial>(null);
  const COUNT = 54;
  useLayoutEffect(() => {
    const m = dots.current;
    if (!m) return;
    const rnd = seeded(7);
    const o = new THREE.Object3D();
    for (let i = 0; i < COUNT; i++) {
      const spot = i % 3;
      const p = KITCHEN_SPOTS[spot];
      const a = rnd() * Math.PI * 2;
      const d = 0.15 + rnd() * 0.55;
      const sz = 0.6 + rnd() * 0.9;
      if (spot === 0) {
        o.position.set(p[0] + Math.cos(a) * d * 1.3, 0.008, p[2] + Math.abs(Math.sin(a)) * d * 0.5 - 0.05);
        o.rotation.set(-Math.PI / 2, 0, 0);
      } else {
        const spread = spot === 1 ? 0.25 : 1;
        o.position.set(p[0] + Math.cos(a) * d * spread, p[1] - 0.15 + Math.sin(a) * d * 0.6, -1.99);
        o.rotation.set(0, 0, 0);
      }
      o.scale.setScalar(sz);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  const gels = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    if (dotMat.current) dotMat.current.opacity = 0.75 * (1 - span(t, STEP * 3, STEP * 3 + 0.6));
    gels.current.forEach((g, i) => {
      if (!g) return;
      const k = span(t, gelAt(i), gelAt(i) + 0.3);
      g.scale.setScalar(k < 0.01 ? 0.0001 : k * (1 + 0.25 * Math.sin(Math.min(1, k) * Math.PI)));
    });
  });

  const uv = useRef<THREE.Group>(null);
  useLayer(uv, UV_LAYER);

  return (
    <>
      <group ref={uv}>
        <instancedMesh ref={dots} args={[undefined, undefined, COUNT]}>
          <circleGeometry args={[0.018, 8]} />
          <meshBasicMaterial ref={dotMat} color="#86e6ff" transparent depthWrite={false} />
        </instancedMesh>
      </group>
      {KITCHEN_SPOTS.map((p, i) => (
        <group
          key={i}
          ref={(el) => {
            gels.current[i] = el;
          }}
          position={i === 0 ? [p[0], 0.02, p[2] - 0.12] : [p[0], p[1] - 0.12, -1.975]}
          rotation={i === 0 ? [0, 0, 0] : [Math.PI / 2, 0, 0]}
        >
          <Gel />
        </group>
      ))}
    </>
  );
}

/** three drops of gel bait: amber in the normal view, glowing in the UV view */
function Gel() {
  const glow = useRef<THREE.Group>(null);
  useLayer(glow, UV_LAYER);
  const drops: V3[] = [
    [-0.14, 0, 0.02],
    [0.02, 0, -0.03],
    [0.16, 0, 0.03],
  ];
  return (
    <group>
      {drops.map((d) => (
        <mesh key={d[0]} position={d} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[0.04, 12, 8]} />
          <meshStandardMaterial color="#c88a2e" roughness={0.15} />
        </mesh>
      ))}
      <group ref={glow}>
        {drops.map((d) => (
          <mesh key={d[0]} position={d} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[0.045, 12, 8]} />
            <meshBasicMaterial color="#ffd27a" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function Kitchen({ clockRef }: { clockRef: Clock }) {
  const halo = useMemo(() => radial("rgba(255,255,255,1)"), []);
  useEffect(() => () => halo.dispose(), [halo]);
  const pests = useRef<THREE.Group>(null);
  useLayer(pests, UV_LAYER);
  return (
    <>
      <Room />
      <group ref={pests}>
        {ROACHES.map((d, i) => (
          <Roach key={i} def={d} clockRef={clockRef} halo={halo} />
        ))}
      </group>
      <Traces clockRef={clockRef} />
      {/* the crew doing the work */}
      <Crew clockRef={clockRef} members={KITCHEN_CREW} />
    </>
  );
}

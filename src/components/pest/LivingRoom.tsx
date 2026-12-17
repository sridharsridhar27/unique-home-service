"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STEP, goneAt, span, treatAt, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { Blob, Box, Drops, radial, wood } from "./parts";
import Crew from "./Crew";
import { TERMITE_CREW, TERMITE_DROP_T } from "./crews";

/*
 * Termite control — a living room with wooden woodwork.
 * The eye sees only faint mud lines; under UV the tunnels light up with termites moving inside,
 * then a treatment barrier is laid along the base of the wall.
 */

/** pins: the door frame, the wall above the skirting, the wardrobe base */
export const TERMITE_SPOTS: V3[] = [
  [-3.3, 0.95, -1.86],
  [-1.6, 0.95, -1.96],
  [1.95, 0.55, -1.31],
];

/** each tunnel runs up a surface, a little in front of it */
const TUNNELS: V3[][] = [
  // up the door's left jamb
  [
    [-3.3, 0.0, -1.843],
    [-3.28, 0.3, -1.843],
    [-3.33, 0.62, -1.843],
    [-3.29, 0.95, -1.843],
    [-3.32, 1.3, -1.843],
    [-3.3, 1.55, -1.843],
  ],
  // across the skirting and up the wall
  [
    [-2.3, 0.13, -1.975],
    [-1.95, 0.18, -1.975],
    [-1.75, 0.45, -1.975],
    [-1.62, 0.8, -1.975],
    [-1.48, 1.08, -1.975],
    [-1.55, 1.38, -1.975],
  ],
  // along the wardrobe plinth, then up its front edge
  [
    [2.9, 0.06, -1.3],
    [2.45, 0.08, -1.3],
    [1.98, 0.08, -1.3],
    [1.9, 0.35, -1.3],
    [1.93, 0.7, -1.3],
    [1.9, 1.05, -1.3],
  ],
];
const PER_TUNNEL = 5;

function Room() {
  const floorTex = useMemo(() => {
    const t = wood("#c99a6b", "#6e4526", 6);
    t.repeat.set(3, 4);
    t.rotation = Math.PI / 2;
    return t;
  }, []);
  const doorTex = useMemo(() => wood("#a26d43", "#4f2e17", 3), []);
  const shadowTex = useMemo(() => radial("rgba(30,20,10,0.55)"), []);
  useEffect(
    () => () => {
      floorTex.dispose();
      doorTex.dispose();
      shadowTex.dispose();
    },
    [floorTex, doorTex, shadowTex]
  );
  const shadows = useRef<THREE.Group>(null);
  useLayer(shadows, NORMAL_ONLY);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.75} />
      </mesh>
      <mesh position={[0, 3.2, -2]}>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#f3eee2" roughness={1} />
      </mesh>
      {/* skirting */}
      <Box at={[0, 0.065, -1.985]} size={[18, 0.13, 0.03]} color="#8a5a36" rough={0.6} />

      {/* wooden door + frame */}
      <group position={[-2.75, 0, -1.94]}>
        <Box at={[-0.58, 1.35, 0.02]} size={[0.14, 2.7, 0.12]} color="#8a5a36" rough={0.6} />
        <Box at={[0.58, 1.35, 0.02]} size={[0.14, 2.7, 0.12]} color="#8a5a36" rough={0.6} />
        <Box at={[0, 2.64, 0.02]} size={[1.3, 0.14, 0.12]} color="#8a5a36" rough={0.6} />
        <mesh position={[0, 1.29, 0]}>
          <boxGeometry args={[1.02, 2.57, 0.05]} />
          <meshStandardMaterial map={doorTex} roughness={0.55} />
        </mesh>
        {[0.62, 1.85].map((y) => (
          <Box key={y} at={[0, y, 0.03]} size={[0.72, y < 1 ? 0.75 : 1.0, 0.02]} color="#93603a" rough={0.6} />
        ))}
        <mesh position={[0.38, 1.25, 0.07]}>
          <sphereGeometry args={[0.045, 14, 10]} />
          <meshStandardMaterial color="#d8c08a" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>

      {/* TV + low wooden unit */}
      <Box at={[-0.15, 1.75, -1.97]} size={[1.7, 0.96, 0.05]} color="#1f2523" rough={0.25} />
      <Box at={[-0.15, 1.75, -1.94]} size={[1.6, 0.86, 0.01]} color="#2e3a37" rough={0.15} />
      <Box at={[-0.15, 0.3, -1.72]} size={[2.5, 0.5, 0.52]} color="#b07a4c" rough={0.6} />
      <Box at={[-0.15, 0.04, -1.72]} size={[2.4, 0.08, 0.46]} color="#5e3a20" />
      {[-0.95, -0.15, 0.65].map((x) => (
        <group key={x}>
          <Box at={[x, 0.3, -1.455]} size={[0.76, 0.4, 0.02]} color="#bb8656" rough={0.55} />
          <Box at={[x, 0.42, -1.44]} size={[0.24, 0.035, 0.03]} color="#3b2a1c" rough={0.4} />
        </group>
      ))}
      <mesh position={[-1.15, 0.72, -1.75]}>
        <cylinderGeometry args={[0.13, 0.1, 0.34, 16]} />
        <meshStandardMaterial color="#c7d9cb" />
      </mesh>
      <mesh position={[-1.15, 1.02, -1.75]}>
        <icosahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#4f8a68" flatShading />
      </mesh>
      <Box at={[0.75, 0.66, -1.78]} size={[0.5, 0.22, 0.16]} color="#e7dcc6" />

      {/* wardrobe */}
      <group position={[2.6, 0, -1.68]}>
        <Box at={[0, 1.5, 0]} size={[1.75, 2.85, 0.68]} color="#a8754a" rough={0.6} />
        <Box at={[0, 0.06, 0.02]} size={[1.75, 0.12, 0.66]} color="#5e3a20" />
        {[-0.43, 0.43].map((x) => (
          <group key={x}>
            <mesh position={[x, 1.52, 0.345]}>
              <boxGeometry args={[0.83, 2.7, 0.02]} />
              <meshStandardMaterial map={doorTex} roughness={0.55} />
            </mesh>
            <Box at={[x > 0 ? x - 0.33 : x + 0.33, 1.55, 0.37]} size={[0.035, 0.42, 0.04]} color="#d8c08a" rough={0.3} />
          </group>
        ))}
      </group>

      {/* the faint mud lines the eye can see */}
      {TUNNELS.map((pts, i) => (
        <Tunnel key={i} pts={pts} radius={0.016} color="#9a7656" />
      ))}

      <group ref={shadows}>
        <Blob at={[-0.15, 0.004, -1.38]} size={[3.2, 0.6]} tex={shadowTex} />
        <Blob at={[2.6, 0.004, -1.25]} size={[2.3, 0.7]} tex={shadowTex} opacity={0.7} />
      </group>
    </group>
  );
}

function Tunnel({ pts, radius, color, glow }: { pts: V3[]; radius: number; color: string; glow?: boolean }) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 64, radius, 6, false);
  }, [pts, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      {glow ? (
        <meshBasicMaterial color={color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
      ) : (
        <meshStandardMaterial color={color} roughness={1} />
      )}
    </mesh>
  );
}

/* ── termites moving inside a tunnel (UV view only) ── */
function Termites({ pts, spot, clockRef }: { pts: V3[]; spot: number; clockRef: Clock }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), [pts]);
  const bugs = useRef<(THREE.Group | null)[]>([]);
  const p = useMemo(() => new THREE.Vector3(), []);
  const ahead = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const gone = span(t, goneAt(spot), goneAt(spot) + 0.5);
    bugs.current.forEach((g, i) => {
      if (!g) return;
      // back and forth along the tunnel, each at its own pace
      const raw = (clock.elapsedTime * (0.07 + i * 0.012) + i / PER_TUNNEL) % 2;
      const u = 0.04 + 0.92 * (raw < 1 ? raw : 2 - raw);
      const du = raw < 1 ? 0.02 : -0.02;
      curve.getPointAt(u, p);
      curve.getPointAt(Math.min(1, Math.max(0, u + du)), ahead);
      g.position.copy(p);
      g.position.z += 0.035;
      ahead.z += 0.035;
      g.lookAt(ahead);
      g.scale.setScalar(Math.max(0.0001, 1.9 * (1 - gone)));
    });
  });
  return (
    <>
      {Array.from({ length: PER_TUNNEL }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            bugs.current[i] = el;
          }}
        >
          <mesh position={[0, 0, -0.035]} scale={[0.028, 0.022, 0.05]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0, 0.018]} scale={[0.02, 0.018, 0.022]}>
            <sphereGeometry args={[1, 10, 6]} />
            <meshBasicMaterial color="#ffe08a" />
          </mesh>
          <mesh position={[0, 0, 0.048]} scale={[0.022, 0.018, 0.022]}>
            <sphereGeometry args={[1, 10, 6]} />
            <meshBasicMaterial color="#ffad42" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** the treatment barrier, laid along the base of the wall from left to right during Treat */
function Barrier({ clockRef }: { clockRef: Clock }) {
  const normal = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Group>(null);
  const uvLine = useRef<THREE.Group>(null);
  useLayer(normal, NORMAL_ONLY);
  useLayer(uvLine, UV_LAYER);
  const W = 9;
  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    const k = Math.max(0.0001, span(t, STEP * 2 + 0.1, STEP * 3 - 0.2));
    for (const o of [normal.current, glow.current]) {
      if (!o) continue;
      o.scale.x = k;
      o.position.x = -4.5 + (W * k) / 2;
    }
  });
  return (
    <>
      <group ref={normal} position={[0, 0.003, -1.9]}>
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[W, 0.14]} />
          <meshBasicMaterial color="#6b4a2c" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      </group>
      <group ref={uvLine}>
        <group ref={glow} position={[0, 0.004, -1.9]}>
          <mesh rotation-x={-Math.PI / 2}>
            <planeGeometry args={[W, 0.06]} />
            <meshBasicMaterial color="#8ff3ff" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, 0]}>
            <planeGeometry args={[W, 0.32]} />
            <meshBasicMaterial color="#3ec8ff" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      </group>
    </>
  );
}

export default function LivingRoom({ clockRef }: { clockRef: Clock }) {
  const uv = useRef<THREE.Group>(null);
  useLayer(uv, UV_LAYER);
  return (
    <>
      <Room />
      <group ref={uv}>
        {TUNNELS.map((pts, i) => (
          <group key={i}>
            <Tunnel pts={pts} radius={0.034} color="#ffd29a" />
            <Tunnel pts={pts} radius={0.11} color="#ff8a2a" glow />
            <Termites pts={pts} spot={i} clockRef={clockRef} />
          </group>
        ))}
      </group>
      <Barrier clockRef={clockRef} />
      {/* injection points at each spot — the door frame and wall ones as the sprayer's nozzle reaches them */}
      <Drops clockRef={clockRef} at={[-3.3, 0.55, -1.85]} on="wall" from={TERMITE_DROP_T[0]} points={[[0, 0, 0], [0, 0, 0.22], [0, 0, -0.22]]} color="#5a4636" glow="#8ff3ff" size={0.022} />
      <Drops clockRef={clockRef} at={[-1.75, 0.55, -1.975]} on="wall" from={TERMITE_DROP_T[1]} points={[[-0.2, 0, 0], [0, 0, 0], [0.2, 0, 0]]} color="#5a4636" glow="#8ff3ff" size={0.022} />
      <Drops clockRef={clockRef} at={[2.3, 0.07, -1.33]} on="wall" from={treatAt(2)} points={[[-0.3, 0, 0], [0, 0, 0], [0.3, 0, 0]]} color="#5a4636" glow="#8ff3ff" size={0.022} />
      {/* the crew doing the work */}
      <Crew clockRef={clockRef} members={TERMITE_CREW} />
    </>
  );
}

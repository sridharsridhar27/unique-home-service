"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { goneAt, span, treatAt, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { Blob, Box, Crawler, Puff, radial, seeded, wood, type CrawlDef } from "./parts";

/*
 * Bed bug control — a bedroom. Bed bugs hide in the mattress seams, the headboard joints and the bed frame;
 * under UV they glow, and each seam and joint gets treated in turn.
 */

/** pins: mattress seam, headboard joint, bed frame */
export const BEDBUG_SPOTS: V3[] = [
  [-1.3, 0.8, 0.1],
  [0.8, 1.52, -1.86],
  [0.6, 0.36, 0.31],
];

const BUGS: CrawlDef[] = [
  { at: [-1.45, 0.762, 0.12], on: "floor", r: 0.07, speed: 0.6, phase: 0, size: 1.6, gone: goneAt(0) },
  { at: [-1.18, 0.762, 0.16], on: "floor", r: 0.06, speed: -0.7, phase: 2, size: 1.45, gone: goneAt(0) },
  { at: [-1.32, 0.762, 0.0], on: "floor", r: 0.05, speed: 0.5, phase: 4, size: 1.3, gone: goneAt(0) },
  { at: [0.68, 1.42, -1.862], on: "wall", r: 0.06, speed: 0.55, phase: 1, size: 1.5, gone: goneAt(1) },
  { at: [0.92, 1.47, -1.862], on: "wall", r: 0.05, speed: -0.6, phase: 3, size: 1.35, gone: goneAt(1) },
  { at: [0.55, 0.27, 0.305], on: "wall", r: 0.06, speed: 0.6, phase: 2.5, size: 1.5, gone: goneAt(2) },
];

function Room() {
  const floorTex = useMemo(() => {
    const t = wood("#d8b48a", "#7a5232", 6);
    t.repeat.set(3, 4);
    t.rotation = Math.PI / 2;
    return t;
  }, []);
  const shadowTex = useMemo(() => radial("rgba(30,25,15,0.55)"), []);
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
        <meshStandardMaterial map={floorTex} roughness={0.75} />
      </mesh>
      <mesh position={[0, 3.2, -2]}>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#f4efe4" roughness={1} />
      </mesh>
      {/* sage accent wall behind the bed + a picture */}
      <mesh position={[-0.4, 1.7, -1.995]}>
        <planeGeometry args={[3.6, 3.4]} />
        <meshStandardMaterial color="#c7d9cb" roughness={1} />
      </mesh>
      <Box at={[-0.4, 2.55, -1.98]} size={[1.25, 0.82, 0.04]} color="#ffffff" />
      <Box at={[-0.4, 2.55, -1.955]} size={[1.08, 0.66, 0.01]} color="#8dbf9f" />
      <Box at={[-0.6, 2.48, -1.948]} size={[0.5, 0.3, 0.01]} color="#3e7a5c" />
      <Box at={[0, 0.065, -1.985]} size={[18, 0.13, 0.03]} color="#efe7d6" />

      {/* rug */}
      <mesh rotation-x={-Math.PI / 2} position={[-0.4, 0.003, 0.75]}>
        <planeGeometry args={[3.6, 1.5]} />
        <meshStandardMaterial color="#e3d8c2" roughness={1} />
      </mesh>

      {/* headboard with an upholstered panel */}
      <Box at={[-0.4, 0.78, -1.94]} size={[2.85, 1.56, 0.12]} color="#7a4e33" rough={0.55} />
      <Box at={[-0.4, 1.12, -1.875]} size={[2.5, 0.78, 0.02]} color="#e9dfcc" rough={1} />
      {[-1.22, -0.4, 0.42].map((x) => (
        <Box key={x} at={[x, 1.12, -1.862]} size={[0.012, 0.74, 0.01]} color="#d7cab2" />
      ))}

      {/* frame, legs, mattress, piping */}
      <Box at={[-0.4, 0.285, -0.79]} size={[2.7, 0.33, 2.18]} color="#8a5a3c" rough={0.55} />
      {[
        [-1.68, 0.23],
        [0.88, 0.23],
      ].map(([x, z]) => (
        <Box key={x} at={[x, 0.06, z]} size={[0.12, 0.12, 0.12]} color="#5e3a20" />
      ))}
      <Box at={[-0.4, 0.605, -0.79]} size={[2.6, 0.31, 2.12]} color="#f7f4ec" rough={1} />
      <Box at={[-0.4, 0.755, 0.268]} size={[2.6, 0.018, 0.018]} color="#d6ccb9" />
      <Box at={[-0.4, 0.455, 0.268]} size={[2.6, 0.018, 0.018]} color="#d6ccb9" />

      {/* blanket + pillows */}
      <Box at={[-0.4, 0.79, -0.62]} size={[2.66, 0.06, 1.16]} color="#8dbf9f" rough={1} />
      <Box at={[-0.4, 0.74, -0.05]} size={[2.66, 0.14, 0.05]} color="#7aae8d" rough={1} />
      {[-1.05, 0.25].map((x) => (
        <mesh key={x} position={[x, 0.86, -1.58]} scale={[0.55, 0.13, 0.24]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
      ))}

      {/* side table + lamp */}
      <Box at={[1.6, 0.3, -1.68]} size={[0.62, 0.6, 0.5]} color="#a8754a" rough={0.55} />
      <Box at={[1.6, 0.38, -1.425]} size={[0.5, 0.2, 0.01]} color="#b98457" />
      <Box at={[1.6, 0.4, -1.415]} size={[0.16, 0.03, 0.02]} color="#d8c08a" />
      <mesh position={[1.6, 0.66, -1.72]}>
        <cylinderGeometry args={[0.09, 0.11, 0.12, 16]} />
        <meshStandardMaterial color="#3e7a5c" />
      </mesh>
      <mesh position={[1.6, 0.8, -1.72]}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 8]} />
        <meshStandardMaterial color="#c9b98f" />
      </mesh>
      <mesh position={[1.6, 1.02, -1.72]}>
        <cylinderGeometry args={[0.14, 0.22, 0.28, 20, 1, true]} />
        <meshStandardMaterial color="#f6ead0" emissive="#f3d9a0" emissiveIntensity={0.25} side={THREE.DoubleSide} />
      </mesh>

      {/* wardrobe */}
      <group position={[3.1, 0, -1.66]}>
        <Box at={[0, 1.42, 0]} size={[1.5, 2.8, 0.66]} color="#dccbb0" rough={0.6} />
        <Box at={[0, 0.05, 0.01]} size={[1.5, 0.1, 0.64]} color="#b49a76" />
        <Box at={[0, 1.45, 0.335]} size={[0.012, 2.6, 0.01]} color="#bba98a" />
        {[-0.1, 0.1].map((x) => (
          <Box key={x} at={[x, 1.5, 0.35]} size={[0.03, 0.36, 0.035]} color="#8a6a46" rough={0.3} />
        ))}
      </group>

      {/* the small dark marks the eye can just about see on the mattress */}
      {[
        [-1.5, 0.05],
        [-1.38, 0.2],
        [-1.12, 0.06],
        [-1.25, 0.22],
      ].map(([x, z], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.7615, z]}>
          <circleGeometry args={[0.012 + (i % 2) * 0.006, 8]} />
          <meshBasicMaterial color="#5c3b33" />
        </mesh>
      ))}

      <group ref={shadows}>
        <Blob at={[-0.4, 0.004, 0.42]} size={[3.2, 0.55]} tex={shadowTex} />
        <Blob at={[3.1, 0.004, -1.25]} size={[2.0, 0.6]} tex={shadowTex} />
      </group>
    </group>
  );
}

/** one bed bug: flat, oval, glowing pink under UV */
function BedBug({ halo }: { halo: THREE.Texture }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]}>
        <planeGeometry args={[0.42, 0.42]} />
        <meshBasicMaterial map={halo} color="#ff5f8f" transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 0.02, -0.01]} scale={[0.055, 0.018, 0.068]}>
        <sphereGeometry args={[1, 16, 8]} />
        <meshBasicMaterial color="#ffa3b5" />
      </mesh>
      <mesh position={[0, 0.02, 0.066]} scale={[0.03, 0.013, 0.02]}>
        <sphereGeometry args={[1, 10, 6]} />
        <meshBasicMaterial color="#ff7f9c" />
      </mesh>
      {[-0.03, 0.0, 0.03].map((z, i) =>
        [1, -1].map((side) => (
          <mesh key={`${i}${side}`} position={[side * 0.065, 0.012, z]} rotation={[0, side * (i - 1) * 0.5, 0]}>
            <boxGeometry args={[0.05, 0.006, 0.008]} />
            <meshBasicMaterial color="#ffa3b5" />
          </mesh>
        ))
      )}
    </group>
  );
}

/** glowing eggs near the seams, and a treated sheen along each seam once it's done (UV view only) */
function Seams({ clockRef }: { clockRef: Clock }) {
  const eggs = useRef<THREE.InstancedMesh>(null);
  const COUNT = 30;
  useLayoutEffect(() => {
    const m = eggs.current;
    if (!m) return;
    const rnd = seeded(11);
    const o = new THREE.Object3D();
    for (let i = 0; i < COUNT; i++) {
      if (i < 18) {
        // along the mattress front seam, near spot 1
        o.position.set(-1.7 + rnd() * 0.85, 0.75 + rnd() * 0.012, 0.28);
      } else {
        // along the top edge of the headboard panel
        o.position.set(0.45 + rnd() * 0.45, 1.5 + rnd() * 0.012, -1.863);
      }
      o.scale.setScalar(0.7 + rnd() * 0.6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  const eggMat = useRef<THREE.MeshBasicMaterial>(null);
  const lines = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    if (eggMat.current) eggMat.current.opacity = 1 - span(t, goneAt(0), goneAt(0) + 0.5);
    lines.current.forEach((g, i) => {
      if (!g) return;
      const k = span(t, treatAt(i) + 0.15, treatAt(i) + 0.7);
      g.scale.x = Math.max(0.0001, k);
    });
  });
  const SEAMS: { at: V3; len: number }[] = [
    { at: [-0.4, 0.757, 0.282], len: 2.6 },
    { at: [-0.4, 1.513, -1.86], len: 2.5 },
    { at: [-0.4, 0.452, 0.305], len: 2.7 },
  ];
  return (
    <>
      <instancedMesh ref={eggs} args={[undefined, undefined, COUNT]}>
        <sphereGeometry args={[0.009, 6, 4]} />
        <meshBasicMaterial ref={eggMat} color="#fff6e8" transparent />
      </instancedMesh>
      {SEAMS.map((s, i) => (
        <group
          key={i}
          ref={(el) => {
            lines.current[i] = el;
          }}
          position={s.at}
        >
          <mesh>
            <boxGeometry args={[s.len, 0.012, 0.012]} />
            <meshBasicMaterial color="#9ff4ff" />
          </mesh>
          <mesh>
            <planeGeometry args={[s.len, 0.12]} />
            <meshBasicMaterial color="#3ec8ff" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
    </>
  );
}

export default function Bedroom({ clockRef }: { clockRef: Clock }) {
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
        {BUGS.map((d, i) => (
          <Crawler key={i} def={d} clockRef={clockRef}>
            <BedBug halo={halo} />
          </Crawler>
        ))}
        <Seams clockRef={clockRef} />
      </group>
      <Puff clockRef={clockRef} at={[-1.3, 0.85, 0.2]} from={treatAt(0)} tex={mist} />
      <Puff clockRef={clockRef} at={[0.8, 1.45, -1.8]} from={treatAt(1)} tex={mist} />
      <Puff clockRef={clockRef} at={[0.6, 0.32, 0.4]} from={treatAt(2)} tex={mist} />
    </>
  );
}

"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed } from "../timeline";
import { Stream, Tube, XShell, rand, usePart, type ModelProps } from "../parts";

/* Plumbing — tiled wall hiding the pipes (X-ray reveals them), pedestal basin, tap, valve and drain trap */
const SUPPLY: [number, number, number][] = [
  [-0.75, 2.2, -0.27], [-0.75, 1.6, -0.27], [-0.75, 1.15, -0.27], [-0.3, 1.12, -0.27], [0.25, 1.12, -0.27], [0.25, 1.06, -0.18],
];
const TRAP: [number, number, number][] = [
  [0.25, 0.74, 0], [0.25, 0.58, 0], [0.28, 0.5, -0.02], [0.32, 0.56, -0.1], [0.32, 0.6, -0.22], [0.32, 0.6, -0.3],
];
const JOINT: [number, number, number] = [-0.75, 1.15, -0.27];

export default function Plumbing({ clock, focus }: ModelProps) {
  const joint = usePart("joint", focus, clock, "#8a4b2a", "#cfd6d2");
  const valve = usePart("valve", focus, clock, "#7a3a2a", "#c94a3a");
  const tap = usePart("tap", focus, clock, "#8b8670", "#e9eff0");
  const drain = usePart("drain", focus, clock, "#6b5636", "#eef0ec");
  const water = useRef<THREE.Mesh>(null);
  const waterMat = useRef<THREE.MeshStandardMaterial>(null);
  const wheel = useRef<THREE.Group>(null);
  const murky = new THREE.Color("#7d6b45");
  const clear = new THREE.Color("#8fd6ea");

  useFrame((_, dt) => {
    const c = clock.current;
    const f = fixed(c);
    if (wheel.current && c.phase === 3) wheel.current.rotation.z += dt * 4;
    // a blocked drain leaves dirty water standing in the basin
    if (water.current) {
      const blocked = focus.includes("drain") ? 1 - f : 0.15 * (1 - f);
      water.current.visible = blocked > 0.02;
      water.current.scale.set(1, 1, 1).multiplyScalar(0.6 + blocked * 0.4);
    }
    if (waterMat.current) waterMat.current.color.copy(murky).lerp(clear, f);
  });

  return (
    <group>
      {/* tiled wall cover over the pipes */}
      <XShell size={[2.3, 1.75, 0.12]} position={[-0.2, 1.38, -0.27]} color="#e3ebe6" radius={0.02} clock={clock} />

      {/* ── pipes inside the wall ── */}
      <Tube points={SUPPLY} radius={0.03}>
        <meshStandardMaterial color="#c9cfcc" metalness={0.6} roughness={0.35} />
      </Tube>
      <mesh position={JOINT}>
        <sphereGeometry args={[0.055, 18, 18]} />
        <meshStandardMaterial ref={joint} metalness={0.5} roughness={0.5} />
      </mesh>
      <group ref={wheel} position={[-0.75, 1.62, -0.2]}>
        <mesh>
          <torusGeometry args={[0.08, 0.015, 8, 24]} />
          <meshStandardMaterial ref={valve} roughness={0.5} />
        </mesh>
        <mesh rotation-z={Math.PI / 4}>
          <boxGeometry args={[0.16, 0.015, 0.015]} />
          <meshStandardMaterial color="#7a3a2a" />
        </mesh>
      </group>
      <mesh position={[-0.75, 1.62, -0.25]}>
        <cylinderGeometry args={[0.04, 0.04, 0.09, 12]} />
        <meshStandardMaterial color="#b9a36a" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* ── pedestal basin ── */}
      <group position={[0.25, 0, 0]}>
        <mesh position={[0, 0.38, -0.05]}>
          <cylinderGeometry args={[0.1, 0.14, 0.76, 24]} />
          <meshStandardMaterial color="#f7f8f5" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.36, 0.26, 0.16, 32]} />
          <meshStandardMaterial color="#f7f8f5" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.012, 32]} />
          <meshStandardMaterial color="#dde5e1" roughness={0.3} />
        </mesh>
        <mesh ref={water} position={[0, 0.905, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.01, 32]} />
          <meshStandardMaterial ref={waterMat} transparent opacity={0.85} roughness={0.1} />
        </mesh>
        {/* tap */}
        <group position={[0, 1.0, -0.2]}>
          <mesh position={[0, -0.04, 0]}>
            <cylinderGeometry args={[0.025, 0.03, 0.12, 14]} />
            <meshStandardMaterial ref={tap} metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.03, 0.06]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.02, 0.02, 0.14, 12]} />
            <meshStandardMaterial color="#dfe6e8" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.07, -0.01]}>
            <boxGeometry args={[0.12, 0.02, 0.03]} />
            <meshStandardMaterial color="#dfe6e8" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      </group>
      <Tube points={TRAP} radius={0.028}>
        <meshStandardMaterial ref={drain} roughness={0.5} />
      </Tube>

      {/* leak inside the wall at the joint */}
      {focus.includes("joint") && (
        <Stream
          count={10}
          color="#9fdcff"
          size={0.04}
          path={(k, i, o) => o.set(JOINT[0] + (rand(i, 5) - 0.5) * 0.06, JOINT[1] - 0.06 - k * 1.05, JOINT[2] + 0.02)}
          visible={() => (clock.current.phase <= 2 ? 0.9 : 0)}
        />
      )}
      {/* dripping tap while faulty → clean running water once fixed */}
      <Stream
        count={6}
        color="#9fdcff"
        size={0.04}
        path={(k, i, o) => o.set(0.25, 0.99 - ((k + i / 6) % 1) * 0.09, -0.07)}
        visible={() => (focus.includes("tap") && clock.current.phase <= 2 ? 0.95 : 0)}
      />
      <Stream
        count={30}
        color="#bff4ff"
        size={0.03}
        path={(k, i, o) => o.set(0.25 + (rand(i, 6) - 0.5) * 0.02, 0.99 - k * 0.09, -0.07)}
        visible={() => (clock.current.phase === 4 && clock.current.p > 0.3 ? 0.95 : 0)}
      />
    </group>
  );
}

"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed } from "../timeline";
import { Stream, Tube, XShell, rand, usePart, useStatusLed, type ModelProps } from "../parts";

/* Washing machine — front loader: drum, motor + pulley, drain pump, inlet valve */
const DRAIN_HOSE: [number, number, number][] = [
  [-0.3, 0.12, -0.2], [-0.42, 0.1, -0.46], [-0.62, 0.3, -0.52], [-0.72, 0.6, -0.5], [-0.8, 0.5, -0.45],
];
const INLET_HOSE: [number, number, number][] = [
  [0.3, 0.9, -0.42], [0.34, 1.05, -0.5], [0.45, 1.3, -0.52], [0.5, 1.4, -0.48],
];
const CLOTHES = ["#8dbf9f", "#c94a3a", "#f0d28a", "#5b7fa8", "#f6f3ea"];

export default function Washer({ clock, focus }: ModelProps) {
  const drum = usePart("drum", focus, clock, "#7d7060", "#cdd5d2");
  const motor = usePart("motor", focus, clock, "#4a3a2a", "#3e7a5c");
  const pump = usePart("pump", focus, clock, "#5e4b2c", "#2f6553");
  const inlet = usePart("inlet", focus, clock, "#6b4a2a", "#5b7fa8");
  const led = useStatusLed(clock, "#ff5a3c", "#5fd38d", true);
  const spin = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);

  useFrame(({ clock: three }, dt) => {
    const c = clock.current;
    const f = fixed(c);
    const t = three.elapsedTime;
    if (spin.current) {
      // faulty: jerks back and forth · fixed: smooth fast spin
      if (f < 0.05) spin.current.rotation.z = Math.sin(t * 3) * 0.4;
      else spin.current.rotation.z += dt * (2 + f * 14);
    }
    // an unbalanced drum shakes the whole machine
    if (body.current) {
      const shake = focus.includes("drum") || focus.includes("motor") ? (1 - f) * 0.012 : 0;
      body.current.position.x = Math.sin(t * 40) * shake;
    }
  });

  return (
    <group ref={body}>
      <XShell size={[0.9, 1.0, 0.85]} position={[0, 0.5, 0]} color="#f6f7f4" radius={0.06} clock={clock} />
      {/* control panel */}
      <mesh position={[0, 0.93, 0.43]}>
        <boxGeometry args={[0.8, 0.1, 0.01]} />
        <meshStandardMaterial color="#173d32" roughness={0.5} />
      </mesh>
      <mesh position={[0.22, 0.93, 0.437]}>
        <boxGeometry args={[0.16, 0.05, 0.01]} />
        <meshStandardMaterial ref={led} color="#111" toneMapped={false} />
      </mesh>
      <mesh position={[-0.22, 0.93, 0.44]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.035, 0.035, 0.02, 20]} />
        <meshStandardMaterial color="#c9d1cc" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* door */}
      <mesh position={[0, 0.47, 0.43]}>
        <torusGeometry args={[0.27, 0.035, 14, 40]} />
        <meshStandardMaterial color="#c9d1cc" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.47, 0.43]}>
        <circleGeometry args={[0.25, 40]} />
        <meshStandardMaterial color="#bfe0ea" transparent opacity={0.28} roughness={0.05} />
      </mesh>

      {/* ── drum with clothes ── */}
      <group ref={spin} position={[0, 0.47, 0]}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.3, 0.3, 0.6, 32, 1, true]} />
          <meshStandardMaterial ref={drum} metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        {CLOTHES.map((col, i) => (
          <mesh key={col} position={[Math.cos(i * 1.3) * 0.17, Math.sin(i * 1.3) * 0.17 - 0.04, (i % 2 ? 0.08 : -0.1)]}>
            <sphereGeometry args={[0.08 + (i % 3) * 0.015, 12, 12]} />
            <meshStandardMaterial color={col} roughness={0.9} />
          </mesh>
        ))}
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation-z={(i * Math.PI * 2) / 3} position={[0, 0, 0]}>
            <boxGeometry args={[0.03, 0.56, 0.5]} />
            <meshStandardMaterial color="#b8c2be" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
      </group>
      {/* pulley + motor (back) */}
      <mesh position={[0, 0.47, -0.34]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.22, 0.22, 0.03, 32]} />
        <meshStandardMaterial color="#8a948f" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.14, -0.3]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.07, 0.22, 20]} />
        <meshStandardMaterial ref={motor} roughness={0.5} />
      </mesh>
      {/* drain pump + hose */}
      <mesh position={[-0.3, 0.1, 0.22]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.06, 0.06, 0.12, 18]} />
        <meshStandardMaterial ref={pump} roughness={0.5} />
      </mesh>
      <Tube points={DRAIN_HOSE} radius={0.025}>
        <meshStandardMaterial color="#9aa49f" roughness={0.6} />
      </Tube>
      {/* inlet valve + hose */}
      <mesh position={[0.3, 0.88, -0.38]}>
        <boxGeometry args={[0.1, 0.07, 0.07]} />
        <meshStandardMaterial ref={inlet} roughness={0.5} />
      </mesh>
      <Tube points={INLET_HOSE} radius={0.02}>
        <meshStandardMaterial color="#5b7fa8" roughness={0.5} />
      </Tube>

      {/* water drains out once the pump works */}
      <Stream
        count={24}
        color="#9fdcff"
        size={0.035}
        path={(k, i, o) => {
          const p = DRAIN_HOSE;
          const s = k * (p.length - 1);
          const j = Math.min(p.length - 2, Math.floor(s));
          const u = s - j;
          o.set(p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u + (rand(i, 7) - 0.5) * 0.02, p[j][2] + (p[j + 1][2] - p[j][2]) * u);
        }}
        visible={() => (clock.current.phase === 3 ? clock.current.p : clock.current.phase === 4 ? 0.8 : 0)}
      />
      {/* water filling in through the inlet */}
      <Stream
        count={16}
        color="#bff4ff"
        size={0.03}
        path={(k, i, o) => {
          const p = INLET_HOSE;
          const s = (1 - k) * (p.length - 1);
          const j = Math.min(p.length - 2, Math.floor(s));
          const u = s - j;
          o.set(p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u, p[j][2] + (rand(i, 8) - 0.5) * 0.01);
        }}
        visible={() => (clock.current.phase === 4 ? 0.8 : 0)}
      />
    </group>
  );
}

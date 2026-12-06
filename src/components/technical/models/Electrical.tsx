"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed } from "../timeline";
import { Stream, Tube, XShell, rand, usePart, useStatusLed, type ModelProps } from "../parts";

/* Electrical — distribution board + meter on the wall, wiring to a switchboard and a pendant bulb */
const WIRE_SOCKET: [number, number, number][] = [
  [-0.55, 0.82, -0.24], [-0.55, 0.62, -0.28], [0.1, 0.6, -0.29], [0.55, 0.62, -0.29], [0.55, 0.88, -0.29],
];
const WIRE_BULB: [number, number, number][] = [
  [-0.55, 1.88, -0.24], [-0.5, 2.3, -0.28], [0.2, 2.36, -0.28], [0.55, 2.34, -0.2], [0.55, 2.3, 0],
];
const MCB_X = [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3];
const TRIPPED = 2;

export default function Electrical({ clock, focus }: ModelProps) {
  const breaker = usePart("breaker", focus, clock, "#c0392b", "#2f6553");
  const busbar = usePart("busbar", focus, clock, "#4a2e1a", "#c98a55");
  const wiring = usePart("wiring", focus, clock, "#2b211b", "#c94a3a");
  const socket = usePart("socket", focus, clock, "#3a2f28", "#f6f3ea");
  const bulbMat = useRef<THREE.MeshStandardMaterial>(null);
  const bulbLight = useRef<THREE.PointLight>(null);
  const toggle = useRef<THREE.Mesh>(null);
  const meter = useStatusLed(clock, "#ff5a3c", "#5fd38d", true);

  useFrame(({ clock: three }) => {
    const c = clock.current;
    const f = fixed(c);
    const t = three.elapsedTime;
    // tripped breaker switches back up when repaired
    if (toggle.current) toggle.current.rotation.x = 0.9 - f * 1.8;
    // bulb flickers while the wiring is faulty, then glows steadily
    const flick = f < 0.6 ? (Math.sin(t * 23) * Math.sin(t * 7.3) > 0.1 ? 1 : 0.12) : 1;
    const glow = (0.35 + f * 0.65) * flick;
    if (bulbMat.current) bulbMat.current.emissiveIntensity = 0.4 + glow * 2.6;
    if (bulbLight.current) bulbLight.current.intensity = glow * 3;
  });

  const sparks = focus.includes("socket") || focus.includes("wiring");

  return (
    <group>
      {/* ── distribution board ── */}
      <group position={[-0.55, 1.35, -0.2]}>
        <XShell size={[0.9, 1.05, 0.2]} position={[0, 0, 0]} color="#ece8dd" radius={0.04} clock={clock} />
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[0.8, 0.95, 0.02]} />
          <meshStandardMaterial color="#26302c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.15, -0.04]}>
          <boxGeometry args={[0.78, 0.04, 0.02]} />
          <meshStandardMaterial color="#9aa5a0" metalness={0.6} roughness={0.4} />
        </mesh>
        {MCB_X.map((x, i) => (
          <group key={x} position={[x, 0.15, 0]}>
            <mesh>
              <boxGeometry args={[0.09, 0.22, 0.1]} />
              {i === TRIPPED ? (
                <meshStandardMaterial ref={breaker} roughness={0.5} />
              ) : (
                <meshStandardMaterial color="#f2efe6" roughness={0.5} />
              )}
            </mesh>
            {i === TRIPPED ? (
              <mesh ref={toggle} position={[0, 0, 0.06]}>
                <boxGeometry args={[0.03, 0.07, 0.03]} />
                <meshStandardMaterial color="#1d1d1d" />
              </mesh>
            ) : (
              <mesh position={[0, 0.03, 0.06]} rotation-x={-0.9}>
                <boxGeometry args={[0.03, 0.07, 0.03]} />
                <meshStandardMaterial color="#1d1d1d" />
              </mesh>
            )}
          </group>
        ))}
        <mesh position={[0, -0.2, -0.03]}>
          <boxGeometry args={[0.7, 0.05, 0.03]} />
          <meshStandardMaterial ref={busbar} metalness={0.7} roughness={0.3} />
        </mesh>
        {[-0.25, -0.1, 0.05, 0.2].map((x) => (
          <mesh key={x} position={[x, -0.05, -0.02]}>
            <cylinderGeometry args={[0.008, 0.008, 0.26, 6]} />
            <meshStandardMaterial color={x < 0 ? "#c94a3a" : "#2b2b2b"} />
          </mesh>
        ))}
      </group>

      {/* ── energy meter ── */}
      <group position={[-1.28, 1.55, -0.24]}>
        <mesh>
          <boxGeometry args={[0.36, 0.48, 0.14]} />
          <meshStandardMaterial color="#f2efe6" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.08, 0.072]}>
          <boxGeometry args={[0.24, 0.1, 0.01]} />
          <meshStandardMaterial ref={meter} color="#111" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.1, 0.072]}>
          <circleGeometry args={[0.05, 20]} />
          <meshStandardMaterial color="#173d32" />
        </mesh>
      </group>

      {/* ── wiring ── */}
      <Tube points={WIRE_SOCKET} radius={0.018}>
        <meshStandardMaterial ref={wiring} roughness={0.6} />
      </Tube>
      <Tube points={WIRE_BULB} radius={0.014}>
        <meshStandardMaterial color="#2b2b2b" roughness={0.6} />
      </Tube>

      {/* ── switchboard + socket ── */}
      <group position={[0.55, 1.02, -0.3]}>
        <mesh>
          <boxGeometry args={[0.56, 0.3, 0.04]} />
          <meshStandardMaterial color="#f8f6f0" roughness={0.4} />
        </mesh>
        {[-0.18, -0.08, 0.02].map((x) => (
          <mesh key={x} position={[x, 0.03, 0.025]}>
            <boxGeometry args={[0.07, 0.12, 0.02]} />
            <meshStandardMaterial color="#e7e3d8" />
          </mesh>
        ))}
        <mesh position={[0.17, 0, 0.022]}>
          <circleGeometry args={[0.075, 24]} />
          <meshStandardMaterial ref={socket} roughness={0.6} />
        </mesh>
        {[-0.025, 0.025].map((x) => (
          <mesh key={x} position={[0.17 + x, 0.01, 0.026]}>
            <circleGeometry args={[0.012, 10]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        ))}
      </group>

      {/* ── pendant bulb ── */}
      <group position={[0.55, 2.0, 0]}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.3, 6]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.1, 24, 24]} />
          <meshStandardMaterial ref={bulbMat} color="#fff3d6" emissive="#ffd28a" emissiveIntensity={1} toneMapped={false} />
        </mesh>
        <pointLight ref={bulbLight} color="#ffd9a0" distance={3} intensity={1} />
      </group>

      {/* sparks at the socket while faulty */}
      {sparks && (
        <Stream
          count={20}
          color="#ffc46b"
          size={0.035}
          path={(k, i, o) => {
            const a = rand(i, 4) * Math.PI * 2;
            o.set(0.72 + Math.cos(a) * k * 0.25, 1.02 + Math.sin(a) * k * 0.25 - k * k * 0.15, -0.25 + k * 0.2);
          }}
          visible={(t) => (clock.current.phase <= 2 ? (Math.sin(t * 13) > 0 ? 1 : 0.2) : 0)}
        />
      )}
      {/* steady current pulses along the wire once fixed */}
      <Stream
        count={12}
        color="#8fffbf"
        size={0.04}
        path={(k, i, o) => {
          const p = WIRE_SOCKET;
          const s = ((k + i / 12) % 1) * (p.length - 1);
          const j = Math.min(p.length - 2, Math.floor(s));
          const u = s - j;
          o.set(p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u, p[j][2] + 0.03);
        }}
        visible={() => (clock.current.phase === 4 ? 0.9 : clock.current.phase === 3 ? clock.current.p : 0)}
      />
    </group>
  );
}

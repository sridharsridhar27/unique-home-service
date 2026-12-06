"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed, xray } from "../timeline";
import { Stream, Tube, rand, usePart, useStatusLed, type ModelProps } from "../parts";

/*
 * Fridge — a double-door (freezer on top) refrigerator, turned a little so its side and back show.
 *   fault → fridge door hangs ajar (worn gasket), dim yellow light, sweating food, thick frost
 *           in the freezer, water puddle on the floor
 *   X-ray → cabinet turns into a blueprint: compressor, condenser coil (back), evaporator coil
 *           (freezer) and thermostat
 *   fixed → cold gas pulses through the coils, door swings shut, bright cool light + cold mist
 */
const W = 0.8;
const H = 1.76;
const D = 0.68;
const FREEZER_H = 0.5;
const FRONT = D / 2;
const CONDENSER: [number, number, number][] = Array.from({ length: 14 }, (_, i) => [
  i % 2 ? 0.3 : -0.3,
  0.32 + i * 0.09,
  -FRONT - 0.03,
]);
const EVAPORATOR: [number, number, number][] = Array.from({ length: 6 }, (_, i) => [
  i % 2 ? 0.28 : -0.28,
  H - 0.12 - i * 0.06,
  -FRONT + 0.06,
]);
const FOOD: [number, number, number, number, number, number, string][] = [
  // x, y, z, w, h, d, colour
  [-0.2, 0.52, 0.0, 0.12, 0.2, 0.1, "#f6f3ea"], // milk carton
  [0.0, 0.5, 0.04, 0.08, 0.17, 0.08, "#8dbf9f"], // bottle
  [0.16, 0.5, -0.04, 0.16, 0.1, 0.12, "#f0d28a"], // box
  [-0.18, 0.86, 0.02, 0.18, 0.09, 0.14, "#c94a3a"], // container
  [0.12, 0.87, 0.0, 0.12, 0.12, 0.12, "#5b7fa8"], // jar
];
const VEG: [number, number, number, string][] = [
  [-0.18, 0.2, 0.05, "#d8432f"], [-0.06, 0.2, 0.08, "#d8432f"], [0.08, 0.2, 0.04, "#4d8a69"], [0.2, 0.2, 0.06, "#f0a23a"],
];

export default function Fridge({ clock, focus }: ModelProps) {
  const compressor = usePart("compressor", focus, clock, "#5a3a22", "#23302b");
  const condenser = usePart("condenser", focus, clock, "#7d6a48", "#1f2522");
  const gasket = usePart("gasket", focus, clock, "#8a5a2a", "#2b2f2d");
  const thermostat = usePart("thermostat", focus, clock, "#7a2a1e", "#3e7a5c");
  const display = useStatusLed(clock, "#ff5a3c", "#5fe0ff", true);
  const cabinet = useRef<THREE.MeshStandardMaterial>(null);
  const doorMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const fridgeDoor = useRef<THREE.Group>(null);
  const frost = useRef<THREE.Group>(null);
  const puddle = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const liner = useRef<THREE.MeshStandardMaterial>(null);
  const pulses = useRef<THREE.Group>(null);
  const warmLight = useMemo(() => new THREE.Color("#ffcf7a"), []);
  const coolLight = useMemo(() => new THREE.Color("#e6f7ff"), []);
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3([...CONDENSER, ...EVAPORATOR.slice().reverse()].map((p) => new THREE.Vector3(...p))),
    []
  );

  const gasketFault = focus.includes("gasket");
  const frostFault = focus.includes("frost") || focus.includes("thermostat");

  useFrame(({ clock: three }) => {
    const c = clock.current;
    const f = fixed(c);
    const x = xray(c);
    const t = three.elapsedTime;
    // cabinet + doors become see-through during the X-ray
    if (cabinet.current) cabinet.current.opacity = 1 - x * 0.88;
    doorMats.current.forEach((m) => {
      if (m) m.opacity = 1 - x * 0.85;
    });
    // worn gasket: the fridge door won't stay shut
    if (fridgeDoor.current) {
      const open = gasketFault ? 0.75 + Math.sin(t * 1.3) * 0.05 : 0.45;
      fridgeDoor.current.rotation.y = -open * (1 - f);
    }
    if (frost.current) {
      const s = frostFault ? 1 - f * 0.95 : 0.45 * (1 - f) + 0.02;
      frost.current.scale.set(1, Math.max(0.02, s), 1);
      frost.current.visible = s > 0.03;
    }
    if (puddle.current) puddle.current.opacity = (gasketFault ? 0.7 : 0.35) * (1 - f);
    if (light.current) {
      light.current.color.copy(warmLight).lerp(coolLight, f);
      light.current.intensity = 0.5 + f * 2.2;
    }
    if (liner.current) liner.current.emissiveIntensity = 0.05 + f * 0.25;
    // refrigerant pulses travel around the coils while repairing / running
    if (pulses.current) {
      const on = c.phase === 3 ? c.p : c.phase === 4 ? 1 - Math.min(1, c.p * 2.2) * 0.6 : 0;
      pulses.current.children.forEach((m, i) => {
        m.position.copy(curve.getPointAt((t * 0.12 + i / 10) % 1));
        ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = on;
      });
    }
  });

  const doorMat = (i: number) => (
    <meshStandardMaterial
      ref={(m) => {
        doorMats.current[i] = m;
      }}
      color="#dfe5e2"
      metalness={0.45}
      roughness={0.3}
      transparent
    />
  );

  return (
    <group position={[0.05, 0, 0.22]} rotation-y={0.18}>
      {/* ── cabinet: back, sides, top, bottom (open at the front) ── */}
      {[
        [0, H / 2, -FRONT + 0.015, W, H, 0.03],
        [-W / 2 + 0.015, H / 2, 0, 0.03, H, D],
        [W / 2 - 0.015, H / 2, 0, 0.03, H, D],
        [0, H - 0.015, 0, W, 0.03, D],
        [0, 0.05, 0, W, 0.1, D],
        [0, H - FREEZER_H, 0, W - 0.03, 0.04, D - 0.03],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          {i === 0 ? (
            <meshStandardMaterial ref={cabinet} color="#dfe5e2" metalness={0.45} roughness={0.3} transparent />
          ) : (
            <meshStandardMaterial
              ref={(m) => {
                doorMats.current[10 + i] = m;
              }}
              color="#dfe5e2"
              metalness={0.45}
              roughness={0.3}
              transparent
            />
          )}
        </mesh>
      ))}
      {/* inner liner (glows cool when working) */}
      <mesh position={[0, 0.65, -FRONT + 0.035]}>
        <planeGeometry args={[W - 0.05, 1.08]} />
        <meshStandardMaterial ref={liner} color="#f4f7f5" emissive="#dff6ff" emissiveIntensity={0.05} />
      </mesh>
      <pointLight ref={light} position={[0, 1.05, 0.1]} distance={1.4} intensity={0.5} />

      {/* shelves + food */}
      {[0.4, 0.76].map((y) => (
        <mesh key={y} position={[0, y, -0.02]}>
          <boxGeometry args={[W - 0.06, 0.012, D - 0.1]} />
          <meshStandardMaterial color="#d8efe6" transparent opacity={0.5} />
        </mesh>
      ))}
      {FOOD.map(([x, y, z, w, h, d, col], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={col} roughness={0.6} />
        </mesh>
      ))}
      {VEG.map(([x, y, z, col], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color={col} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.14, 0.02]}>
        <boxGeometry args={[W - 0.06, 0.012, D - 0.1]} />
        <meshStandardMaterial color="#d8efe6" transparent opacity={0.5} />
      </mesh>
      {/* thermostat dial */}
      <mesh position={[0.26, H - FREEZER_H - 0.06, 0.12]}>
        <boxGeometry args={[0.16, 0.06, 0.08]} />
        <meshStandardMaterial ref={thermostat} roughness={0.5} />
      </mesh>

      {/* freezer: frost + ice tray + evaporator coil */}
      <group ref={frost} position={[0, H - FREEZER_H + 0.02, 0]}>
        {[
          [-0.22, 0.08, -0.1, 0.24, 0.16],
          [0.08, 0.1, -0.15, 0.36, 0.2],
          [0.25, 0.06, 0.08, 0.18, 0.12],
          [-0.12, 0.05, 0.12, 0.26, 0.1],
        ].map(([x, y, z, w, h], i) => (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[w, h, w * 0.8]} />
            <meshStandardMaterial color="#f4fbff" roughness={0.95} />
          </mesh>
        ))}
      </group>
      <mesh position={[-0.12, H - FREEZER_H + 0.08, 0.06]}>
        <boxGeometry args={[0.22, 0.04, 0.12]} />
        <meshStandardMaterial color="#bfe0ea" transparent opacity={0.8} />
      </mesh>
      <Tube points={EVAPORATOR} radius={0.01}>
        <meshStandardMaterial color="#9aa5a0" metalness={0.6} roughness={0.35} />
      </Tube>

      {/* back: compressor + condenser coil */}
      <mesh position={[0.18, 0.16, -FRONT + 0.1]} scale={[1, 0.85, 1]}>
        <sphereGeometry args={[0.13, 20, 20]} />
        <meshStandardMaterial ref={compressor} roughness={0.4} metalness={0.3} />
      </mesh>
      <Tube points={CONDENSER} radius={0.011}>
        <meshStandardMaterial ref={condenser} roughness={0.6} />
      </Tube>
      <group ref={pulses}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.025, 10, 10]} />
            <meshBasicMaterial color="#7ff0ff" transparent opacity={0} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* ── doors (hinged on the left, so an open door reveals the inside) ── */}
      {/* freezer door + display */}
      <group position={[-W / 2, H - FREEZER_H / 2, FRONT]}>
        <mesh position={[W / 2, 0, 0.025]}>
          <boxGeometry args={[W, FREEZER_H - 0.02, 0.05]} />
          {doorMat(0)}
        </mesh>
        <mesh position={[W - 0.07, -0.05, 0.06]}>
          <boxGeometry args={[0.025, 0.24, 0.03]} />
          <meshStandardMaterial color="#9aa5a0" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[W / 2 - 0.12, 0.08, 0.052]}>
          <boxGeometry args={[0.16, 0.06, 0.005]} />
          <meshStandardMaterial ref={display} color="#111" toneMapped={false} />
        </mesh>
      </group>
      {/* fridge door (swings open when the gasket is worn) */}
      <group ref={fridgeDoor} position={[-W / 2, (H - FREEZER_H) / 2 + 0.04, FRONT]}>
        <mesh position={[W / 2, 0, 0.025]}>
          <boxGeometry args={[W, H - FREEZER_H - 0.1, 0.05]} />
          {doorMat(1)}
        </mesh>
        {/* gasket frame on the inside of the door */}
        {[
          [W / 2, (H - FREEZER_H) / 2 - 0.08, W - 0.04, 0.025],
          [W / 2, -(H - FREEZER_H) / 2 + 0.08, W - 0.04, 0.025],
          [W - 0.03, 0, 0.025, H - FREEZER_H - 0.14],
          [0.03, 0, 0.025, H - FREEZER_H - 0.14],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, -0.005]}>
            <boxGeometry args={[w, h, 0.02]} />
            {i === 2 ? <meshStandardMaterial ref={gasket} roughness={0.8} /> : <meshStandardMaterial color="#2b2f2d" roughness={0.8} />}
          </mesh>
        ))}
        <mesh position={[W - 0.07, 0.3, 0.06]}>
          <boxGeometry args={[0.025, 0.36, 0.03]} />
          <meshStandardMaterial color="#9aa5a0" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* door shelf with eggs */}
        <mesh position={[W / 2, 0.15, -0.05]}>
          <boxGeometry args={[W - 0.12, 0.012, 0.07]} />
          <meshStandardMaterial color="#d8efe6" transparent opacity={0.6} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0.15 + i * 0.1, 0.19, -0.05]} scale={[1, 1.25, 1]}>
            <sphereGeometry args={[0.03, 12, 12]} />
            <meshStandardMaterial color="#f3e7d2" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* water puddle on the floor (leaking door seal) */}
      <mesh position={[0.12, 0.004, FRONT + 0.24]} rotation-x={-Math.PI / 2} scale={[1.4, 1, 1]}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial ref={puddle} color="#9fdcff" transparent opacity={0.5} roughness={0.05} metalness={0.2} />
      </mesh>

      {/* warm air drifting in through the open door while faulty */}
      <Stream
        count={22}
        color="#ffb27a"
        size={0.05}
        speed={0.35}
        soft
        path={(k, i, o) => o.set(W / 2 - 0.05 - rand(i, 31) * 0.35, 0.3 + rand(i, 32) * 0.8, FRONT + 0.35 - k * 0.4)}
        visible={() => (clock.current.phase <= 2 ? 0.55 : 0)}
      />
      {/* cold mist inside once repaired */}
      <Stream
        count={40}
        color="#e6f7ff"
        size={0.09}
        speed={0.25}
        soft
        path={(k, i, o) => {
          const a = k * Math.PI * 2 + rand(i, 9) * 6;
          o.set(Math.cos(a) * 0.28, 0.2 + ((k + rand(i, 10)) % 1) * 1.0, Math.sin(a) * 0.2);
        }}
        visible={() => {
          const c = clock.current;
          return c.phase === 3 ? c.p * 0.5 : c.phase === 4 ? 0.5 : 0;
        }}
      />
    </group>
  );
}

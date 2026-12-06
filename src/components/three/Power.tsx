"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { C } from "./palette";
import { Particles } from "./Fx";

/*
 * Electrical services — "Power to the home" (exterior, left side of the island).
 *
 * Sequence while the tour features electrical (t = seconds since it started):
 *   0.00 – 0.25  the whole house dims to a blackout
 *   0.25 – 1.00  current pulses run along the service wire from the pole to the meter
 *   0.60 – 1.20  meter display lights digit by digit, panel door opens, breakers flip ON
 *   0.95 – 2.20  lights come back one by one: street lamp → bollards → sconces → LED strips → windows
 */

export type PowerState = { on: boolean; t0: number };

/** how bright a light should be right now (1 = normal) */
export function powerFactor(p: PowerState, t: number, delay: number) {
  if (!p.on) return 1;
  const s = t - p.t0;
  if (s < 0.25) return 1 - (s / 0.25) * 0.88; // dip to blackout
  const up = THREE.MathUtils.clamp((s - 0.95 - delay) / 0.3, 0, 1);
  return 0.12 + up * 1.5; // come back slightly brighter than normal ("power on")
}

/** Sets a material's emissiveIntensity = base × powerFactor every frame */
export function usePoweredEmissive(
  mat: RefObject<THREE.MeshStandardMaterial | null>,
  power: RefObject<PowerState> | undefined,
  base: number,
  delay: number
) {
  useFrame(({ clock }) => {
    if (!mat.current || !power?.current) return;
    mat.current.emissiveIntensity = base * powerFactor(power.current, clock.elapsedTime, delay);
  });
}

/** A simple glowing strip / lamp that follows the power sequence */
export function PoweredGlow({
  power,
  delay,
  base,
  position,
  size,
}: {
  power: RefObject<PowerState>;
  delay: number;
  base: number;
  position: [number, number, number];
  size: [number, number, number];
}) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  usePoweredEmissive(mat, power, base, delay);
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial ref={mat} color={C.glow} emissive={C.glow} emissiveIntensity={base} toneMapped={false} />
    </mesh>
  );
}

/* ───────── layout (island / model space) ───────── */
export const POLE_POS: [number, number, number] = [-1.95, 0.05, 0.02];
const POLE_H = 1.55;
const POLE_TOP: [number, number, number] = [POLE_POS[0] + 0.1, POLE_POS[1] + POLE_H - 0.06, POLE_POS[2]];
/** where the service wire meets the house (left wall, front portion) */
const ATTACH: [number, number, number] = [-1.235, 1.2, 0.43];
/** meter board centre on the left wall */
const METER: [number, number, number] = [-1.235, 0.72, 0.43];

/* ───────── Pole + street lamp ───────── */
function Pole({ power }: { power: RefObject<PowerState> }) {
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  usePoweredEmissive(lamp, power, 1.6, 0);
  return (
    <group position={POLE_POS}>
      {/* tapered concrete pole */}
      <mesh position={[0, POLE_H / 2, 0]}>
        <cylinderGeometry args={[0.022, 0.038, POLE_H, 14]} />
        <meshStandardMaterial color={C.pale} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.06, 0.07, 0.06, 16]} />
        <meshStandardMaterial color={C.forest} roughness={0.6} />
      </mesh>
      {/* cross-arm + insulators */}
      <mesh position={[0, POLE_H - 0.08, 0]}>
        <boxGeometry args={[0.04, 0.03, 0.36]} />
        <meshStandardMaterial color={C.forest} roughness={0.5} metalness={0.3} />
      </mesh>
      {[-0.14, 0.1, 0.14].map((z, i) => (
        <group key={z} position={[i === 1 ? 0.1 : 0, POLE_H - 0.045, i === 1 ? 0 : z]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.016, 0.05, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
          {[0.005, 0.02].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.016, 0.004, 6, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.2} />
            </mesh>
          ))}
        </group>
      ))}
      {/* line wires running off to the back (the grid) */}
      {[-0.14, 0.14].map((z) => (
        <mesh key={z} position={[-0.2, POLE_H - 0.02, z]} rotation-z={Math.PI / 2 + 0.25}>
          <cylinderGeometry args={[0.003, 0.003, 0.45, 6]} />
          <meshStandardMaterial color={C.forest} />
        </mesh>
      ))}
      {/* street lamp arm + head */}
      <mesh position={[0.12, POLE_H - 0.32, 0]} rotation-z={-Math.PI / 2.4}>
        <cylinderGeometry args={[0.008, 0.008, 0.26, 8]} />
        <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.35} />
      </mesh>
      <group position={[0.24, POLE_H - 0.29, 0]}>
        <RoundedBox args={[0.11, 0.03, 0.07]} radius={0.01} smoothness={2}>
          <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, -0.017, 0]}>
          <boxGeometry args={[0.085, 0.006, 0.05]} />
          <meshStandardMaterial ref={lamp} color={C.glow} emissive={C.glow} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ───────── Overhead service wire + current pulses ───────── */
function ServiceWire({ on }: { on: boolean }) {
  const { curve, tube } = useMemo(() => {
    const a = new THREE.Vector3(...POLE_TOP);
    const b = new THREE.Vector3(...ATTACH);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.22; // sag
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    return { curve: c, tube: new THREE.TubeGeometry(c, 40, 0.005, 6, false) };
  }, []);

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const path = (k: number): [number, number, number] => {
    if (k < 0.75) {
      curve.getPoint(k / 0.75, tmp);
      return [tmp.x, tmp.y, tmp.z];
    }
    // down the wall conduit into the meter
    const d = (k - 0.75) / 0.25;
    return [ATTACH[0], ATTACH[1] - d * (ATTACH[1] - METER[1] - 0.16), ATTACH[2]];
  };

  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial color={C.forest} roughness={0.5} />
      </mesh>
      {/* wall conduit from the wire down to the meter */}
      <mesh position={[ATTACH[0], (ATTACH[1] + METER[1] + 0.16) / 2, ATTACH[2]]}>
        <boxGeometry args={[0.016, ATTACH[1] - METER[1] - 0.16, 0.016]} />
        <meshStandardMaterial color={C.pale} roughness={0.5} />
      </mesh>
      {/* glowing current pulses */}
      <Particles on={on} count={12} life={0.75} size={0.016} color={C.glow} glow path={path} />
      <Particles on={on} count={6} life={0.75} size={0.028} color="#fff6d8" glow opacity={0.35} path={path} />
    </group>
  );
}

/* ───────── Smart meter + main distribution board on the left wall ───────── */
function MeterBoard({ power }: { power: RefObject<PowerState> }) {
  const digits = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const door = useRef<THREE.Group>(null);
  const breakers = useRef<(THREE.Mesh | null)[]>([]);
  const bar = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const p = power.current;
    const t = clock.elapsedTime;
    const s = p?.on ? t - p.t0 : 99; // 99 = steady "normal" state
    const powered = !p?.on || s > 0.6;
    digits.current.forEach((m, i) => {
      if (!m) return;
      const lit = !p?.on ? 1 : THREE.MathUtils.clamp((s - 0.6 - i * 0.08) / 0.1, 0, 1);
      m.emissiveIntensity = 0.1 + lit * 1.8;
    });
    if (led.current) led.current.emissiveIntensity = powered ? (Math.sin(t * 7) > 0 ? 2.2 : 0.4) : 0.05;
    const open = p?.on ? THREE.MathUtils.clamp((s - 0.45) / 0.3, 0, 1) : 0;
    if (door.current) door.current.rotation.y = -open * 1.6;
    breakers.current.forEach((b, i) => {
      if (!b) return;
      const k = p?.on ? THREE.MathUtils.clamp((s - 0.7 - i * 0.07) / 0.08, 0, 1) : 1;
      b.rotation.x = 0.45 - k * 0.9;
    });
    if (bar.current) {
      const usage = p?.on ? THREE.MathUtils.clamp((s - 0.9) / 0.8, 0, 1) : 0.55;
      bar.current.scale.x = Math.max(0.02, usage);
    }
  });

  return (
    // faces -x (out of the left wall)
    <group position={METER} rotation-y={-Math.PI / 2}>
      {/* weatherproof backing plate */}
      <RoundedBox args={[0.3, 0.38, 0.015]} radius={0.01} smoothness={2} position={[0, 0, -0.005]}>
        <meshStandardMaterial color={C.forest} roughness={0.45} metalness={0.2} />
      </RoundedBox>

      {/* smart meter (top) */}
      <group position={[0, 0.08, 0.025]}>
        <RoundedBox args={[0.17, 0.15, 0.05]} radius={0.012} smoothness={3}>
          <meshStandardMaterial color={C.ivory} roughness={0.3} />
        </RoundedBox>
        <mesh position={[0, 0.02, 0.026]}>
          <boxGeometry args={[0.12, 0.045, 0.002]} />
          <meshStandardMaterial color="#0f1f1a" roughness={0.2} />
        </mesh>
        {/* 5 display digits */}
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[-0.044 + i * 0.022, 0.02, 0.028]}>
            <boxGeometry args={[0.014, 0.026, 0.001]} />
            <meshStandardMaterial
              ref={(m) => {
                digits.current[i] = m;
              }}
              color="#0f1f1a"
              emissive="#9dffc8"
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        ))}
        {/* usage bar */}
        <mesh position={[0, -0.022, 0.027]}>
          <boxGeometry args={[0.12, 0.008, 0.001]} />
          <meshStandardMaterial color={C.pale} />
        </mesh>
        <mesh ref={bar} position={[-0.06, -0.022, 0.028]}>
          <boxGeometry args={[0.12, 0.008, 0.001]} />
          <meshStandardMaterial color={C.sage} emissive={C.sage} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        {/* pulse LED */}
        <mesh position={[0.065, -0.05, 0.027]}>
          <sphereGeometry args={[0.006, 8, 8]} />
          <meshStandardMaterial ref={led} color="#ff6b5a" emissive="#ff6b5a" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      </group>

      {/* distribution board (bottom) with opening door + breakers */}
      <group position={[0, -0.1, 0.02]}>
        <RoundedBox args={[0.24, 0.13, 0.04]} radius={0.008} smoothness={2}>
          <meshStandardMaterial color={C.ivory} roughness={0.35} />
        </RoundedBox>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i} position={[-0.09 + i * 0.036, 0, 0.021]}>
            <mesh>
              <boxGeometry args={[0.028, 0.08, 0.008]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            <mesh
              ref={(m) => {
                breakers.current[i] = m;
              }}
              position={[0, 0.008, 0.008]}
            >
              <boxGeometry args={[0.012, 0.024, 0.01]} />
              <meshStandardMaterial color={i === 0 ? "#c2463a" : C.forest} roughness={0.4} />
            </mesh>
          </group>
        ))}
        {/* door hinged on its left edge */}
        <group ref={door} position={[-0.12, 0, 0.022]}>
          <mesh position={[0.12, 0, 0.004]}>
            <boxGeometry args={[0.24, 0.13, 0.006]} />
            <meshStandardMaterial color={C.deepSage} roughness={0.4} />
          </mesh>
          {/* ⚡ mark */}
          <mesh position={[0.12, 0.01, 0.008]} rotation-z={Math.PI}>
            <circleGeometry args={[0.022, 3]} />
            <meshStandardMaterial color={C.glow} emissive={C.glow} emissiveIntensity={0.8} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Pole + service wire + meter board. `power` drives the house lights elsewhere. */
export default function PowerToHome({ on, power }: { on: boolean; power: RefObject<PowerState> }) {
  return (
    <group>
      <Pole power={power} />
      <ServiceWire on={on} />
      <MeterBoard power={power} />
    </group>
  );
}

"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { faultPulse, fixed, xray, type Clock } from "./timeline";

/*
 * Shared building blocks for every Technician X-ray model:
 *   XShell  – a solid casing that turns into a sage blueprint outline during the X-ray
 *   usePart – a part that starts dirty/faulty, pulses amber when diagnosed, then turns clean
 *   Stream  – a looping particle stream (air, water, gas, smoke, sparks)
 */
export type PartKey = string;
export type ClockRef = RefObject<Clock>;
export type ModelProps = { clock: ClockRef; focus: PartKey[] };

export const AMBER = new THREE.Color("#f0a23a");
export const GREEN = new THREE.Color("#5fd38d");
const tmp = new THREE.Color();

/* ── a solid shell that becomes a blueprint wireframe during the X-ray ── */
export function XShell({
  size,
  position,
  color,
  radius = 0.06,
  clock,
}: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
  radius?: number;
  clock: ClockRef;
}) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const line = useRef<THREE.LineBasicMaterial>(null);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)), [size]);
  useFrame(() => {
    const x = xray(clock.current);
    if (mat.current) {
      mat.current.opacity = 1 - 0.92 * x;
      mat.current.depthWrite = x < 0.4;
    }
    if (line.current) line.current.opacity = x * 0.95;
  });
  return (
    <group position={position}>
      <RoundedBox args={size} radius={radius} smoothness={4}>
        <meshStandardMaterial ref={mat} color={color} roughness={0.42} metalness={0.05} transparent />
      </RoundedBox>
      <lineSegments geometry={edges}>
        <lineBasicMaterial ref={line} color="#a8e0bd" transparent opacity={0} />
      </lineSegments>
    </group>
  );
}

/* ── a part that is dirty / faulty first, pulses amber when diagnosed, then turns clean ──
   returns a ref for the part's <meshStandardMaterial> */
export function usePart(key: PartKey, focus: PartKey[], clock: ClockRef, dirty: string, clean: string) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const from = useMemo(() => new THREE.Color(dirty), [dirty]);
  const to = useMemo(() => new THREE.Color(clean), [clean]);
  const isFocus = focus.includes(key);
  useFrame(({ clock: three }) => {
    const m = mat.current;
    if (!m) return;
    const c = clock.current;
    m.color.copy(from).lerp(to, fixed(c));
    const amber = isFocus ? faultPulse(c, three.elapsedTime) : 0;
    const greenFlash = isFocus && c.phase === 3 ? Math.sin(c.p * Math.PI) * 0.9 : 0;
    m.emissive.copy(AMBER).multiplyScalar(amber).add(tmp.copy(GREEN).multiplyScalar(greenFlash));
    m.emissiveIntensity = 1.4;
  });
  return mat;
}

/* soft round sprite (for smoke / steam), created once in the browser */
let softSprite: THREE.Texture | null = null;
export function getSoftSprite() {
  if (softSprite || typeof document === "undefined") return softSprite;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  softSprite = new THREE.CanvasTexture(c);
  return softSprite;
}

/* simple particle stream (cold air, water, drips) */
export function Stream({
  count,
  color,
  size,
  path,
  visible,
  soft = false,
  speed = 0.6,
}: {
  count: number;
  color: string;
  size: number;
  soft?: boolean;
  speed?: number;
  path: (k: number, i: number, out: THREE.Vector3) => void;
  visible: (t: number) => number; // returns opacity 0..1
}) {
  const positions = useMemo(() => new Float32Array(count * 3), [count]);
  const pts = useRef<THREE.Points>(null);
  const mat = useRef<THREE.PointsMaterial>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const p = pts.current;
    if (!p) return;
    const t = clock.elapsedTime;
    const attr = p.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      path((t * speed + i / count) % 1, i, v);
      attr.setXYZ(i, v.x, v.y, v.z);
    }
    attr.needsUpdate = true;
    if (mat.current) mat.current.opacity = visible(t);
  });
  return (
    <points ref={pts} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={mat}
        color={color}
        size={size}
        sizeAttenuation
        transparent
        depthWrite={false}
        opacity={0}
        alphaMap={soft ? getSoftSprite() : null}
      />
    </points>
  );
}

export const rand = (i: number, s: number) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** smooth tube (pipe, cable, hose, wire) through points; colour comes from the child material */
export function Tube({
  points,
  radius,
  children,
}: {
  points: [number, number, number][];
  radius: number;
  children: React.ReactNode;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.1);
    return new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), radius, 10);
  }, [points, radius]);
  return <mesh geometry={geo}>{children}</mesh>;
}

/** a light / LED that goes from a fault colour to a healthy colour (and can flicker while faulty) */
export function useStatusLed(clock: ClockRef, bad: string, good: string, flicker = false) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const from = useMemo(() => new THREE.Color(bad), [bad]);
  const to = useMemo(() => new THREE.Color(good), [good]);
  useFrame(({ clock: three }) => {
    const m = mat.current;
    if (!m) return;
    const f = fixed(clock.current);
    m.emissive.copy(from).lerp(to, f);
    const fl = flicker && f < 0.5 ? (Math.sin(three.elapsedTime * 31) > 0.3 ? 1 : 0.15) : 1;
    m.emissiveIntensity = (1.4 + f) * fl;
  });
  return mat;
}

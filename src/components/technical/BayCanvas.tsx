"use client";

import { useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { TECH, type TechId } from "./config";
import { MODELS } from "./models";
import type { PartKey } from "./parts";
import { clamp01, ease, type Clock } from "./timeline";

type ClockRef = RefObject<Clock>;

const DIR = new THREE.Vector3(0.32, 0.26, 1).normalize();
const UP = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _target = new THREE.Vector3();

/** Fits the subject in the free area between the HUD rows, on any canvas shape; glides between services. */
function Rig({ id }: { id: TechId }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  const center = useRef(new THREE.Vector3(...TECH[id].center));
  const radius = useRef(TECH[id].radius);
  useFrame(({ pointer, clock }) => {
    const cfg = TECH[id];
    center.current.lerp(_target.set(...cfg.center), 0.08);
    radius.current += (cfg.radius - radius.current) * 0.08;
    const CENTER = center.current;
    const RADIUS = radius.current;
    const cam = camera as THREE.PerspectiveCamera;
    // free area between the HUD rows (phones show the readings as a row under the status)
    const [padTop, padBottom] = size.width < 640 ? [112, 86] : [64, 80];
    const freeH = Math.max(120, size.height - padTop - padBottom);
    const vFov = (cam.fov * Math.PI) / 180 * (freeH / size.height);
    const hFov = 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * (size.width / size.height));
    const dist = Math.max(RADIUS / Math.sin(vFov / 2), RADIUS / Math.sin(hFov / 2)) * 0.9;
    // slow orbit sway + a touch of pointer parallax (desktop)
    const t = clock.elapsedTime;
    const yaw = Math.sin(t * 0.25) * 0.12 + pointer.x * 0.12;
    const pitch = Math.sin(t * 0.2) * 0.03 - pointer.y * 0.05;
    _dir.copy(DIR).applyAxisAngle(UP, yaw);
    _dir.y += pitch;
    cam.position.lerp(look.current.copy(CENTER).addScaledVector(_dir.normalize(), dist), 0.08);
    cam.lookAt(CENTER);
    cam.setViewOffset(size.width, size.height, 0, (padBottom - padTop) / 2, size.width, size.height);
    cam.updateProjectionMatrix();
  });
  return null;
}

/* vertical fade used by the scan glow (bright at the bottom, transparent at the top) */
const GRADIENT = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "#000");
  grad.addColorStop(1, "#fff");
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 64);
  return new THREE.CanvasTexture(c);
})();

/* sage scan line sweeping top → bottom while scanning */
function ScanLine({ clock }: { clock: ClockRef }) {
  const g = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const line = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const c = clock.current;
    const on = c.phase === 1;
    if (!g.current) return;
    g.current.visible = on;
    if (!on) return;
    g.current.position.y = 2.45 - ease(c.p) * 2.5;
    const fade = clamp01(Math.min(c.p * 6, (1 - c.p) * 6));
    if (glow.current) glow.current.opacity = 0.5 * fade;
    if (line.current) line.current.opacity = 0.95 * fade;
  });
  return (
    <group ref={g} visible={false}>
      {/* bright laser line on the wall + a soft glow trailing above it */}
      <mesh position={[0.2, 0, -0.32]}>
        <planeGeometry args={[4.2, 0.018]} />
        <meshBasicMaterial ref={line} color="#c8ffd9" transparent toneMapped={false} />
      </mesh>
      <mesh position={[0.2, 0.16, -0.31]}>
        <planeGeometry args={[4.2, 0.32]} />
        <meshBasicMaterial ref={glow} color="#8dbf9f" transparent depthWrite={false} toneMapped={false} alphaMap={GRADIENT} />
      </mesh>
      {/* thin scan ring passing through the appliances */}
      <mesh rotation-x={-Math.PI / 2} position={[0.2, 0, 0]}>
        <ringGeometry args={[0.2, 2.0, 64, 1]} />
        <meshBasicMaterial color="#b8f5cf" transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* floor disc + glowing ring + blueprint grid, back wall panel */
function Stage({ clock }: { clock: ClockRef }) {
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const green = useMemo(() => new THREE.Color("#5fd38d"), []);
  const sage = useMemo(() => new THREE.Color("#8dbf9f"), []);
  const amber = useMemo(() => new THREE.Color("#f0a23a"), []);
  useFrame(({ clock: three }) => {
    const c = clock.current;
    if (!ring.current) return;
    const target = c.phase === 4 ? green : c.phase === 2 ? amber : sage;
    ring.current.color.lerp(target, 0.08);
    ring.current.opacity = 0.55 + Math.sin(three.elapsedTime * 2) * 0.15;
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0.2, 0, 0]}>
        <circleGeometry args={[2.3, 64]} />
        <meshStandardMaterial color="#0f2b23" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.2, 0.004, 0]}>
        <ringGeometry args={[2.18, 2.24, 96]} />
        <meshBasicMaterial ref={ring} color="#8dbf9f" transparent toneMapped={false} />
      </mesh>
      <gridHelper args={[4.4, 22, "#2f6553", "#1d4639"]} position={[0.2, 0.006, 0]} />
      {/* back wall */}
      <mesh position={[0.2, 1.3, -0.34]}>
        <planeGeometry args={[4.4, 2.6]} />
        <meshStandardMaterial color="#123329" roughness={0.95} />
      </mesh>
      <gridHelper args={[2.6, 13, "#24513f", "#1a4134"]} position={[0.2, 1.3, -0.33]} rotation-x={Math.PI / 2} scale={[1.69, 1, 1]} />
    </group>
  );
}

function DoneSparkles({ clock }: { clock: ClockRef }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.visible = clock.current.phase === 4;
  });
  return (
    <group ref={g} visible={false}>
      <Sparkles count={40} scale={[3, 2.2, 1.2]} position={[0.2, 1.1, 0.3]} size={3.5} speed={0.6} color="#c8ffd9" />
    </group>
  );
}

/* the new appliance rises into place when the service changes */
function Arrive({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const m = g.current;
    if (!m) return;
    const s = m.scale.x + (1 - m.scale.x) * Math.min(1, dt * 7);
    m.scale.setScalar(s);
    m.position.y = (1 - s) * -0.6;
  });
  return (
    <group ref={g} scale={0.6}>
      {children}
    </group>
  );
}

export default function BayCanvas({
  id,
  clock,
  focus,
  active,
}: {
  id: TechId;
  clock: ClockRef;
  focus: PartKey[];
  active: boolean;
}) {
  const Model = MODELS[id];
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 32, near: 0.1, far: 40, position: [1.5, 2, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <Rig id={id} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff6e6" />
      <pointLight position={[-2, 2.2, 1.5]} intensity={6} distance={7} color="#8dbf9f" />
      <pointLight position={[2.4, 0.6, 1.8]} intensity={4} distance={6} color="#bfe8ff" />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2} color="#fff8ea" position={[0, 5, 3]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8dbf9f" position={[-4, 2, 2]} rotation-y={Math.PI / 2} scale={[4, 4, 1]} />
      </Environment>
      <Stage clock={clock} />
      <Arrive key={id}>
        <Model clock={clock} focus={focus} />
      </Arrive>
      <ScanLine clock={clock} />
      <DoneSparkles clock={clock} />
    </Canvas>
  );
}

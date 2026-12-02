"use client";

import { useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import CleanHome from "./CleanHome";
import { C } from "./palette";
import Bubbles from "./Bubbles";

type Tier = "high" | "low";
type SceneEnv = { tier: Tier; webgl: boolean; reduced: boolean };

/* ── Device checks (this file only ever runs in the browser) ── */
function detectEnv(): SceneEnv {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowPower =
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    window.matchMedia("(max-width: 767px)").matches;

  let webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {}

  return {
    tier: lowPower ? "low" : "high",
    webgl,
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/* ── Camera: always frames the whole scene, whatever the canvas shape ── */
const CAMERA_DIR = new THREE.Vector3(6.2, 4.4, 7.4).normalize();
const TARGET = new THREE.Vector3(0, 0.45, 0);
const SCENE_RADIUS = 2.6; // island radius 2.36 + depth 0.9 — keeps the diorama large on narrow phones

function Rig() {
  useFrame(({ camera, size }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const vFov = THREE.MathUtils.degToRad(cam.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / size.height));
    const dist = (SCENE_RADIUS / Math.sin(Math.min(vFov, hFov) / 2)) * 1.02;
    cam.position.copy(CAMERA_DIR).multiplyScalar(dist).add(TARGET);
    cam.lookAt(TARGET);
  });
  return null;
}

/* ── Model wrapper: intro, idle sway, pointer parallax, scroll ── */
function Model({ progress, env }: { progress: RefObject<number>; env: SceneEnv }) {
  const group = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (start.current === null) start.current = t;

    const intro = env.reduced ? 1 : easeOutCubic(THREE.MathUtils.clamp((t - start.current - 0.1) / 1.6, 0, 1));
    const p = progress.current ?? 0;
    const sway = env.reduced ? 0 : Math.sin(t * 0.35) * 0.2;

    const rotY = -0.3 + sway + state.pointer.x * 0.3 + p * 1.1 - (1 - intro) * 1.2;
    const rotX = -state.pointer.y * 0.05;
    const scale = (0.78 + 0.22 * intro) * (1 - p * 0.12);
    const posY = -(1 - intro) * 0.9 - p * 0.6;

    if (env.reduced) {
      g.rotation.set(rotX, rotY, 0);
    } else {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, rotY, 5, delta);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rotX, 5, delta);
    }
    g.scale.setScalar(scale);
    g.position.y = posY;
  });

  return (
    <group ref={group}>
      <Float
        enabled={!env.reduced}
        speed={1.3}
        rotationIntensity={0.12}
        floatIntensity={0.45}
        floatingRange={[-0.06, 0.06]}
      >
        <CleanHome />
        <Bubbles count={env.tier === "high" ? 16 : 9} frozen={env.reduced} />
      </Float>
    </group>
  );
}

type Props = {
  /** 0 → 1 as the hero scrolls out of view */
  progress: RefObject<number>;
  /** false while the hero is off-screen → rendering pauses */
  active: boolean;
};

export default function HeroScene({ progress, active }: Props) {
  const [env] = useState(detectEnv);
  if (!env.webgl) return null;

  return (
    <Canvas
      flat
      dpr={env.tier === "high" ? [1, 2] : [1, 1.5]}
      frameloop={env.reduced ? "demand" : active ? "always" : "never"}
      camera={{ fov: 30, near: 0.1, far: 60, position: [6.2, 4.4, 7.4] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      aria-hidden
    >
      <Rig />

      {/* lighting */}
      <hemisphereLight args={[C.wall, C.forest, 0.75]} />
      <directionalLight position={[4, 8, 5]} intensity={1.55} color="#fff8ea" />
      <directionalLight position={[-6, 3, -4]} intensity={0.45} color={C.pale} />

      {/* local studio reflections for the bubbles (no network) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2} color="#fff8ea" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer form="rect" intensity={1.2} color={C.pale} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer form="ring" intensity={1.6} color={C.sage} position={[5, 2, 3]} scale={2} />
      </Environment>

      <Model progress={progress} env={env} />

      <Sparkles
        count={env.tier === "high" ? 46 : 22}
        scale={[5.2, 3.2, 5.2]}
        position={[0, 1.4, 0]}
        size={env.tier === "high" ? 3 : 4}
        speed={env.reduced ? 0 : 0.35}
        opacity={0.85}
        color={C.deepSage}
      />

      <ContactShadows
        position={[0, -1.55, 0]}
        opacity={0.32}
        scale={9}
        blur={2.6}
        far={3}
        resolution={env.tier === "high" ? 512 : 256}
        color={C.forest}
      />
    </Canvas>
  );
}

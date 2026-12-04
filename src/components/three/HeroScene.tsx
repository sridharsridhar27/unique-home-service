"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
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

function Rig({ reduced }: { reduced: boolean }) {
  const { invalidate } = useThree();

  useFrame(({ camera, size }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const vFov = THREE.MathUtils.degToRad(cam.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / size.height));
    const dist = (SCENE_RADIUS / Math.sin(Math.min(vFov, hFov) / 2)) * 1.02;
    cam.position.copy(CAMERA_DIR).multiplyScalar(dist).add(TARGET);
    cam.lookAt(TARGET);
  });

  useEffect(() => {
    if (reduced) invalidate();
  }, [reduced, invalidate]);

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

    const intro = env.reduced
      ? 1
      : easeOutCubic(THREE.MathUtils.clamp((t - start.current - 0.1) / 1.5, 0, 1));
    const p = progress.current ?? 0;
    const sway = env.reduced ? 0 : Math.sin(t * 0.35) * 0.18;

    const rotY = -0.3 + sway + state.pointer.x * 0.28 + p * 1.05 - (1 - intro) * 1.15;
    const rotX = -state.pointer.y * 0.045;
    const scale = (0.78 + 0.22 * intro) * (1 - p * 0.12);
    const posY = -(1 - intro) * 0.85 - p * 0.6;

    if (env.reduced) {
      g.rotation.set(rotX, rotY, 0);
      g.scale.setScalar(scale);
      g.position.y = posY;
    } else {
      const dt = Math.min(delta, 0.05);
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, rotY, 5.2, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rotX, 5.2, dt);
      g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 6, dt));
      g.position.y = THREE.MathUtils.damp(g.position.y, posY, 6, dt);
    }
  });

  return (
    <group ref={group}>
      <Float
        enabled={!env.reduced}
        speed={1.25}
        rotationIntensity={0.1}
        floatIntensity={0.4}
        floatingRange={[-0.05, 0.05]}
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

  const isHigh = env.tier === "high";

  return (
    <Canvas
      flat
      shadows={isHigh ? "percentage" : false}
      dpr={isHigh ? [1, 2] : [1, 1.5]}
      frameloop={env.reduced ? "demand" : active ? "always" : "never"}
      camera={{ fov: 30, near: 0.1, far: 60, position: [6.2, 4.4, 7.4] }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.03,
      }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      aria-hidden
    >
      <Rig reduced={env.reduced} />

      {/* Studio & architectural lighting */}
      <hemisphereLight args={[C.wall, C.forest, 0.82]} />
      <directionalLight
        position={[4.5, 8.2, 5.2]}
        intensity={1.65}
        color="#fff8ea"
        castShadow={isHigh}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 3.2, -4]} intensity={0.52} color={C.pale} />

      {/* Local studio reflections for glass, water, and bubbles (no network) */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#fff8ea"
          position={[0, 6, 2]}
          rotation-x={Math.PI / 2}
          scale={[10, 10, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color={C.pale}
          position={[-6, 2, 0]}
          rotation-y={Math.PI / 2}
          scale={[8, 4, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.65}
          color={C.sage}
          position={[5, 2, 3]}
          scale={2.2}
        />
      </Environment>

      <Model progress={progress} env={env} />

      <Sparkles
        count={isHigh ? 46 : 22}
        scale={[5.2, 3.2, 5.2]}
        position={[0, 1.4, 0]}
        size={isHigh ? 2.8 : 3.8}
        speed={env.reduced ? 0 : 0.35}
        opacity={0.82}
        color={C.deepSage}
      />

      <ContactShadows
        position={[0, -1.55, 0]}
        opacity={0.34}
        scale={9}
        blur={2.6}
        far={3}
        resolution={isHigh ? 512 : 256}
        color={C.forest}
      />
    </Canvas>
  );
}
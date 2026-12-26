"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { ServiceId } from "@/lib/site";
import CleanHome from "./CleanHome";
import CleaningTheme, { PALETTES } from "./CleaningTheme";
import { C } from "./palette";
import Bubbles from "./Bubbles";
import { TOUR } from "./tour";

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

const DEG = Math.PI / 180;
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();

/**
 * Camera rig.
 *  • No stop (intro / overview): fixed world framing of the whole island — the model sways in front of it.
 *  • Tour stop: glides to frame that service. The view direction is defined in model space and
 *    follows the model's sway / scroll turn, so the featured appliance stays centred.
 */
function Rig({
  reduced,
  stopId,
  model,
}: {
  reduced: boolean;
  stopId: ServiceId | null;
  model: RefObject<THREE.Group | null>;
}) {
  const { invalidate } = useThree();
  const camPos = useRef(new THREE.Vector3());
  const viewKey = useRef("");
  const camLook = useRef(new THREE.Vector3());
  const ready = useRef(false);

  useFrame(({ camera, size }, delta) => {
    const cam = camera as THREE.PerspectiveCamera;

    // ── Keep the subject in the clear area between the tour controls (top switch, bottom chip) ──
    const vw = window.innerWidth;
    const shortLandscape = vw < 1024 && window.innerHeight <= 540 && vw > window.innerHeight;
    const [padTop, padBottom] = shortLandscape
      ? [40, 52]
      : vw >= 1024
        ? [34, 104]
        : vw < 640
          ? [44, 92]
          : [52, 104];
    const key = `${size.width}x${size.height}:${padTop}:${padBottom}`;
    if (viewKey.current !== key) {
      viewKey.current = key;
      // shift the picture up by half the difference so the subject sits centred in the free area
      cam.setViewOffset(size.width, size.height, 0, (padBottom - padTop) / 2, size.width, size.height);
      cam.updateProjectionMatrix();
    }
    const freeH = Math.max(80, size.height - padTop - padBottom);

    const vFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * (freeH / size.height));
    const hFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * (size.width / size.height));
    const fitDist = (r: number) => (r / Math.sin(Math.min(vFov, hFov) / 2)) * 1.02;

    const stop = stopId && stopId !== "house" ? TOUR.find((s) => s.id === stopId) : undefined;
    const g = model.current;

    let desiredPos: THREE.Vector3;
    let desiredLook: THREE.Vector3;

    if (stop && g) {
      g.updateWorldMatrix(true, false);
      g.matrixWorld.decompose(_pos, _quat, _scale);
      _target.set(...stop.target).applyMatrix4(g.matrixWorld);
      const az = stop.az * DEG;
      const el = stop.el * DEG;
      _dir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).applyQuaternion(_quat);
      desiredLook = _target;
      desiredPos = _dir.multiplyScalar(fitDist(stop.fit) * _scale.x * 1.12).add(_target);
    } else {
      desiredLook = TARGET;
      desiredPos = _dir.copy(CAMERA_DIR).multiplyScalar(fitDist(SCENE_RADIUS)).add(TARGET);
    }

    if (!ready.current || reduced) {
      camPos.current.copy(desiredPos);
      camLook.current.copy(desiredLook);
      ready.current = true;
    } else {
      const k = 1 - Math.exp(-4.2 * Math.min(delta, 0.05)); // settles within ~0.8s (2s per stop)
      camPos.current.lerp(desiredPos, k);
      camLook.current.lerp(desiredLook, k);
    }
    cam.position.copy(camPos.current);
    cam.lookAt(camLook.current);
  });

  useEffect(() => {
    if (reduced) invalidate();
  }, [reduced, invalidate, stopId]);

  return null;
}

/* ── Model wrapper: intro, idle sway, pointer parallax, scroll ── */
function Model({
  progress,
  env,
  group,
  stopId,
}: {
  progress: RefObject<number>;
  env: SceneEnv;
  group: RefObject<THREE.Group | null>;
  stopId: ServiceId | null;
}) {
  const open = !!TOUR.find((s) => s.id === stopId)?.open;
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
        <CleanHome open={open} activeId={stopId} />
        {/* floating bubbles hide while the camera is inside the house */}
        <group visible={!open}>
          <Bubbles count={env.tier === "high" ? 16 : 9} frozen={env.reduced} />
        </group>
      </Float>
    </group>
  );
}

type Props = {
  /** 0 → 1 as the hero scrolls out of view */
  progress: RefObject<number>;
  /** service the Smart Home Tour is featuring (null = overview) */
  stopId: ServiceId | null;
  /** false while the hero is off-screen → rendering pauses */
  active: boolean;
  /** called once the first frame is on screen (or right away when WebGL is unavailable) */
  onReady?: () => void;
};

/**
 * Compiles every shader before the first frame. compileAsync uses KHR_parallel_shader_compile,
 * so the GPU driver compiles in the background instead of freezing the page on frame one.
 * A timeout guards against drivers that never resolve.
 */
function Warmup({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      onDone();
    };
    const timer = window.setTimeout(done, 1200);
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      finished = true;
      window.clearTimeout(timer);
    };
  }, [gl, scene, camera, onDone]);
  return null;
}

/** Fires once, after the first rendered frame */
function FirstFrame({ onFrame }: { onFrame: () => void }) {
  const fired = useRef(false);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [invalidate]); // also wakes "demand" mode (reduced motion)
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    requestAnimationFrame(onFrame);
  });
  return null;
}

const THEME = "aqua" as const;

export default function HeroScene({ progress, active, stopId, onReady }: Props) {
  const [env] = useState(detectEnv);
  const model = useRef<THREE.Group>(null);
  const [compiled, setCompiled] = useState(false);
  const [visible, setVisible] = useState(false);
  const markCompiled = useCallback(() => setCompiled(true), []);
  const markVisible = useCallback(() => setVisible(true), []);

  useEffect(() => {
    if (visible || !env.webgl) onReady?.();
    // onReady is a fresh arrow each render; only the visibility change matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, env.webgl]);

  if (!env.webgl) return null;

  const isHigh = env.tier === "high";
  const cleaning = !!stopId && TOUR.find((s) => s.id === stopId)?.category === "cleaning";

  return (
    <Canvas
      flat
      shadows={isHigh ? "percentage" : false}
      dpr={isHigh ? [1, 2] : [1, 1.5]}
      frameloop={!compiled ? "never" : env.reduced ? "demand" : active ? "always" : "never"}
      style={{ opacity: visible ? 1 : 0, transition: "opacity 450ms cubic-bezier(0.2, 0.8, 0.2, 1)" }}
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
      <Rig reduced={env.reduced} stopId={stopId} model={model} />
      {/* Cleaning stops switch the island to a fresh aqua palette; Technical + overview keep the forest greens */}
      <CleaningTheme on={cleaning} palette={THEME} />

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

      <Model progress={progress} env={env} group={model} stopId={stopId} />

      <Sparkles
        count={isHigh ? 46 : 22}
        scale={[5.2, 3.2, 5.2]}
        position={[0, 1.4, 0]}
        size={isHigh ? 2.8 : 3.8}
        speed={env.reduced ? 0 : 0.35}
        opacity={0.82}
        color={cleaning ? PALETTES[THEME].accent : C.deepSage}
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

      <Warmup onDone={markCompiled} />
      {compiled && <FirstFrame onFrame={markVisible} />}
    </Canvas>
  );
}
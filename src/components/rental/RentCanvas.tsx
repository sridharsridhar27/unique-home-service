"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { RentId } from "@/lib/site";
import { gridTexture } from "../construction/materials";
import { DURATIONS, STARTS, lerp, span, type Clock, type V3 } from "./config";
import Street, { needsFor, shotsFor } from "./Street";

/*
 * The rental stage: an evening street on the dark drafting floor. The camera moves to the building being
 * searched for, then closer for each step; the visitor's needs float beside it as tags.
 */

const BG = "#0f2b23";

function Rig({ focus, clockRef, tall }: { focus: RentId; clockRef: Clock; tall: boolean }) {
  const shots = useMemo(() => shotsFor(focus), [focus]);
  const look = useRef(new THREE.Vector3());
  const ready = useRef(false);
  useFrame(({ camera, clock }, dt) => {
    const t = clockRef.current?.t ?? 0;
    const list = tall ? shots.tall : shots.wide;
    let i = 3;
    while (i > 0 && t < STARTS[i]) i--;
    const prev = list[(i + 3) % 4];
    const cur = list[i];
    const k = i === 0 && t < 1 ? 1 : span(t, STARTS[i], STARTS[i] + Math.min(0.9, DURATIONS[i] * 0.5));
    const drift = Math.sin(clock.elapsedTime * 0.25) * 0.1;
    const p = new THREE.Vector3(lerp(prev[0][0], cur[0][0], k) + drift, lerp(prev[0][1], cur[0][1], k), lerp(prev[0][2], cur[0][2], k));
    const l = new THREE.Vector3(lerp(prev[1][0], cur[1][0], k), lerp(prev[1][1], cur[1][1], k), lerp(prev[1][2], cur[1][2], k));
    const a = ready.current ? 1 - Math.exp(-dt * 5) : 1;
    ready.current = true;
    camera.position.lerp(p, a);
    look.current.lerp(l, a);
    camera.lookAt(look.current);
  });
  return null;
}

/** soft studio reflections for the glass and metal (built in code, no files) */
function Env() {
  const made = useRef<{ dispose: () => void } | null>(null);
  useFrame(({ gl, scene }) => {
    if (made.current) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.3;
    made.current = {
      dispose: () => {
        rt.dispose();
        pmrem.dispose();
        room.dispose();
      },
    };
  });
  useEffect(() => () => made.current?.dispose(), []);
  return null;
}

function Floor() {
  const tex = useMemo(() => {
    const t = gridTexture();
    t.repeat.set(14, 14);
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

/** projects the needs tags over the building each frame */
function Tags({ clockRef, tags, els }: { clockRef: Clock; tags: { at: V3; from: number; to: number }[]; els: RefObject<(HTMLDivElement | null)[]> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const t = clockRef.current?.t ?? 0;
    tags.forEach((c, i) => {
      const el = els.current?.[i];
      if (!el) return;
      v.set(...c.at).project(camera);
      el.style.transform = `translate3d(${(((v.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - v.y) / 2) * size.height).toFixed(1)}px, 0)`;
      const on = t >= c.from && t < c.to ? "on" : "off";
      if (el.dataset.s !== on) el.dataset.s = on;
    });
  });
  return null;
}

export default function RentCanvas({ focus, clockRef, active, tall, needs }: { focus: RentId; clockRef: Clock; active: boolean; tall: boolean; needs: readonly string[] }) {
  const tags = useMemo(() => needsFor(focus), [focus]);
  const chips = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 38, near: 0.05, far: 60, position: [2, 2, 5] }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 6, 16]} />
        <Rig focus={focus} clockRef={clockRef} tall={tall} />
        <hemisphereLight args={["#cfe0f0", "#173d32", 0.9]} />
        <directionalLight
          position={[3, 5, 4]}
          intensity={2.0}
          color="#ffd9a8"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={5}
          shadow-camera-bottom={-3}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#8dbf9f" />
        <Env />
        <Floor />
        <Street clockRef={clockRef} focus={focus} />
        <Tags clockRef={clockRef} tags={tags} els={chips} />
      </Canvas>

      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {tags.map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              chips.current[i] = el;
            }}
            data-s="off"
            className="group absolute left-0 top-0"
          >
            <span className="flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0b221c]/80 py-1 pl-2.5 pr-3 text-[12px] font-bold text-[#a9ecff] ring-1 ring-[#7fe3ff]/40 backdrop-blur-md transition-[opacity,scale] duration-500 group-data-[s=off]:scale-75 group-data-[s=off]:opacity-0 ta:text-[11px] sm:text-[13px]">
              <span className="size-1.5 rounded-full bg-[#7fe3ff] shadow-[0_0_8px_rgb(127_227_255/0.9)]" />
              {needs[i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

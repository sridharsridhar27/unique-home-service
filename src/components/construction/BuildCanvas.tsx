"use client";

import { useEffect, useMemo, useRef, type ComponentType, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Check } from "lucide-react";
import type { BuildId } from "@/lib/site";
import Masonry, { MASONRY_CHECKS, MASONRY_SHOTS } from "./Masonry";
import Tiles, { TILES_CHECKS, TILES_SHOTS } from "./Tiles";
import Painting, { PAINTING_CHECKS, PAINTING_SHOTS } from "./Painting";
import Welding, { WELDING_CHECKS, WELDING_SHOTS } from "./Welding";
import Demolition, { DEMOLITION_CHECKS, DEMOLITION_SHOTS } from "./Demolition";
import Renovation, { RENOVATION_CHECKS, RENOVATION_SHOTS } from "./Renovation";
import Epoxy, { EPOXY_CHECKS, EPOXY_SHOTS } from "./Epoxy";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { lerp, span, timeline, type Clock, type V3 } from "./config";
import { gridTexture } from "./materials";

/*
 * The construction stage: a dark drafting floor under soft site light. The camera moves to a new shot for each
 * step; small check chips ("Level ✓") float over the work when it's verified.
 */

type Scene = {
  Scene: ComponentType<{ clockRef: Clock }>;
  shots: { wide: [V3, V3][]; tall: [V3, V3][] };
  /** chips over the work; `tag` ones are plain labels (no tick), e.g. "Before" / "After" */
  checks: { at: V3; from: number; to: number; tag?: boolean }[];
};
const SCENES: Partial<Record<BuildId, Scene>> = {
  masonry: { Scene: Masonry, shots: MASONRY_SHOTS, checks: MASONRY_CHECKS },
  tiles: { Scene: Tiles, shots: TILES_SHOTS, checks: TILES_CHECKS },
  painting: { Scene: Painting, shots: PAINTING_SHOTS, checks: PAINTING_CHECKS },
  welding: { Scene: Welding, shots: WELDING_SHOTS, checks: WELDING_CHECKS },
  demolition: { Scene: Demolition, shots: DEMOLITION_SHOTS, checks: DEMOLITION_CHECKS },
  renovation: { Scene: Renovation, shots: RENOVATION_SHOTS, checks: RENOVATION_CHECKS },
  epoxy: { Scene: Epoxy, shots: EPOXY_SHOTS, checks: EPOXY_CHECKS },
};

const BG = "#0f2b23";

/** glides between the step shots, with a slow drift so the scene never feels frozen */
function Rig({ id, clockRef, tall, shots }: { id: BuildId; clockRef: Clock; tall: boolean; shots: Scene["shots"] }) {
  const { starts, durations } = useMemo(() => timeline(id), [id]);
  const look = useRef(new THREE.Vector3());
  const ready = useRef(false);
  useFrame(({ camera, clock }, dt) => {
    const t = clockRef.current?.t ?? 0;
    const list = tall ? shots.tall : shots.wide;
    // ease from the previous step's shot into this one during the first second of a step
    let i = 3;
    while (i > 0 && t < starts[i]) i--;
    const prev = list[(i + 3) % 4];
    const cur = list[i];
    const k = i === 0 && t < 1 ? 1 : span(t, starts[i], starts[i] + Math.min(1.2, durations[i] * 0.6));
    const drift = Math.sin(clock.elapsedTime * 0.25) * 0.08;
    const px = lerp(prev[0][0], cur[0][0], k) + drift;
    const py = lerp(prev[0][1], cur[0][1], k);
    const pz = lerp(prev[0][2], cur[0][2], k);
    const lx = lerp(prev[1][0], cur[1][0], k);
    const ly = lerp(prev[1][1], cur[1][1], k);
    const lz = lerp(prev[1][2], cur[1][2], k);
    const a = ready.current ? 1 - Math.exp(-dt * 6) : 1;
    ready.current = true;
    camera.position.lerp(new THREE.Vector3(px, py, pz), a);
    look.current.lerp(new THREE.Vector3(lx, ly, lz), a);
    camera.lookAt(look.current);
  });
  return null;
}

/** warm site light while working, opening up to clear daylight when the job's done */
function Lights({ id, clockRef }: { id: BuildId; clockRef: Clock }) {
  const { starts, total } = useMemo(() => timeline(id), [id]);
  const key = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const warm = useMemo(() => new THREE.Color("#ffd9a8"), []);
  const day = useMemo(() => new THREE.Color("#fff8ee"), []);
  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    const d = span(t, starts[3] + 0.4, total - 0.6);
    key.current?.color.copy(warm).lerp(day, d);
    if (key.current) key.current.intensity = 2.4 + d * 0.8;
    if (hemi.current) hemi.current.intensity = 1.1 + d * 0.6;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={["#e9f3ec", "#173d32", 1.1]} />
      <directionalLight
        ref={key}
        position={[2.6, 4.2, 3.2]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={2.5}
        shadow-camera-bottom={-2.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#8dbf9f" />
    </>
  );
}

/** soft studio reflections (built in code, no files) — they make glossy tiles and wet paint read as real */
function Env() {
  const made = useRef<{ tex: THREE.Texture; dispose: () => void } | null>(null);
  useFrame(({ gl, scene }) => {
    if (made.current) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.35;
    made.current = {
      tex: rt.texture,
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
    t.repeat.set(12, 12);
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.24, 0]} receiveShadow>
      <planeGeometry args={[24, 24]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

/** projects the check chips over the work each frame */
function Checks({ clockRef, checks, els }: { clockRef: Clock; checks: Scene["checks"]; els: RefObject<(HTMLDivElement | null)[]> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const t = clockRef.current?.t ?? 0;
    checks.forEach((c, i) => {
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

export default function BuildCanvas({
  id,
  clockRef,
  active,
  tall,
  checkLabels,
}: {
  id: BuildId;
  clockRef: Clock;
  active: boolean;
  tall: boolean;
  checkLabels: readonly string[];
}) {
  const scene = SCENES[id] ?? SCENES.masonry!;
  const { Scene } = scene;
  const chips = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 38, near: 0.05, far: 60, position: [2, 1.4, 3] }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 5, 13]} />
        <Rig id={id} clockRef={clockRef} tall={tall} shots={scene.shots} />
        <Lights id={id} clockRef={clockRef} />
        <Env />
        <Floor />
        <Scene clockRef={clockRef} />
        <Checks clockRef={clockRef} checks={scene.checks} els={chips} />
      </Canvas>

      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {scene.checks.map((c, i) => (
          <div
            key={i}
            ref={(el) => {
              chips.current[i] = el;
            }}
            data-s="off"
            className="group absolute left-0 top-0"
          >
            <span className={`flex -translate-x-1/2 -translate-y-[calc(100%+10px)] items-center gap-1.5 whitespace-nowrap rounded-full bg-white/92 py-1 ${c.tag ? "pl-3" : "pl-1"} pr-3 text-[12px] font-bold text-brand-500 shadow-[0_8px_22px_rgb(0_0_0/0.3)] transition-[opacity,scale] duration-500 group-data-[s=off]:scale-75 group-data-[s=off]:opacity-0 ta:text-[11px] sm:text-[13px]`}>
              {c.tag ? (
                <span className="size-2 rounded-full bg-[#ffb36b] shadow-[0_0_8px_rgb(255_179_107/0.9)]" />
              ) : (
                <span className="grid size-6 place-items-center rounded-full bg-brand-400 text-brand-500">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              )}
              {checkLabels[i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

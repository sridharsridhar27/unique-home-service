"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { EventId } from "@/lib/site";
import { DURATIONS, STARTS, lerp, span, type Clock } from "./config";
import Hall, { SHOTS, TAGS } from "./Hall";

/*
 * The events stage: one function hall. The camera looks down on the plan, moves to the stage while it is
 * decorated, to the buffet while food is served, then rises into a drone shot for the photos.
 */

const BG = "#0f2b23";

function Rig({ clockRef, tall }: { clockRef: Clock; tall: boolean }) {
  const look = useRef(new THREE.Vector3());
  const ready = useRef(false);
  useFrame(({ camera, clock }, dt) => {
    const t = clockRef.current?.t ?? 0;
    const list = tall ? SHOTS.tall : SHOTS.wide;
    let i = 3;
    while (i > 0 && t < STARTS[i]) i--;
    const prev = list[(i + 3) % 4];
    const cur = list[i];
    // the drone shot rises slowly through the whole step; the others glide in quickly
    const len = i === 3 ? DURATIONS[3] * 0.85 : Math.min(0.9, DURATIONS[i] * 0.45);
    const k = i === 0 && t < 1 ? 1 : span(t, STARTS[i], STARTS[i] + len);
    const drift = Math.sin(clock.elapsedTime * 0.25) * 0.08;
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

/** soft studio reflections for the balloons and the steel (built in code, no files) */
function Env() {
  const made = useRef<{ dispose: () => void } | null>(null);
  useFrame(({ gl, scene }) => {
    if (made.current) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.35;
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

/** Paints the HTML overlay each frame — owned by EventCanvas, which owns those elements */
type PaintOverlay = (screen: readonly (readonly [number, number])[], t: number) => void;

/** projects the plan and food tags onto the screen each frame and hands them to the owner */
function Overlay({ clockRef, paint }: { clockRef: Clock; paint: PaintOverlay }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const t = clockRef.current?.t ?? 0;
    const screen = TAGS.map((c) => {
      v.set(...c.at).project(camera);
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height] as const;
    });
    paint(screen, t);
  });
  return null;
}

export default function EventCanvas({
  occasion,
  clockRef,
  active,
  tall,
  labels,
}: {
  occasion: EventId;
  clockRef: Clock;
  active: boolean;
  tall: boolean;
  /** Stage · Seating · Buffet · Entrance · Veg · Non-veg */
  labels: readonly string[];
}) {
  const chips = useRef<(HTMLDivElement | null)[]>([]);
  const flash = useRef<HTMLDivElement>(null);

  // tags follow their spot in the hall and show during their step; two camera flashes at the start of "Capture"
  const paint = useCallback<PaintOverlay>((screen, t) => {
    TAGS.forEach((c, i) => {
      const el = chips.current[i];
      if (!el) return;
      const [x, y] = screen[i];
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const on = t >= c.from && t < c.to ? "on" : "off";
      if (el.dataset.s !== on) el.dataset.s = on;
    });
    const f = flash.current;
    if (f) {
      const pulse = (at: number) => Math.max(0, 1 - Math.abs(t - at) / 0.12);
      f.style.opacity = (Math.max(pulse(STARTS[3] + 0.45), pulse(STARTS[3] + 0.8)) * 0.85).toFixed(3);
    }
  }, []);
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 40, near: 0.05, far: 60, position: [0, 7, 6.5] }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 9, 20]} />
        <Rig clockRef={clockRef} tall={tall} />
        <directionalLight
          position={[2.5, 6, 5]}
          intensity={0.8}
          color="#fff1dc"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <Env />
        <Hall clockRef={clockRef} occasion={occasion} />
        <Overlay clockRef={clockRef} paint={paint} />
      </Canvas>

      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {TAGS.map((_, i) => {
          const food = i >= 4;
          return (
            <div
              key={i}
              ref={(el) => {
                chips.current[i] = el;
              }}
              data-s="off"
              className="group absolute left-0 top-0"
            >
              <span
                className={
                  food
                    ? "flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/90 py-1 pl-2 pr-3 text-[12px] font-bold text-ink shadow-soft transition-[opacity,scale] duration-500 group-data-[s=off]:scale-75 group-data-[s=off]:opacity-0 ta:text-[11px] sm:text-[13px]"
                    : "flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0b221c]/80 py-1 pl-2.5 pr-3 text-[12px] font-bold text-[#a9ecff] ring-1 ring-[#7fe3ff]/40 backdrop-blur-md transition-[opacity,scale] duration-500 group-data-[s=off]:scale-75 group-data-[s=off]:opacity-0 ta:text-[11px] sm:text-[13px]"
                }
              >
                {food ? (
                  <span className={i === 4 ? "grid size-3.5 place-items-center border-2 border-[#1e8a3c]" : "grid size-3.5 place-items-center border-2 border-[#8a3a1e]"}>
                    <span className={i === 4 ? "size-1.5 rounded-full bg-[#1e8a3c]" : "size-0 border-x-[3px] border-b-[5px] border-x-transparent border-b-[#8a3a1e]"} />
                  </span>
                ) : (
                  <span className="size-1.5 rounded-full bg-[#7fe3ff] shadow-[0_0_8px_rgb(127_227_255/0.9)]" />
                )}
                {labels[i]}
              </span>
            </div>
          );
        })}
        <div ref={flash} className="absolute inset-0 bg-white opacity-0" />
      </div>
    </div>
  );
}

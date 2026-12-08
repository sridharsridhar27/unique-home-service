"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Piece, sizeOf, type Placed, type Tag } from "./cargo";
import { LOAD, PACK, SURVEY, UNLOAD, clamp01, smooth, stagger } from "./config";

type Smoothed = { current: number };
export type TagLabels = Record<Tag, string>;
/** the DOM label elements, by id — drawn in an overlay above the canvas (see LabelLayer) */
export type LabelSlots = RefObject<Map<string, HTMLElement | null> | null>;

/* ── procedural high-res bubble-wrap albedo + bump map ── */
const BUBBLE_MAPS = (() => {
  if (typeof document === "undefined") return { map: null, bump: null };

  const size = 128;
  const cColor = document.createElement("canvas");
  const cBump = document.createElement("canvas");
  cColor.width = cColor.height = size;
  cBump.width = cBump.height = size;

  const gC = cColor.getContext("2d")!;
  const gB = cBump.getContext("2d")!;

  gC.fillStyle = "#e6f2eb";
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = "#252525";
  gB.fillRect(0, 0, size, size);

  const cells = [
    [32, 32],
    [96, 32],
    [0, 96],
    [64, 96],
    [128, 96],
  ];

  for (const [x, y] of cells) {
    // Specular sage-white bubble gradient
    const rC = gC.createRadialGradient(x - 6, y - 6, 2, x, y, 22);
    rC.addColorStop(0, "#ffffff");
    rC.addColorStop(0.55, "#d8ece0");
    rC.addColorStop(0.88, "#b7d7c3");
    rC.addColorStop(1, "#cbe3d4");
    gC.fillStyle = rC;
    gC.beginPath();
    gC.arc(x, y, 20, 0, Math.PI * 2);
    gC.fill();

    // Raised dome height map for crisp light refraction
    const rB = gB.createRadialGradient(x - 3, y - 3, 1, x, y, 21);
    rB.addColorStop(0, "#ffffff");
    rB.addColorStop(0.75, "#9a9a9a");
    rB.addColorStop(1, "#252525");
    gB.fillStyle = rB;
    gB.beginPath();
    gB.arc(x, y, 20, 0, Math.PI * 2);
    gB.fill();
  }

  const map = new THREE.CanvasTexture(cColor);
  const bump = new THREE.CanvasTexture(cBump);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bump };
})();

/** Elastic overshoot easing for crisp mechanical snaps */
const easeOutBack = (x: number): number => {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

const easeOut = (x: number) => 1 - (1 - x) * (1 - x);

/** when item i (of n) gets wrapped during the Pack moment */
const wrapWindow = (i: number, n: number): [number, number] => {
  const gap = n > 1 ? (PACK.to - PACK.each - PACK.from) / (n - 1) : 0;
  const a = PACK.from + i * gap;
  return [a, a + PACK.each];
};

/** Clearcoat bubble film rising smoothly, followed by dual reinforcing straps that snap tight. */
function Wrap({
  size,
  easedRef,
  window: [a, b],
  done,
}: {
  size: [number, number, number];
  easedRef: Smoothed;
  window: [number, number];
  done?: boolean;
}) {
  const film = useRef<THREE.Group>(null);
  const bandH = useRef<THREE.Group>(null);
  const bandV = useRef<THREE.Group>(null);
  const [w, h, d] = size;

  useFrame(() => {
    const p = easedRef.current;
    const k = done ? 1 : smooth((p - a) / (b - a));
    const t1 = done ? 1 : easeOutBack((p - b) / 0.016);
    const t2 = done ? 1 : easeOutBack((p - b - 0.005) / 0.016);

    if (film.current) {
      // Slight radial flare as the wrap rises over the item
      const flare = done ? 1 : 1 + Math.sin(Math.PI * k) * 0.045;
      film.current.scale.set(flare, Math.max(0.0001, k), flare);
      film.current.visible = k > 0.001;
    }
    if (bandH.current) {
      const s = Math.max(0.0001, t1);
      bandH.current.scale.set(s, 1, s);
      bandH.current.visible = t1 > 0.001;
    }
    if (bandV.current) {
      const s = Math.max(0.0001, t2);
      bandV.current.scale.set(1, s, s);
      bandV.current.visible = t2 > 0.001;
    }
  });

  return (
    <>
      {/* Clearcoat embossed bubble-wrap shell */}
      <group ref={film} visible={false}>
        <RoundedBox
          args={[w + 0.055, h + 0.045, d + 0.055]}
          radius={0.055}
          smoothness={3}
          position={[0, (h + 0.045) / 2, 0]}
          castShadow
        >
          <meshPhysicalMaterial
            map={BUBBLE_MAPS.map}
            bumpMap={BUBBLE_MAPS.bump}
            bumpScale={0.012}
            color="#f5fbf7"
            transparent
            opacity={0.78}
            roughness={0.2}
            metalness={0.02}
            clearcoat={0.85}
            clearcoatRoughness={0.15}
          />
        </RoundedBox>
      </group>

      {/* Horizontal reinforced packing band */}
      <group ref={bandH} position={[0, h * 0.52, 0]} visible={false}>
        <RoundedBox args={[w + 0.082, 0.068, d + 0.082]} radius={0.015} smoothness={2}>
          <meshStandardMaterial color="#ebd7aa" roughness={0.42} metalness={0.05} />
        </RoundedBox>
        {/* Subtle dark weave center stripe */}
        <mesh>
          <boxGeometry args={[w + 0.085, 0.016, d + 0.085]} />
          <meshStandardMaterial color="#3e7a5c" roughness={0.5} />
        </mesh>
      </group>

      {/* Cross-over vertical strap for heavy/tall stability */}
      <group ref={bandV} position={[0, (h + 0.05) / 2, 0]} visible={false}>
        <RoundedBox args={[0.065, h + 0.075, d + 0.082]} radius={0.015} smoothness={2}>
          <meshStandardMaterial color="#ebd7aa" roughness={0.42} metalness={0.05} />
        </RoundedBox>
      </group>
    </>
  );
}

const _v = new THREE.Vector3();

/** An invisible point above a piece; each frame it moves its overlay label to the right spot on screen. */
function Anchor({
  id,
  y,
  easedRef,
  when,
  slotsRef,
}: {
  id: string;
  y: number;
  easedRef: Smoothed;
  when: (p: number) => boolean;
  slotsRef: LabelSlots;
}) {
  const g = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const shown = useRef(false);

  useFrame(() => {
    const el = slotsRef.current?.get(id);
    if (!el || !g.current) return;
    g.current.getWorldPosition(_v).project(camera);
    const on = when(easedRef.current) && _v.z < 1;
    // keep the whole label inside the stage
    const half = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2 + 8;
    const x = Math.min(size.width - half, Math.max(half, (_v.x * 0.5 + 0.5) * size.width));
    el.style.transform = `translate3d(${x}px, ${(-_v.y * 0.5 + 0.5) * size.height}px, 0)`;
    if (on !== shown.current) {
      shown.current = on;
      el.dataset.on = on ? "1" : "0";
    }
  });
  return <group ref={g} position={[0, y, 0]} />;
}

/** which labels to show: on phones each tag type only once, and no stamps on stacked items (less clutter) */
export const labelPlan = (list: Placed[], compact?: boolean) => {
  const seen = new Set<Tag>();
  let stamps = 0;
  return list.map((it) => {
    const tag = it.tag && (!compact || !seen.has(it.tag)) ? it.tag : undefined;
    if (tag) seen.add(tag);
    const stamp = !compact || (it.at[1] === 0 && stamps < 5);
    if (stamp) stamps++;
    return { tag, stamp };
  });
};

const TAG_DOT: Record<Tag, string> = {
  fragile: "#e67e3c",
  heavy: "#2e6f51",
  dismantle: "#9c6d44",
  box: "#bd915c",
  personal: "#4b8b6b",
};

type V3 = [number, number, number];

/**
 * One piece, and how it moves with aerodynamic pitch/bank and cushioned landing:
 * - home  → pre-lift anticipation, banks into a parabolic arc toward `fly` (truck) and tucks in
 * - truck → pops into cargo stack with spring overshoot, pops out cleanly on unload
 * - plain → arcs out from truck (`fly`), banks into turn, and lands with soft squash-and-settle
 */
function Thing({
  it,
  i,
  n,
  mode,
  mirror,
  easedRef,
  fly,
  children,
}: {
  it: Placed;
  i: number;
  n: number;
  mode: "home" | "truck" | "plain";
  mirror: boolean;
  easedRef: Smoothed;
  fly?: V3;
  children: ReactNode;
}) {
  const g = useRef<THREE.Group>(null);
  const base: V3 = [mirror ? -it.at[0] : it.at[0], it.at[1], it.at[2]];
  const rot = (mirror ? -1 : 1) * (it.rot ?? 0);
  const arcBoost = 1.25 + ((i % 3) * 0.14);

  useFrame(() => {
    const m = g.current;
    if (!m) return;
    const p = easedRef.current;

    if (mode === "truck") {
      const [a] = stagger(LOAD, i, n);
      const [c] = stagger(UNLOAD, i, n);
      const enter = easeOutBack((p - a - 0.018) / 0.022);
      const exit = 1 - smooth((p - c) / 0.014);
      const s = enter * exit;
      m.scale.setScalar(Math.max(0.0001, s));
      m.position.y = base[1] + (1 - Math.min(1, enter)) * 0.14;
      m.visible = s > 0.002;
      return;
    }

    const [a, b] = stagger(mode === "home" ? LOAD : UNLOAD, i, n);
    const k = clamp01((p - a) / (b - a));
    const target = fly ?? base;

    if (mode === "home") {
      const e = smooth(k);
      const arc = Math.sin(Math.PI * k) * arcBoost;
      const preDip = k > 0 && k < 0.12 ? -Math.sin((k / 0.12) * Math.PI) * 0.035 : 0;

      m.position.set(
        base[0] + (target[0] - base[0]) * e,
        base[1] + (target[1] - base[1]) * e + arc + preDip,
        base[2] + (target[2] - base[2]) * e
      );

      const s = 1 - 0.78 * smooth((k - 0.52) / 0.48);
      m.scale.setScalar(Math.max(0.0001, s));

      const flightCurve = Math.sin(Math.PI * k);
      m.rotation.set(
        flightCurve * 0.18,
        rot + flightCurve * 0.55,
        flightCurve * (mirror ? 0.16 : -0.16)
      );
      m.visible = k < 1;
    } else {
      const e = easeOut(k);
      const arc = Math.sin(Math.PI * Math.min(1, k * 1.08)) * arcBoost;
      const touchPhase = k > 0.78 ? (k - 0.78) / 0.22 : 0;
      const bounce = touchPhase > 0 ? Math.sin(touchPhase * Math.PI) * 0.065 : 0;
      const squash = touchPhase > 0 ? Math.sin(touchPhase * Math.PI) * 0.07 : 0;

      m.position.set(
        target[0] + (base[0] - target[0]) * e,
        target[1] + (base[1] - target[1]) * e + arc + bounce,
        target[2] + (base[2] - target[2]) * e
      );

      const baseScale = Math.max(0.0001, 0.26 + 0.74 * smooth(k * 1.45));
      m.scale.set(
        baseScale * (1 + squash * 0.55),
        baseScale * (1 - squash),
        baseScale * (1 + squash * 0.55)
      );

      const flightCurve = Math.sin(Math.PI * k);
      m.rotation.set(
        flightCurve * -0.15,
        rot - flightCurve * 0.55,
        flightCurve * (mirror ? -0.14 : 0.14)
      );
      m.visible = k > 0;
    }
  });

  return (
    <group ref={g} position={base} rotation-y={rot} visible={mode === "home"}>
      {children}
    </group>
  );
}

/**
 * The things in a home or in the truck.
 * - mode "home"  → survey tags, wrap + number labels while packing, then loaded into the truck
 * - mode "truck" → already wrapped; fills up while loading, empties while unpacking
 * - mode "plain" → unwrapped, flies in from the truck (new home)
 */
export function Items({
  list,
  mirror = false,
  mode,
  easedRef,
  slotsRef,
  compact,
  fly,
}: {
  list: Placed[];
  mirror?: boolean;
  mode: "home" | "truck" | "plain";
  easedRef: Smoothed;
  slotsRef?: LabelSlots;
  compact?: boolean;
  /** home: where the truck's cargo box is · plain: where it was unloaded from (local coordinates) */
  fly?: V3;
}) {
  const plan = labelPlan(list, compact);
  let tagOrder = 0;
  return (
    <>
      {list.map((it, i) => {
        const size = sizeOf(it);
        const win = wrapWindow(i, list.length);
        const leave = stagger(LOAD, i, list.length)[0];
        const order = plan[i].tag ? tagOrder++ : -1;
        const tagFrom = SURVEY.tagsFrom + order * SURVEY.tagStep;
        return (
          <Thing key={i} it={it} i={i} n={list.length} mode={mode} mirror={mirror} easedRef={easedRef} fly={fly}>
            <Piece it={it} />
            {mode !== "plain" && it.kind !== "carton" && (
              <Wrap size={size} easedRef={easedRef} window={win} done={mode === "truck"} />
            )}
            {mode === "home" && slotsRef && plan[i].tag && (
              <Anchor
                id={`tag-${i}`}
                y={size[1] + 0.34 + (compact && order % 2 ? 0.72 : 0)}
                easedRef={easedRef}
                slotsRef={slotsRef}
                when={(p) => p >= tagFrom && p < SURVEY.tagsOut}
              />
            )}
            {mode === "home" && slotsRef && plan[i].stamp && (
              <Anchor
                id={`stamp-${i}`}
                y={size[1] + 0.16}
                easedRef={easedRef}
                slotsRef={slotsRef}
                when={(p) => p >= win[1] + 0.01 && p < leave}
              />
            )}
          </Thing>
        );
      })}
    </>
  );
}

/** Volumetric LiDAR survey sweep with glowing top emitter bar and floor laser tracking line. */
export function ScanSweep({ easedRef, mirror = false }: { easedRef: Smoothed; mirror?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const sheet = useRef<THREE.MeshBasicMaterial>(null);
  const topBeam = useRef<THREE.MeshBasicMaterial>(null);
  const floorLine = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const [a, b] = SURVEY.scan;
    const k = clamp01((easedRef.current - a) / (b - a));
    const on = k > 0 && k < 1;
    if (!g.current) return;
    g.current.visible = on;
    if (!on) return;

    const zPos = -1.48 + smooth(k) * 3.04;
    g.current.position.z = zPos;

    const fade = Math.min(1, k * 9, (1 - k) * 9);
    if (sheet.current) sheet.current.opacity = 0.16 * fade;
    if (topBeam.current) topBeam.current.opacity = 0.85 * fade;
    if (floorLine.current) floorLine.current.opacity = 0.95 * fade;
  });

  return (
    <group ref={g} visible={false} position={[mirror ? 0.05 : -0.05, 0, 0]}>
      <mesh position={[0, 1.08, 0]}>
        <planeGeometry args={[3.32, 2.06]} />
        <meshBasicMaterial
          ref={sheet}
          color="#7fc49b"
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 2.11, 0]}>
        <boxGeometry args={[3.34, 0.022, 0.022]} />
        <meshBasicMaterial ref={topBeam} color="#a7f3c8" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.132, 0]}>
        <planeGeometry args={[3.34, 0.042]} />
        <meshBasicMaterial ref={floorLine} color="#2f7352" transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Glassmorphic DOM pill overlays anchored to 3D cargo items:
 * survey tags ("Fragile", "Heavy · 2 people" …) and #01, #02 … manifest stamps.
 */
export function LabelLayer({
  list,
  tags,
  slotsRef,
  compact,
}: {
  list: Placed[];
  tags: TagLabels;
  slotsRef: LabelSlots;
  compact?: boolean;
}) {
  const slot = (id: string) => (el: HTMLElement | null) => {
    slotsRef.current?.set(id, el);
  };
  const plan = labelPlan(list, compact);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {list.map((it, i) => (
        <div key={i}>
          {plan[i].tag && it.tag && (
            <span ref={slot(`tag-${i}`)} data-on="0" className="group/l absolute left-0 top-0 will-change-transform">
              <span
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/80 bg-white/90 font-semibold tracking-tight text-ink shadow-[0_8px_20px_-4px_rgba(24,42,34,0.18)] backdrop-blur-md transition-[opacity,transform] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] group-data-[on=0]/l:scale-50 group-data-[on=0]/l:opacity-0 group-data-[on=1]/l:scale-100 group-data-[on=1]/l:opacity-100 ${
                  compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[11.5px]"
                }`}
              >
                <span className="relative flex size-[7px]">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-55"
                    style={{ background: TAG_DOT[it.tag] }}
                  />
                  <span
                    className="relative inline-flex size-[7px] rounded-full"
                    style={{ background: TAG_DOT[it.tag] }}
                  />
                </span>
                {tags[it.tag]}
              </span>
            </span>
          )}
          {plan[i].stamp && (
            <span ref={slot(`stamp-${i}`)} data-on="0" className="group/l absolute left-0 top-0 will-change-transform">
              <span
                className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border border-brand-300/40 bg-gradient-to-b from-brand-500 to-brand-600 font-display font-extrabold tracking-wider text-cream-100 shadow-[0_6px_16px_-2px_rgba(46,111,81,0.42)] transition-[opacity,transform] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] group-data-[on=0]/l:scale-50 group-data-[on=0]/l:opacity-0 group-data-[on=1]/l:scale-100 group-data-[on=1]/l:opacity-100 ${
                  compact ? "px-1.5 py-px text-[8.5px]" : "px-2 py-0.5 text-[10.5px]"
                }`}
              >
                #{String(i + 1).padStart(2, "0")}
              </span>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
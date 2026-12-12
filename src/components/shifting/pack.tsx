"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Piece, Print, sizeOf, type Placed, type Tag } from "./cargo";
import { LOAD, PACK, SURVEY, UNLOAD, clamp01, smooth, stagger } from "./config";

type Smoothed = { current: number };
export type TagLabels = Record<Tag, string>;
/** the DOM label elements, by id — drawn in an overlay above the canvas (see LabelLayer) */
export type LabelSlots = RefObject<Map<string, HTMLElement | null>>;

/* bubble-wrap texture: soft round bubbles on a pale sage film */
const BUBBLES = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e3f0e7";
  g.fillRect(0, 0, 64, 64);
  for (const [x, y] of [
    [16, 16],
    [48, 16],
    [0, 48],
    [32, 48],
    [64, 48],
  ]) {
    const r = g.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
    r.addColorStop(0, "#ffffff");
    r.addColorStop(0.6, "#d4e8da");
    r.addColorStop(1, "#bcd9c5");
    g.fillStyle = r;
    g.beginPath();
    g.arc(x, y, 10, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

/** when item i (of n) gets wrapped during the Pack moment */
const wrapWindow = (i: number, n: number): [number, number] => {
  const gap = n > 1 ? (PACK.to - PACK.each - PACK.from) / (n - 1) : 0;
  const a = PACK.from + i * gap;
  return [a, a + PACK.each];
};

/** Bubble wrap that grows up over a piece, then a tape band snaps around it. `done` = already wrapped. */
function Wrap({ size, easedRef, window: [a, b], done }: { size: [number, number, number]; easedRef: Smoothed; window: [number, number]; done?: boolean }) {
  const film = useRef<THREE.Group>(null);
  const tape = useRef<THREE.Group>(null);
  const [w, h, d] = size;
  useFrame(() => {
    const p = easedRef.current;
    const k = done ? 1 : smooth((p - a) / (b - a));
    const t = done ? 1 : smooth((p - b) / 0.012);
    if (film.current) {
      film.current.scale.set(1, Math.max(0.0001, k), 1);
      film.current.visible = k > 0.001;
    }
    if (tape.current) {
      tape.current.scale.set(Math.max(0.0001, t), 1, Math.max(0.0001, t));
      tape.current.visible = t > 0.001;
    }
  });
  return (
    <>
      <group ref={film} visible={false}>
        <RoundedBox args={[w + 0.05, h + 0.04, d + 0.05]} radius={0.05} smoothness={2} position={[0, (h + 0.04) / 2, 0]}>
          <meshStandardMaterial map={BUBBLES} color="#ffffff" transparent opacity={0.82} roughness={0.25} />
        </RoundedBox>
      </group>
      {/* branded packing tape snapped around the wrap */}
      <group ref={tape} position={[0, h * 0.55, 0]} visible={false}>
        <mesh>
          <boxGeometry args={[w + 0.08, 0.07, d + 0.08]} />
          <meshStandardMaterial color="#ead7ac" roughness={0.5} />
        </mesh>
        <Print tex="tape" size={[w + 0.08, 0.07]} at={[0, 0, (d + 0.08) / 2 + 0.002]} solid />
        <Print tex="tape" size={[d + 0.08, 0.07]} at={[(w + 0.08) / 2 + 0.002, 0, 0]} rot={[0, Math.PI / 2, 0]} solid />
        <Print tex="tape" size={[w + 0.08, 0.07]} at={[0, 0, -(d + 0.08) / 2 - 0.002]} rot={[0, Math.PI, 0]} solid />
        <Print tex="tape" size={[d + 0.08, 0.07]} at={[-(w + 0.08) / 2 - 0.002, 0, 0]} rot={[0, -Math.PI / 2, 0]} solid />
      </group>
    </>
  );
}

const _v = new THREE.Vector3();

/** An invisible point above a piece; each frame it moves its overlay label to the right spot on screen. */
function Anchor({ id, y, easedRef, when, slotsRef }: { id: string; y: number; easedRef: Smoothed; when: (p: number) => boolean; slotsRef: LabelSlots }) {
  const g = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const shown = useRef(false);
  useFrame(() => {
    const el = slotsRef.current?.get(id);
    if (!el || !g.current) return;
    g.current.getWorldPosition(_v).project(camera);
    const on = when(easedRef.current) && _v.z < 1;
    // keep the whole label inside the stage
    const half = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2 + 6;
    const x = Math.min(size.width - half, Math.max(half, (_v.x * 0.5 + 0.5) * size.width));
    el.style.transform = `translate(${x}px, ${(-_v.y * 0.5 + 0.5) * size.height}px)`;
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
  fragile: "#e0894a",
  heavy: "#3e7a5c",
  dismantle: "#a57a52",
  box: "#caa271",
  personal: "#5e9676",
};

type V3 = [number, number, number];
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);

/**
 * One piece, and how it moves:
 *  home  → sits still, gets wrapped, then flies in an arc to `flyTo` (the truck) and shrinks away
 *  truck → pops in as the home pieces land, pops out as they're unloaded (always wrapped)
 *  plain → flies in from `flyFrom` (the truck) and settles in place (new home, unwrapped)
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
  useFrame(() => {
    const m = g.current;
    if (!m) return;
    const p = easedRef.current;
    if (mode === "truck") {
      const [a] = stagger(LOAD, i, n);
      const [c] = stagger(UNLOAD, i, n);
      const s = smooth((p - a - 0.02) / 0.015) * (1 - smooth((p - c) / 0.012));
      m.scale.setScalar(Math.max(0.0001, s));
      m.visible = s > 0.002;
      return;
    }
    const [a, b] = stagger(mode === "home" ? LOAD : UNLOAD, i, n);
    const k = clamp01((p - a) / (b - a));
    const target = fly ?? base;
    if (mode === "home") {
      const e = smooth(k);
      m.position.set(
        base[0] + (target[0] - base[0]) * e,
        base[1] + (target[1] - base[1]) * e + Math.sin(Math.PI * k) * 1.3,
        base[2] + (target[2] - base[2]) * e
      );
      const s = 1 - 0.75 * smooth((k - 0.55) / 0.45);
      m.scale.setScalar(s);
      m.rotation.y = rot + Math.sin(Math.PI * k) * 0.5;
      m.visible = k < 1;
    } else {
      const e = easeOut(k);
      const settle = k > 0.8 ? Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.07 : 0;
      m.position.set(
        target[0] + (base[0] - target[0]) * e,
        target[1] + (base[1] - target[1]) * e + Math.sin(Math.PI * Math.min(1, k * 1.1)) * 1.3 + settle,
        target[2] + (base[2] - target[2]) * e
      );
      m.scale.setScalar(Math.max(0.0001, 0.3 + 0.7 * smooth(k * 1.4)));
      m.rotation.y = rot - Math.sin(Math.PI * k) * 0.5;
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
 *  mode "home"  → survey tags, wrap + number labels while packing, then loaded into the truck
 *  mode "truck" → already wrapped; fills up while loading, empties while unpacking
 *  mode "plain" → unwrapped, flies in from the truck (new home)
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
            {mode !== "plain" && it.kind !== "carton" && <Wrap size={size} easedRef={easedRef} window={win} done={mode === "truck"} />}
            {mode === "home" && slotsRef && plan[i].tag && (
              <Anchor id={`tag-${i}`} y={size[1] + 0.32 + (compact && order % 2 ? 0.75 : 0)} easedRef={easedRef} slotsRef={slotsRef} when={(p) => p >= tagFrom && p < SURVEY.tagsOut} />
            )}
            {mode === "home" && slotsRef && plan[i].stamp && (
              <Anchor id={`stamp-${i}`} y={size[1] + 0.14} easedRef={easedRef} slotsRef={slotsRef} when={(p) => p >= win[1] + 0.01 && p < leave} />
            )}
          </Thing>
        );
      })}
    </>
  );
}

/** Survey: a sheet of sage light sweeps through the room from back to front. */
export function ScanSweep({ easedRef, mirror = false }: { easedRef: Smoothed; mirror?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const sheet = useRef<THREE.MeshBasicMaterial>(null);
  const line = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const [a, b] = SURVEY.scan;
    const k = clamp01((easedRef.current - a) / (b - a));
    const on = k > 0 && k < 1;
    if (!g.current) return;
    g.current.visible = on;
    if (!on) return;
    g.current.position.z = -1.45 + k * 3.0;
    const fade = Math.min(1, k * 8, (1 - k) * 8);
    if (sheet.current) sheet.current.opacity = 0.22 * fade;
    if (line.current) line.current.opacity = 0.95 * fade;
  });
  return (
    <group ref={g} visible={false} position={[mirror ? 0.05 : -0.05, 0, 0]}>
      <mesh position={[0, 1.1, 0]}>
        <planeGeometry args={[3.3, 2.1]} />
        <meshBasicMaterial ref={sheet} color="#8dbf9f" transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.13, 0]}>
        <planeGeometry args={[3.3, 0.035]} />
        <meshBasicMaterial ref={line} color="#3e7a5c" transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * The labels themselves, as plain DOM over the canvas: survey tags ("Fragile", "Heavy · 2 people" …)
 * and the #01, #02 … number stamps. Anchors inside the 3D scene move and show/hide them.
 */
export function LabelLayer({ list, tags, slotsRef, compact }: { list: Placed[]; tags: TagLabels; slotsRef: LabelSlots; compact?: boolean }) {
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
                className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white/95 font-bold text-ink shadow-soft ring-1 ring-brand-500/15 transition-[opacity,scale] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] group-data-[on=0]/l:scale-60 group-data-[on=0]/l:opacity-0 ${
                  compact ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-[11.5px]"
                }`}
              >
                <span className="mr-1.5 inline-block size-[7px] rounded-full align-middle" style={{ background: TAG_DOT[it.tag] }} />
                {tags[it.tag]}
              </span>
            </span>
          )}
          {plan[i].stamp && (
          <span ref={slot(`stamp-${i}`)} data-on="0" className="group/l absolute left-0 top-0 will-change-transform">
            <span
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-brand-500 font-display font-extrabold text-cream-100 shadow-glow transition-[opacity,scale] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] group-data-[on=0]/l:scale-60 group-data-[on=0]/l:opacity-0 ${
                compact ? "px-1 py-px text-[8.5px]" : "px-1.5 py-0.5 text-[10.5px]"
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



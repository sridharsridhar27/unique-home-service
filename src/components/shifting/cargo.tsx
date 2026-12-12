"use client";

import { useMemo, type ReactNode } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getBrand, type Brand } from "./brand";
import type { ShiftId } from "@/lib/site";

/* ── tiny building blocks ── */
type V3 = [number, number, number];
type Box = { size: V3; at: V3; color: string; r?: number; rough?: number };

/** A rounded box resting on y=0 by default (at = centre position). */
function Block({ size, at, color, r = 0.04, rough = 0.75 }: Box) {
  return (
    <RoundedBox args={size} radius={Math.min(r, ...size.map((s) => s / 2.2))} smoothness={2} position={at}>
      <meshStandardMaterial color={color} roughness={rough} />
    </RoundedBox>
  );
}

const WOOD = "#c79a6c";
const WOOD_DARK = "#a57a52";
const CARTON = "#caa271";

/**
 * A printed graphic (brand stamp, tape, tag) laid on a surface. Flat, a hair above the face,
 * never casts a shadow (MoveCanvas's Shadowed skips meshes marked `decal`).
 */
export function Print({
  tex,
  size,
  at,
  rot = [0, 0, 0],
  solid = false,
}: {
  tex: keyof Brand;
  size: [number, number];
  at: V3;
  rot?: V3;
  solid?: boolean;
}) {
  const map = useMemo(() => getBrand()?.[tex] ?? null, [tex]);
  if (!map) return null;
  return (
    <mesh position={at} rotation={rot} userData={{ decal: true }} renderOrder={1}>
      <planeGeometry args={size} />
      <meshStandardMaterial
        map={map}
        transparent={!solid}
        alphaTest={solid ? 0 : 0.08}
        roughness={0.8}
        polygonOffset
        polygonOffsetFactor={-2}
        side={THREE.FrontSide}
      />
    </mesh>
  );
}

/* ── furniture & appliances (local origin = floor, centred) ── */
export function Sofa() {
  return (
    <group>
      <Block size={[1.3, 0.22, 0.56]} at={[0, 0.17, 0]} color="#6fa585" />
      <Block size={[1.3, 0.38, 0.16]} at={[0, 0.42, -0.21]} color="#5e9676" />
      <Block size={[0.14, 0.3, 0.56]} at={[-0.62, 0.32, 0]} color="#5e9676" />
      <Block size={[0.14, 0.3, 0.56]} at={[0.62, 0.32, 0]} color="#5e9676" />
      <Block size={[0.54, 0.09, 0.4]} at={[-0.28, 0.32, 0.04]} color="#8dbf9f" />
      <Block size={[0.54, 0.09, 0.4]} at={[0.28, 0.32, 0.04]} color="#8dbf9f" />
    </group>
  );
}

export function Bed() {
  return (
    <group>
      <Block size={[1.12, 0.2, 1.55]} at={[0, 0.16, 0]} color={WOOD} />
      <Block size={[1.12, 0.55, 0.08]} at={[0, 0.34, -0.78]} color={WOOD_DARK} />
      <Block size={[1.04, 0.14, 1.44]} at={[0, 0.32, 0.03]} color="#f7f3ea" r={0.06} />
      <Block size={[0.42, 0.08, 0.24]} at={[-0.25, 0.43, -0.52]} color="#ffffff" />
      <Block size={[0.42, 0.08, 0.24]} at={[0.25, 0.43, -0.52]} color="#ffffff" />
      <Block size={[1.05, 0.05, 0.72]} at={[0, 0.41, 0.34]} color="#8dbf9f" r={0.02} />
    </group>
  );
}

export function Wardrobe() {
  return (
    <group>
      <Block size={[0.82, 1.55, 0.46]} at={[0, 0.78, 0]} color={WOOD} r={0.03} />
      <Block size={[0.012, 1.4, 0.01]} at={[0, 0.8, 0.235]} color={WOOD_DARK} />
      <Block size={[0.03, 0.18, 0.03]} at={[-0.06, 0.85, 0.24]} color="#e9e2d2" />
      <Block size={[0.03, 0.18, 0.03]} at={[0.06, 0.85, 0.24]} color="#e9e2d2" />
    </group>
  );
}

export function TvUnit() {
  return (
    <group>
      <Block size={[1.0, 0.34, 0.36]} at={[0, 0.17, 0]} color={WOOD} />
      <Block size={[0.9, 0.52, 0.04]} at={[0, 0.66, -0.06]} color="#1d2522" r={0.02} rough={0.35} />
      <Block size={[0.12, 0.08, 0.12]} at={[0, 0.38, -0.06]} color="#2c3532" />
    </group>
  );
}

export function Fridge() {
  return (
    <group>
      <Block size={[0.56, 1.32, 0.56]} at={[0, 0.66, 0]} color="#e4ebe8" r={0.05} rough={0.4} />
      <Block size={[0.54, 0.01, 0.01]} at={[0, 0.9, 0.285]} color="#b9c6c1" />
      <Block size={[0.03, 0.3, 0.03]} at={[0.22, 1.1, 0.3]} color="#9fb0aa" />
      <Block size={[0.03, 0.36, 0.03]} at={[0.22, 0.6, 0.3]} color="#9fb0aa" />
    </group>
  );
}

export function Washer() {
  return (
    <group>
      <Block size={[0.52, 0.62, 0.5]} at={[0, 0.31, 0]} color="#f3f3ef" r={0.04} rough={0.45} />
      <mesh position={[0, 0.27, 0.255]}>
        <torusGeometry args={[0.15, 0.025, 10, 28]} />
        <meshStandardMaterial color="#9aa8a2" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.27, 0.25]}>
        <circleGeometry args={[0.14, 28]} />
        <meshStandardMaterial color="#a9c7d6" roughness={0.2} />
      </mesh>
      <Block size={[0.46, 0.06, 0.02]} at={[0, 0.54, 0.25]} color="#c7d9cb" />
    </group>
  );
}

export function AcOutdoor() {
  return (
    <group>
      <Block size={[0.7, 0.5, 0.3]} at={[0, 0.25, 0]} color="#eef0ec" r={0.03} />
      <mesh position={[-0.1, 0.25, 0.155]}>
        <circleGeometry args={[0.17, 24]} />
        <meshStandardMaterial color="#56625d" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Microwave() {
  return (
    <group>
      <Block size={[0.46, 0.27, 0.34]} at={[0, 0.135, 0]} color="#2f3a36" r={0.03} rough={0.4} />
      <Block size={[0.27, 0.17, 0.01]} at={[-0.06, 0.14, 0.17]} color="#55706a" />
    </group>
  );
}

export function Plant() {
  return (
    <group>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.13, 0.1, 0.26, 16]} />
        <meshStandardMaterial color="#d9cbb0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <icosahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#5e9676" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

export function Suitcase() {
  return (
    <group>
      <Block size={[0.4, 0.55, 0.2]} at={[0, 0.3, 0]} color="#3e7a5c" r={0.05} />
      <Block size={[0.14, 0.06, 0.03]} at={[0, 0.61, 0]} color="#1d2522" />
      {/* "Unique Home Service" luggage tag hanging off the handle */}
      <Print tex="tag" size={[0.16, 0.1]} at={[0.09, 0.5, 0.106]} rot={[0, 0, -0.18]} />
    </group>
  );
}

/** A sealed carton with a tape strip. */
/** A sealed carton: brand stamp on the front and side, branded packing tape on top. */
export function Carton({ s = [0.42, 0.34, 0.36] }: { s?: V3 }) {
  const [w, h, d] = s;
  const ratio = 512 / 288; // stamp texture aspect
  const front = Math.min(w * 0.8, h * 0.66 * ratio);
  const side = Math.min(d * 0.8, h * 0.66 * ratio);
  return (
    <group>
      <Block size={s} at={[0, h / 2, 0]} color={CARTON} r={0.015} rough={0.9} />
      <Print tex="stamp" size={[front, front / ratio]} at={[0, h * 0.48, d / 2 + 0.003]} />
      <Print tex="stamp" size={[side, side / ratio]} at={[w / 2 + 0.003, h * 0.48, 0]} rot={[0, Math.PI / 2, 0]} />
      <Print tex="tape" size={[w + 0.004, 0.1]} at={[0, h + 0.003, 0]} rot={[-Math.PI / 2, 0, 0]} solid />
    </group>
  );
}

/* ── every kind of thing that can be moved ── */
export type Kind = "sofa" | "bed" | "wardrobe" | "tv" | "fridge" | "washer" | "ac" | "microwave" | "plant" | "suitcase" | "carton";
/** what the surveyor tags on it */
export type Tag = "fragile" | "heavy" | "dismantle" | "box" | "personal";

const PIECES: Record<Exclude<Kind, "carton">, () => ReactNode> = {
  sofa: Sofa,
  bed: Bed,
  wardrobe: Wardrobe,
  tv: TvUnit,
  fridge: Fridge,
  washer: Washer,
  ac: AcOutdoor,
  microwave: Microwave,
  plant: Plant,
  suitcase: Suitcase,
};

/** outer size (w × h × d) of each piece — used for the bubble wrap and label height */
export const SIZE: Record<Exclude<Kind, "carton">, V3> = {
  sofa: [1.34, 0.62, 0.6],
  bed: [1.16, 0.64, 1.6],
  wardrobe: [0.86, 1.58, 0.5],
  tv: [1.04, 0.95, 0.4],
  fridge: [0.6, 1.35, 0.6],
  washer: [0.56, 0.65, 0.54],
  ac: [0.74, 0.53, 0.34],
  microwave: [0.5, 0.3, 0.38],
  plant: [0.36, 0.74, 0.36],
  suitcase: [0.44, 0.66, 0.24],
};

export type Placed = { kind: Kind; at: V3; rot?: number; s?: V3; tag?: Tag };

export const sizeOf = (it: Placed): V3 => (it.kind === "carton" ? (it.s ?? CARTON_SIZE) : SIZE[it.kind]);

export function Piece({ it }: { it: Placed }) {
  if (it.kind === "carton") return <Carton s={it.s} />;
  const El = PIECES[it.kind];
  return <El />;
}

const CARTON_SIZE: V3 = [0.42, 0.34, 0.36];
const box = (at: V3, s?: V3, rot?: number, tag?: Tag): Placed => ({ kind: "carton", at, s, rot, tag });

/* ── what sits in each home, per cargo type (home-local coordinates; floor ≈ 3.4 × 3.0) ── */
export const HOME_SETS: Record<ShiftId, Placed[]> = {
  home: [
    { kind: "bed", at: [-0.85, 0, -0.55], tag: "dismantle" },
    { kind: "wardrobe", at: [-1.42, 0, 0.75], rot: Math.PI / 2, tag: "dismantle" },
    { kind: "sofa", at: [0.62, 0, -1.12] },
    { kind: "tv", at: [0.62, 0, 0.55], rot: Math.PI, tag: "fragile" },
    { kind: "fridge", at: [1.42, 0, -1.15], tag: "heavy" },
    { kind: "plant", at: [1.45, 0, 1.0] },
    box([-0.1, 0, 1.15], undefined, 0, "box"),
    box([0.3, 0, 1.2], [0.34, 0.28, 0.3], 0.3),
  ],
  appliances: [
    { kind: "fridge", at: [-1.2, 0, -1.12], tag: "heavy" },
    { kind: "washer", at: [-0.5, 0, -1.15], tag: "heavy" },
    { kind: "tv", at: [0.5, 0, -1.2], tag: "fragile" },
    { kind: "ac", at: [1.32, 0, -1.25] },
    box([-1.05, 0, 0.55], [0.5, 0.36, 0.42]),
    { kind: "microwave", at: [-1.05, 0.36, 0.55], tag: "fragile" },
    { kind: "plant", at: [1.42, 0, 1.0] },
  ],
  goods: [
    box([-1.15, 0, -1.05], [0.5, 0.4, 0.45], 0, "box"),
    box([-0.6, 0, -1.08], [0.5, 0.4, 0.45], 0.1),
    box([-1.12, 0.4, -1.04], [0.42, 0.34, 0.36], -0.12),
    box([0.1, 0, -1.1], [0.36, 0.3, 0.32]),
    box([0.75, 0, -1.08], [0.6, 0.3, 0.4]),
    box([0.75, 0.3, -1.08], [0.38, 0.3, 0.34], 0.2),
    { kind: "suitcase", at: [1.35, 0, -0.6], rot: -0.4, tag: "personal" },
    { kind: "suitcase", at: [1.4, 0, -0.1], rot: -0.2 },
    box([-0.9, 0, 0.6], [0.44, 0.36, 0.4], 0.35),
    box([-0.3, 0, 0.9], undefined, -0.2),
    { kind: "plant", at: [1.42, 0, 1.0], tag: "fragile" },
  ],
};

/* ── what rides inside the truck (cargo-floor local coordinates: x −1.2…0.4, z −0.5…0.5) ── */
const TB: V3 = [0.36, 0.32, 0.4];
const row = (z: number, layers: number, xs: number[]): Placed[] =>
  xs.flatMap((x) => Array.from({ length: layers }, (_, l) => box([x, l * 0.32, z], TB)));

export const TRUCK_SETS: Record<ShiftId, Placed[]> = {
  home: [
    { kind: "sofa", at: [-0.5, 0, -0.2] },
    { kind: "fridge", at: [0.1, 0, -0.2] },
    ...row(0.28, 2, [-0.95, -0.55, -0.15]),
    { kind: "plant", at: [0.2, 0, 0.3] },
  ],
  appliances: [
    { kind: "fridge", at: [-0.9, 0, -0.2] },
    { kind: "washer", at: [-0.85, 0, 0.28] },
    { kind: "tv", at: [-0.15, 0, -0.22] },
    { kind: "ac", at: [-0.15, 0, 0.3] },
    box([0.2, 0, -0.22], TB),
    { kind: "microwave", at: [0.2, 0, 0.28] },
  ],
  goods: [
    ...row(-0.22, 3, [-0.95, -0.55, -0.15]),
    ...row(0.26, 2, [-0.95, -0.55]),
    { kind: "suitcase", at: [-0.12, 0, 0.27], rot: Math.PI / 2 },
    box([0.22, 0, 0.0], TB),
  ],
};

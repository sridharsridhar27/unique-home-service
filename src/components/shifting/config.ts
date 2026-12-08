import type { RefObject } from "react";

/** Playback position of the move, 0 → 1 (written by the autoplay clock, read inside useFrame). */
export type Progress = RefObject<{ p: number }>;

type V3 = [number, number, number];

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

export const smoother = (v: number) => {
  const x = clamp01(v);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ── the five moments along the progress ── */
export const DRIVE_FROM = 0.6;
export const DRIVE_TO = 0.84;

/** progress range of each moment: 0 Survey · 1 Pack · 2 Load · 3 Move · 4 Unpack */
export const MOMENT_RANGE: [number, number][] = [
  [0, 0.25],
  [0.25, 0.43],
  [0.43, 0.58],
  [0.58, 0.9],
  [0.9, 1],
];

export const momentAt = (p: number) => {
  const i = MOMENT_RANGE.findIndex(([, hi]) => p < hi);
  return i === -1 ? 4 : i;
};

/** how far through the truck's drive we are, 0 → 1 (quintic ease for natural acceleration & braking) */
export const driveT = (p: number) => smoother((p - DRIVE_FROM) / (DRIVE_TO - DRIVE_FROM));

/* ── the action inside a moment happens while the progress creeps through it ── */
/** Survey: scan sweep + tags */
export const SURVEY = { scan: [0.15, 0.235] as const, tagsFrom: 0.155, tagStep: 0.014, tagsOut: 0.255 };
/** Pack: items wrap one after another */
export const PACK = { from: 0.27, to: 0.4, each: 0.035 };
/** Load: items fly from the home into the truck, then straps */
export const LOAD = { from: 0.432, to: 0.55, each: 0.03, straps: [0.552, 0.57] as const };
/** Unpack: items fly from the truck into the new home */
export const UNLOAD = { from: 0.905, to: 0.98, each: 0.028 };

/** item i of n moving during a window */
export const stagger = (w: { from: number; to: number; each: number }, i: number, n: number): [number, number] => {
  const gap = n > 1 ? (w.to - w.each - w.from) / (n - 1) : 0;
  const a = w.from + i * gap;
  return [a, a + w.each];
};

/* ── autoplay script (seconds): glide = eased move to a point, creep = slow steady move through a moment ── */
const SCRIPT: { to: number; secs: number; creep?: boolean }[] = [
  { to: 0.15, secs: 2.2 }, // overview → survey
  { to: 0.24, secs: 3.6, creep: true }, // scan + tags
  { to: 0.27, secs: 0.9 }, // → pack
  { to: 0.41, secs: 4.4, creep: true }, // wrapping
  { to: 0.43, secs: 0.8 }, // → load
  { to: 0.575, secs: 4.6, creep: true }, // items fly into the truck, straps
  { to: DRIVE_FROM, secs: 0.7 },
  { to: DRIVE_TO, secs: 4.4 }, // the drive
  { to: 0.9, secs: 1.2 }, // → new home
  { to: 0.985, secs: 4.0, creep: true }, // items fly into the new home
  { to: 1, secs: 0.6 },
  { to: 1, secs: 2.6 }, // hold
];

/** overall playback speed (1 = the timings above; higher = faster) */
const SPEED = 1.5;

type Step = { t0: number; t1: number; from: number; to: number; creep: boolean };

export const TIMELINE: Step[] = (() => {
  const out: Step[] = [];
  let t = 0;
  let from = 0;
  for (const s of SCRIPT) {
    const secs = s.secs / SPEED;
    out.push({ t0: t, t1: t + secs, from, to: s.to, creep: !!s.creep });
    t += secs;
    from = s.to;
  }
  return out;
})();

export const DURATION = TIMELINE[TIMELINE.length - 1].t1;

/** progress for a playback time (seconds) */
export const progressAt = (time: number) => {
  const s = TIMELINE.find((x) => time < x.t1) ?? TIMELINE[TIMELINE.length - 1];
  const k = clamp01((time - s.t0) / (s.t1 - s.t0));
  return lerp(s.from, s.to, s.creep ? k : smoother(k));
};

/** playback time at which each moment begins (used by the step buttons) */
const startOf = (p: number) => (TIMELINE.find((s) => s.from === p) ?? TIMELINE[0]).t0;
export const MOMENT_START = [startOf(0.15), startOf(0.27), startOf(0.43), startOf(DRIVE_FROM), startOf(0.9)];

/* ── two layouts of the same miniature world ──
-  wide: homes left & right, road across (desktop / tablet)
-  tall: old home on top, road down the side, new home at the bottom (phones) */
type Key = { t: number; pos: (p: number) => V3; tgt: (p: number) => V3 };
const at = (v: V3) => () => v;
const drift = (base: V3, ampY: number, phase: number) => (p: number): V3 => [
  base[0],
  base[1] + Math.sin(p * Math.PI * 6 + phase) * ampY,
  base[2],
];

export type Layout = {
  tall: boolean;
  base: [number, number]; // width (x) × depth (z)
  oldHome: V3;
  newHome: V3;
  /** which side wall each home has (−1 left, 1 right) and where its path to the road goes */
  oldSide: -1 | 1;
  newSide: -1 | 1;
  path: { at: V3; size: [number, number] }; // home-local
  road: { at: V3; length: number; alongZ: boolean };
  truckFrom: V3;
  truckTo: V3;
  truckRot: number;
  trees: V3[]; // x, z, scale
  grass: [number, number, number, number][]; // x, z, w, d
  keys: Key[];
};

const W_ROAD_Z = 2.35;
const wTruck = (p: number): V3 => [lerp(-1.7, 1.7, driveT(p)), 0, W_ROAD_Z];

export const WIDE: Layout = {
  tall: false,
  base: [19, 8.2],
  oldHome: [-5.4, 0, -0.7],
  newHome: [5.4, 0, -0.7],
  oldSide: -1,
  newSide: 1,
  path: { at: [0, 0.012, 2.1], size: [0.8, 1.2] },
  road: { at: [0, 0.012, W_ROAD_Z], length: 18.4, alongZ: false },
  truckFrom: [-1.7, 0, W_ROAD_Z],
  truckTo: [1.7, 0, W_ROAD_Z],
  truckRot: 0,
  trees: [
    [-8.6, -2.6, 1.1],
    [-2.9, -2.4, 0.9],
    [-1.6, -3.1, 1.2],
    [0.3, -2.4, 0.8],
    [1.7, -3.0, 1.15],
    [2.9, -2.3, 0.85],
    [8.6, -2.6, 1.05],
    [7.8, 3.55, 0.75],
    [-7.4, 3.55, 0.8],
  ],
  grass: [
    [-7.6, -2.9, 2.8, 1.6],
    [0, -2.6, 4.4, 1.8],
    [7.6, -2.9, 2.8, 1.6],
    [-1.2, 3.55, 3.4, 0.7],
    [6.2, 3.55, 4.8, 0.7],
  ],
  keys: [
    { t: 0, pos: drift([0.6, 8.6, 13.5], 0.08, 0), tgt: at([0, 0.2, 0]) },
    { t: 0.15, pos: at([-2.2, 4.3, 5.5]), tgt: at([-5.4, 0.55, -0.8]) },
    { t: 0.235, pos: drift([-2.3, 4.2, 5.3], 0.05, 1.2), tgt: at([-5.4, 0.55, -0.8]) },
    { t: 0.27, pos: at([-3.4, 2.7, 3.5]), tgt: at([-5.5, 0.6, -0.9]) },
    { t: 0.41, pos: drift([-3.9, 2.3, 2.9], 0.04, 2.4), tgt: at([-5.6, 0.6, -0.9]) },
    { t: 0.45, pos: at([1.0, 4.6, 7.4]), tgt: at([-3.3, 0.8, 0.4]) },
    { t: 0.575, pos: drift([0.8, 4.4, 7.2], 0.05, 3.6), tgt: at([-3.0, 0.8, 0.6]) },
    {
      t: DRIVE_FROM,
      pos: (p) => [wTruck(p)[0] + 1.4, 1.9 + Math.sin(p * 40) * 0.025, 7.4],
      tgt: (p) => [wTruck(p)[0], 0.7, W_ROAD_Z],
    },
    {
      t: DRIVE_TO,
      pos: (p) => [wTruck(p)[0] + 1.4, 1.9 + Math.sin(p * 40) * 0.025, 7.4],
      tgt: (p) => [wTruck(p)[0], 0.7, W_ROAD_Z],
    },
    { t: 0.9, pos: at([2.6, 3.9, 6.2]), tgt: at([4.4, 0.55, 0.0]) },
    { t: 1, pos: drift([2.4, 3.9, 6.0], 0.05, 4.8), tgt: at([4.6, 0.55, -0.2]) },
  ],
};

const T_ROAD_X = -2.35;
const tTruckZ = (p: number) => lerp(-4.0, 3.5, driveT(p));

export const TALL: Layout = {
  tall: true,
  base: [7.6, 17],
  oldHome: [0.9, 0, -4.7],
  newHome: [0.9, 0, 4.3],
  oldSide: 1,
  newSide: 1,
  path: { at: [-2.05, 0.012, 0.6], size: [0.5, 0.8] },
  road: { at: [T_ROAD_X, 0.012, 0], length: 16.4, alongZ: true },
  truckFrom: [T_ROAD_X, 0, -4.0],
  truckTo: [T_ROAD_X, 0, 3.5],
  truckRot: -Math.PI / 2,
  trees: [
    [3.0, -0.9, 1.0],
    [1.8, 0.4, 0.8],
    [3.1, 1.3, 1.05],
    [0.4, -0.5, 0.7],
    [-3.3, -7.6, 0.75],
    [3.2, 7.6, 0.85],
    [-3.3, 7.5, 0.7],
  ],
  grass: [
    [2.0, 0.1, 3.8, 2.6],
    [-0.2, -7.7, 6.4, 0.7],
    [0.4, 7.75, 4.4, 0.6],
  ],
  keys: [
    { t: 0, pos: drift([0.3, 17.5, 14.5], 0.1, 0), tgt: at([0.2, 0, 0.3]) },
    { t: 0.15, pos: at([0.1, 10.6, 3.6]), tgt: at([-0.1, 0.4, -4.4]) },
    { t: 0.235, pos: drift([0.1, 10.2, 3.3], 0.06, 1.1), tgt: at([-0.05, 0.4, -4.45]) },
    { t: 0.27, pos: at([0.5, 9.2, 2.0]), tgt: at([0.3, 0.4, -4.6]) },
    { t: 0.41, pos: drift([0.6, 8.6, 1.4], 0.05, 2.2), tgt: at([0.4, 0.4, -4.7]) },
    { t: 0.45, pos: at([-0.4, 11.4, 2.9]), tgt: at([-0.6, 0.3, -4.0]) },
    { t: 0.575, pos: drift([-0.4, 11.6, 3.1], 0.06, 3.3), tgt: at([-0.6, 0.3, -3.9]) },
    { t: DRIVE_FROM, pos: (p) => [0.1, 16.2, tTruckZ(p) * 0.3 + 13.4], tgt: (p) => [0, 0, tTruckZ(p) * 0.3 + 0.2] },
    { t: DRIVE_TO, pos: (p) => [0.1, 16.2, tTruckZ(p) * 0.3 + 13.4], tgt: (p) => [0, 0, tTruckZ(p) * 0.3 + 0.2] },
    { t: 0.9, pos: at([0.2, 11.4, 11.4]), tgt: at([0.1, 0.3, 4.0]) },
    { t: 1, pos: drift([0.3, 11.0, 11.2], 0.06, 4.4), tgt: at([0.2, 0.3, 4.1]) },
  ],
};
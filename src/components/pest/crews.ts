import { path, type Body } from "../construction/Worker";
import { lerp, smooth, span, type V3 } from "./config";
import type { Job, Member } from "./Crew";

/*
 * Where each technician stands and what his tool touches, second by second — in this scene's units — timed to the
 * 4 steps (Inspect 0–2.5 · Detect 2.5–5 · Treat 5–7.5 · Protected 7.5–10) and to the exact moments and places the
 * treatment appears (the gel at 5.25 / 6.0 / 6.75 s, the termite barrier from 5.1 to 7.3 s, the drops).
 * Crews walk in at the start and out at the end, so the loop is seamless.
 */

const PI = Math.PI;
/** a value that rises 0 → 1 → 0 over [a, b] (for a quick detour of the tool) */
const bell = (t: number, a: number, b: number) => {
  const u = (t - a) / (b - a);
  return u <= 0 || u >= 1 ? 0 : smooth(Math.min(1, u * 3)) * smooth(Math.min(1, (1 - u) * 3));
};
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** a point moving along a polyline as t goes from a to b */
function along(pts: V3[], t: number, a: number, b: number): V3 {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a))) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(u));
  return mix(pts[i], pts[i + 1], u - i);
}
const faceTo = (from: [number, number], to: [number, number]) => Math.atan2(to[0] - from[0], to[1] - from[1]);

/* ───────────── cockroach · kitchen ───────────── */

/** the three gel drops at each hiding spot (matching the Gel groups in Kitchen) */
const GEL: V3[][] = [
  [
    [-1.39, 0.05, -0.92],
    [-1.23, 0.05, -0.97],
    [-1.09, 0.05, -0.91],
  ],
  [
    [2.23, 0.91, -1.94],
    [2.39, 0.96, -1.94],
    [2.53, 0.9, -1.94],
  ],
  [
    [0.86, 2.28, -1.94],
    [1.02, 2.33, -1.94],
    [1.16, 2.27, -1.94],
  ],
];
const GEL_T = [5.25, 6.0, 6.75];
/** the nozzle runs over the three drops as they appear */
const gelRun = (spot: number, t: number) => along(GEL[spot], t, GEL_T[spot] - 0.12, GEL_T[spot] + 0.28);
const gelOn = (spot: number, t: number) => (t > GEL_T[spot] - 0.12 && t < GEL_T[spot] + 0.3 ? 1 : 0);

const SINK: [number, number] = [-2.3, -0.3];
const sinkFace = faceTo(SINK, [-1.25, -0.9]);
const sinkTech: Member = {
  body: path([
    { t: 0, x: -6.6, z: 0.4, face: PI / 2 },
    { t: 1.3, x: SINK[0], z: SINK[1], face: PI / 2 },
    { t: 1.55, x: SINK[0], z: SINK[1], face: sinkFace, lean: 0.15 },
    { t: 2.6, x: SINK[0], z: SINK[1], face: sinkFace, lean: 0.2 },
    { t: 3.0, x: SINK[0], z: SINK[1], face: sinkFace, crouch: 1, lean: 0.3 },
    { t: 6.3, x: SINK[0], z: SINK[1], face: sinkFace, crouch: 1, lean: 0.3 },
    { t: 6.8, x: SINK[0], z: SINK[1], face: sinkFace },
    { t: 7.3, x: -2.4, z: 0.2, face: 0.35 },
    { t: 7.6, x: -2.4, z: 0.2, face: 0.35, thumb: 0 },
    { t: 7.95, x: -2.4, z: 0.2, face: 0.35, thumb: 1 },
    { t: 8.85, x: -2.4, z: 0.2, face: 0.35, thumb: 1 },
    { t: 9.05, x: -2.4, z: 0.2, face: 0.35, thumb: 0 },
    { t: 10, x: -6.6, z: 0.4, face: -PI / 2 },
  ]),
  job: (t): Job => {
    if (t < 1.5) return null;
    // torch along the cabinet under the sink, then onto the spot itself
    if (t < 2.7) return { tool: "torch", at: [-1.3 + Math.sin(t * 2.2) * 0.4, 1.25, -1.12], on: 1 };
    if (t < 4.6) return { tool: "torch", at: [-1.25 + Math.sin(t * 1.5) * 0.12, 0.1, -0.86], on: 1 };
    // gel gun: hover over the spot, then run the nozzle over the drops as they appear
    if (t < 5.13) return { tool: "gel", at: [GEL[0][0][0], 0.3, GEL[0][0][2] + 0.05], on: 0 };
    if (t < 5.55) return { tool: "gel", at: gelRun(0, t), on: gelOn(0, t) };
    if (t < 6.3) return { tool: "gel", at: mix(GEL[0][2], [-1.05, 0.35, -0.75], span(t, 5.55, 5.9)), on: 0 };
    return null;
  },
};

const GAP: [number, number] = [2.22, -0.58];
const STOVE: [number, number] = [1.12, -0.62];
const stoveTech: Member = {
  body: path([
    { t: 0, x: 6.8, z: 0.3, face: -PI / 2 },
    { t: 1.3, x: 2.3, z: -0.4, face: -PI / 2 },
    { t: 1.55, x: 2.3, z: -0.4, face: faceTo([2.3, -0.4], [1.1, -1.9]), lean: 0.1 },
    { t: 2.6, x: 2.3, z: -0.4, face: faceTo([2.3, -0.4], [1.1, -1.9]), lean: 0.1 },
    { t: 3.0, x: GAP[0], z: GAP[1], face: faceTo(GAP, [2.37, -1.95]), lean: 0.2 },
    { t: 3.9, x: GAP[0], z: GAP[1], face: faceTo(GAP, [2.37, -1.95]), lean: 0.2 },
    { t: 4.15, x: STOVE[0], z: STOVE[1], face: faceTo(STOVE, [1.0, -1.95]), lean: 0.25 },
    { t: 5.3, x: STOVE[0], z: STOVE[1], face: faceTo(STOVE, [1.0, -1.95]), lean: 0.25 },
    // to the fridge gap for the first gel, then back to the stove wall for the second
    { t: 5.7, x: GAP[0], z: GAP[1], face: faceTo(GAP, [2.38, -1.95]), crouch: 0.45, lean: 0.35 },
    { t: 6.3, x: GAP[0], z: GAP[1], face: faceTo(GAP, [2.38, -1.95]), crouch: 0.45, lean: 0.35 },
    { t: 6.55, x: STOVE[0], z: STOVE[1], face: faceTo(STOVE, [1.01, -1.95]), lean: 0.3 },
    { t: 7.05, x: STOVE[0], z: STOVE[1], face: faceTo(STOVE, [1.01, -1.95]), lean: 0.3 },
    { t: 7.4, x: 1.65, z: 0.1, face: -0.3 },
    { t: 7.65, x: 1.65, z: 0.1, face: -0.3, thumb: 0 },
    { t: 8.0, x: 1.65, z: 0.1, face: -0.3, thumb: 1 },
    { t: 8.85, x: 1.65, z: 0.1, face: -0.3, thumb: 1 },
    { t: 9.05, x: 1.65, z: 0.1, face: -0.3, thumb: 0 },
    { t: 10, x: 6.8, z: 0.3, face: PI / 2 },
  ]),
  job: (t): Job => {
    if (t < 1.5) return null;
    if (t < 2.75) return { tool: "torch", at: [1.05 + Math.sin(t * 2) * 0.45, 2.5, -1.9], on: 1 }; // hood and backsplash
    if (t < 3.95) return { tool: "torch", at: [2.37, 1.05 + Math.sin(t * 3) * 0.12, -1.95], on: 1 }; // the gap by the fridge
    if (t < 4.7) return { tool: "torch", at: [1.0 + Math.sin(t * 2.5) * 0.1, 2.42, -1.95], on: 1 }; // behind the stove
    if (t < 5.85) return { tool: "gel", at: mix([1.2, 2.1, -1.6], [GEL[1][0][0], GEL[1][0][1] + 0.1, -1.85], span(t, 5.35, 5.85)), on: 0 };
    if (t < 6.32) return { tool: "gel", at: gelRun(1, t), on: gelOn(1, t) };
    if (t < 6.6) return { tool: "gel", at: mix(GEL[1][2], [GEL[2][0][0], GEL[2][0][1], -1.85], span(t, 6.32, 6.6)), on: 0 };
    if (t < 7.08) return { tool: "gel", at: gelRun(2, t), on: gelOn(2, t) };
    return null;
  },
};

export const KITCHEN_CREW: Member[] = [sinkTech, stoveTech];

/* ───────────── termite · living room ───────────── */

/** the barrier's leading edge along the base of the wall (same timing as the Barrier in LivingRoom) */
const barrierX = (t: number) => -4.5 + 9 * span(t, 5.1, 7.3);
/** in front of the TV unit and the wardrobe the nozzle works along their fronts (the wall base is behind them) */
function wallZ(x: number) {
  const tv = smooth((x + 1.75) / 0.3) * smooth((1.45 - x) / 0.3);
  return lerp(-1.82, -1.36, tv);
}
/** the drops where the sprayer man injects the door frame and the wall (see LivingRoom) */
export const TERMITE_DROP_T = [5.6, 6.0];
const JAMB: V3 = [-3.3, 0.55, -1.78];
const WALL: V3 = [-1.75, 0.55, -1.9];
function nozzle(t: number): V3 {
  const x = Math.min(1.45, barrierX(t));
  let p: V3 = [x, 0.12, wallZ(x)];
  p = mix(p, JAMB, bell(t, TERMITE_DROP_T[0] - 0.25, TERMITE_DROP_T[0] + 0.15));
  p = mix(p, WALL, bell(t, TERMITE_DROP_T[1] - 0.22, TERMITE_DROP_T[1] + 0.18));
  return p;
}
const sprayBody = (t: number): Body => {
  let sx = 0;
  for (let k = -2; k <= 2; k++) sx += nozzle(t + k * 0.12)[0];
  // walk a step behind the nozzle, kept in frame, facing where he sprays
  const x = Math.min(0.3, Math.max(-3.3, sx / 5 - 0.85));
  const n = nozzle(t);
  return { x, z: -0.85, face: faceTo([x, -0.85], [n[0], n[2]]), lean: 0.25 };
};
const SPRAY_IN = path([
  { t: 0, x: -6.8, z: 0.2, face: PI / 2 },
  { t: 1.3, x: -2.3, z: -0.5, face: PI / 2 },
  { t: 1.55, x: -2.3, z: -0.5, face: faceTo([-2.3, -0.5], [-3.3, -1.84]) },
  { t: 3.2, x: -2.3, z: -0.5, face: faceTo([-2.3, -0.5], [-3.3, -1.84]) },
  { t: 3.55, x: -2.3, z: -0.5, face: faceTo([-2.3, -0.5], [-1.6, -1.96]) },
  { t: 4.35, x: -2.3, z: -0.5, face: faceTo([-2.3, -0.5], [-1.6, -1.96]) },
  { t: 5.05, ...sprayBody(5.05) },
]);
const SPRAY_OUT = path([
  { t: 7.35, ...sprayBody(7.35) },
  { t: 7.7, x: 0.3, z: -0.6, face: 0.4 },
  { t: 7.75, x: 0.3, z: -0.6, face: 0.4, thumb: 0 },
  { t: 8.1, x: 0.3, z: -0.6, face: 0.4, thumb: 1 },
  { t: 8.85, x: 0.3, z: -0.6, face: 0.4, thumb: 1 },
  { t: 9.05, x: 0.3, z: -0.6, face: 0.4, thumb: 0 },
  { t: 10, x: 6.8, z: 0.2, face: PI / 2 },
]);
const sprayTech: Member = {
  tank: true,
  body: (t) => (t < 5.05 ? SPRAY_IN(t) : t < 7.35 ? sprayBody(t) : SPRAY_OUT(t)),
  job: (t): Job => {
    if (t < 1.55) return null;
    if (t < 2.75) return { tool: "torch", at: [-3.3, 1.2 + span(t, 1.6, 2.6) * 0.9, -1.82], on: 1 }; // up the door frame
    if (t < 3.45) return { tool: "torch", at: [-3.3, 0.95 + Math.sin(t * 4) * 0.1, -1.84], on: 1 };
    if (t < 4.45) return { tool: "torch", at: [-1.6 + Math.sin(t * 3) * 0.12, 0.95, -1.94], on: 1 }; // along the wall
    if (t < 5.1) return { tool: "sprayer", at: nozzle(5.1), on: 0 };
    if (t < 7.35) return { tool: "sprayer", at: nozzle(t), on: 1 };
    if (t < 7.6) return { tool: "sprayer", at: nozzle(7.3), on: 0 };
    return null;
  },
};

/** the drill holes / injection points at the wardrobe plinth (the third Drops in LivingRoom) */
const HOLES: V3[] = [
  [2.0, 0.09, -1.3],
  [2.3, 0.09, -1.3],
  [2.6, 0.09, -1.3],
];
const WARD: [number, number] = [2.3, -0.38];
const drillTech: Member = {
  body: path([
    { t: 0, x: 6.8, z: 0.25, face: -PI / 2 },
    { t: 1.3, x: 1.35, z: -0.3, face: -PI / 2 },
    { t: 1.55, x: 1.35, z: -0.3, face: faceTo([1.35, -0.3], [2.6, -1.36]), lean: 0.15 },
    { t: 3.4, x: 1.35, z: -0.3, face: faceTo([1.35, -0.3], [2.6, -1.36]), lean: 0.15 },
    { t: 3.75, x: WARD[0], z: WARD[1], face: PI, lean: 0.15 },
    { t: 4.1, x: WARD[0], z: WARD[1], face: PI, crouch: 1, lean: 0.3 },
    { t: 7.1, x: WARD[0], z: WARD[1], face: PI, crouch: 1, lean: 0.3 },
    { t: 7.4, x: WARD[0], z: WARD[1], face: PI },
    { t: 7.7, x: 1.9, z: 0.15, face: -0.35 },
    { t: 7.8, x: 1.9, z: 0.15, face: -0.35, thumb: 0 },
    { t: 8.15, x: 1.9, z: 0.15, face: -0.35, thumb: 1 },
    { t: 8.85, x: 1.9, z: 0.15, face: -0.35, thumb: 1 },
    { t: 9.05, x: 1.9, z: 0.15, face: -0.35, thumb: 0 },
    { t: 10, x: 6.8, z: 0.25, face: PI / 2 },
  ]),
  job: (t): Job => {
    if (t < 1.55) return null;
    if (t < 3.8) return { tool: "torch", at: [2.6 + Math.sin(t * 1.6) * 0.7, 1.8 + Math.sin(t * 2.3) * 0.35, -1.36], on: 1 }; // over the wardrobe
    if (t < 4.6) return { tool: "torch", at: [1.95, 0.55 + Math.sin(t * 4) * 0.08, -1.33], on: 1 }; // its base
    if (t < 5.6) return { tool: "drill", at: [HOLES[0][0], 0.25, -1.12], on: 0 };
    // drilling: each hole in turn, the bit pushed in
    if (t < 6.48) {
      const i = Math.min(2, Math.floor((t - 5.6) / 0.3));
      const f = (t - 5.6 - i * 0.3) / 0.3;
      const push = Math.sin(Math.min(1, f / 0.8) * PI) * 0.06;
      const p: V3 = f > 0.8 && i < 2 ? mix(HOLES[i], HOLES[i + 1], (f - 0.8) / 0.2) : HOLES[i];
      return { tool: "drill", at: [p[0], p[1], p[2] - push], on: f < 0.8 ? 1 : 0 };
    }
    // injecting the treatment into the same holes (the drops appear at 6.75 s)
    if (t < 6.6) return { tool: "gel", at: mix(HOLES[2], HOLES[0], span(t, 6.48, 6.6)), on: 0 };
    if (t < 7.05) return { tool: "gel", at: along(HOLES, t, 6.62, 7.0), on: t > 6.68 && t < 7.0 ? 1 : 0 };
    return null;
  },
};

export const TERMITE_CREW: Member[] = [sprayTech, drillTech];

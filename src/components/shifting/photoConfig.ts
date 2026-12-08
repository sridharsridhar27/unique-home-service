import type { RefObject } from "react";
import type { Tag } from "./cargo";

/*
 * The real-photo version of the move: five photos, each shown as a "living 3D photo"
 * (its depth map makes near things move more than far things as the camera drifts).
 */

/** Playback position of the whole move, 0 → 1 (written by the autoplay clock, read every frame). */
export type Progress = RefObject<{ p: number }>;

/** total loop length (seconds) and length of one step */
export const DURATION = 12;
const STEPS = 5;
const SEG = DURATION / STEPS;
/** the last part of each step crossfades into the next photo */
export const FADE = 0.42 / SEG;

export const progressAt = (time: number) => Math.min(1, Math.max(0, time / DURATION));
export const momentAt = (p: number) => Math.min(STEPS - 1, Math.floor(p * STEPS));
/** progress 0 → 1 inside the current step */
export const localAt = (p: number) => p * STEPS - momentAt(p);
export const MOMENT_RANGE: [number, number][] = Array.from({ length: STEPS }, (_, i) => [i / STEPS, (i + 1) / STEPS]);
export const MOMENT_START = Array.from({ length: STEPS }, (_, i) => i * SEG);

type V2 = [number, number];

/** a label pinned to a spot in a photo (image coordinates 0–1, `d` = its depth 0 far … 1 near) */
export type Pin = {
  at: V2;
  d: number;
  kind: "tag" | "stamp" | "check";
  tag?: Tag;
  /** stamp text, e.g. "#01" */
  text?: string;
  /** when it appears / disappears within the step (0–1) */
  show: [number, number];
};

export type Slide = {
  name: "survey" | "pack" | "load" | "move" | "unpack";
  /** where the frame is centred (image 0–1), for wide (desktop) and tall (phone) frames */
  focus: { wide: V2; tall: V2 };
  /** zoom at the start → end of the step (1 = the photo just covers the frame) */
  zoom: V2;
  /** camera drift across the step: start → end parallax offset (image units) */
  drift: [V2, V2];
  /** depth that stays still while the camera moves (the "focus plane") */
  plane: number;
  pins: Pin[];
};

export const SLIDES: Slide[] = [
  {
    name: "survey",
    focus: { wide: [0.5, 0.56], tall: [0.56, 0.55] },
    zoom: [1.08, 1.16],
    drift: [
      [-0.018, 0.004],
      [0.016, -0.004],
    ],
    plane: 0.55,
    pins: [
      { at: [0.24, 0.56], d: 0.5, kind: "tag", tag: "dismantle", show: [0.3, 0.95] },
      { at: [0.645, 0.6], d: 0.47, kind: "tag", tag: "box", show: [0.42, 0.95] },
      { at: [0.24, 0.81], d: 0.95, kind: "tag", tag: "heavy", show: [0.54, 0.95] },
    ],
  },
  {
    name: "pack",
    focus: { wide: [0.48, 0.6], tall: [0.5, 0.6] },
    zoom: [1.1, 1.2],
    drift: [
      [0.016, -0.002],
      [-0.014, 0.004],
    ],
    plane: 0.5,
    pins: [
      { at: [0.54, 0.52], d: 0.6, kind: "tag", tag: "fragile", show: [0.18, 0.95] },
      { at: [0.13, 0.74], d: 0.96, kind: "stamp", text: "#01", show: [0.36, 0.95] },
      { at: [0.3, 0.84], d: 0.96, kind: "stamp", text: "#02", show: [0.48, 0.95] },
      { at: [0.535, 0.4], d: 0.3, kind: "stamp", text: "#03", show: [0.6, 0.95] },
    ],
  },
  {
    name: "load",
    focus: { wide: [0.52, 0.56], tall: [0.48, 0.56] },
    zoom: [1.08, 1.17],
    drift: [
      [-0.016, 0.003],
      [0.016, -0.003],
    ],
    plane: 0.5,
    pins: [
      { at: [0.43, 0.44], d: 0.6, kind: "tag", tag: "heavy", show: [0.2, 0.95] },
      { at: [0.66, 0.84], d: 0.96, kind: "stamp", text: "#04", show: [0.4, 0.95] },
      { at: [0.88, 0.75], d: 0.96, kind: "stamp", text: "#05", show: [0.52, 0.95] },
    ],
  },
  {
    name: "move",
    focus: { wide: [0.54, 0.52], tall: [0.54, 0.54] },
    zoom: [1.06, 1.3],
    drift: [
      [0.02, -0.006],
      [-0.012, 0.004],
    ],
    plane: 0.45,
    pins: [],
  },
  {
    name: "unpack",
    focus: { wide: [0.5, 0.58], tall: [0.46, 0.58] },
    zoom: [1.18, 1.08],
    drift: [
      [-0.014, 0.004],
      [0.016, -0.002],
    ],
    plane: 0.55,
    pins: [
      { at: [0.46, 0.55], d: 0.55, kind: "check", show: [0.3, 1] },
      { at: [0.645, 0.48], d: 0.5, kind: "check", show: [0.46, 1] },
      { at: [0.16, 0.76], d: 0.94, kind: "check", show: [0.62, 1] },
    ],
  },
];

export const photoUrl = (s: Slide) => `/shifting/shift-${s.name}.webp`;
export const depthUrl = (s: Slide) => `/shifting/shift-${s.name}-depth.webp`;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (x: number) => x * x * (3 - 2 * x);

/** camera state of a slide at local time t (0–1), plus pointer tilt */
export function cameraAt(s: Slide, t: number, tall: boolean, tilt: V2 = [0, 0]) {
  const k = ease(Math.min(1, Math.max(0, t)));
  const f = tall ? s.focus.tall : s.focus.wide;
  return {
    focus: f,
    zoom: lerp(s.zoom[0], s.zoom[1], k),
    off: [lerp(s.drift[0][0], s.drift[1][0], k) + tilt[0], lerp(s.drift[0][1], s.drift[1][1], k) + tilt[1]] as V2,
    plane: s.plane,
  };
}

/**
 * How much of the (square) photo the frame shows: a wide frame shows the full width and part of the height,
 * a tall frame the full height and part of the width.
 */
export const spanFor = (aspect: number): V2 => (aspect >= 1 ? [1, 1 / aspect] : [aspect, 1]);

/** where a pinned point of the photo lands on screen (0–1), matching the shader exactly */
export function project(pin: { at: V2; d: number }, cam: ReturnType<typeof cameraAt>, aspect: number): V2 {
  const span = spanFor(aspect);
  const bx = pin.at[0] - cam.off[0] * (pin.d - cam.plane);
  const by = pin.at[1] - cam.off[1] * (pin.d - cam.plane);
  return [0.5 + ((bx - cam.focus[0]) * cam.zoom) / span[0], 0.5 + ((by - cam.focus[1]) * cam.zoom) / span[1]];
}

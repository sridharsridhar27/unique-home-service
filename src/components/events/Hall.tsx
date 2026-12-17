"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { EventId } from "@/lib/site";
import { STARTS as S, backOut, clamp01, lerp, rng, span, type Clock, type V3 } from "./config";

/*
 * One function hall that the whole team turns into an event, step by step:
 *   1 Plan       the hall is empty and dim; the floor plan draws itself (stage · tables · buffet · entrance)
 *   2 Decorate   string lights come on, tables and chairs drop in, the backdrop unrolls, the balloon arch pops up
 *   3 Serve      the buffet is laid; lids open on veg and non-veg dishes and steam rises; plates go on the tables
 *   4 Capture    the camera rises into a drone shot, flashes fire and confetti falls
 * Everything is a pure function of the clock, so dragging the handle plays it forwards and backwards.
 */

const BACK = -3.2; // back wall
const SIDE = 4; // side walls at ±SIDE
const H = 3.2; // ceiling height
const STAGE = { z: -2.5, w: 3.6, d: 1.25, h: 0.25 };

export const TABLES: [number, number][] = [
  [-2.45, -0.7],
  [-0.6, -0.5],
  [1.25, -0.7],
  [-2.25, 1.3],
  [-0.4, 1.5],
  [1.45, 1.3],
];
const SEATS = 6;
const TABLE_R = 0.46;
const CHAIR_R = 0.74;
const BUFFET = { x: 3.35, w: 0.8, z0: -1.5, z1: 1.5 };
const TRAYS: { z: number; food: string; veg: boolean }[] = [
  { z: -1.16, food: "#f3eee2", veg: true }, // white rice
  { z: -0.58, food: "#e4b43a", veg: true }, // lemon rice
  { z: 0, food: "#6f8f3c", veg: true }, // veg kurma
  { z: 0.58, food: "#cf7a2e", veg: false }, // biryani
  { z: 1.16, food: "#93391c", veg: false }, // chicken curry
];

/** colours per occasion: [balloons / flowers …], plus the chair sashes */
const PALETTE: Record<EventId, string[]> = {
  birthday: ["#e7b84a", "#f5efe0", "#8dbf9f", "#ef9fb0", "#2f6b55"],
  wedding: ["#f28c28", "#f6c343", "#fff7e8", "#c2263b", "#2f6b55"],
  housewarming: ["#f28c28", "#f6c343", "#fff7e8", "#e7b84a", "#2f6b55"],
};
const SASH: Record<EventId, string> = { birthday: "#e7b84a", wedding: "#a3213a", housewarming: "#e7b84a" };
const MARIGOLD = ["#f28c28", "#f6c343", "#f28c28", "#fff7e8"]; // orange · yellow · orange · jasmine

/* ── where the camera goes and where the tags float ── */
type Shot = [V3, V3];
const WIDE: Shot[] = [
  [[0, 7.4, 6.4], [0, 0, -0.1]], // plan: looking down on the floor plan
  [[2.4, 3.0, 5.4], [-0.2, 1.05, -1.7]], // decorate: towards the stage
  [[1.75, 2.05, 2.95], [3.35, 0.85, -0.15]], // serve: the buffet
  [[-0.2, 5.4, 6.2], [0, 0.6, -0.7]], // capture: drone shot over the hall
];
const away = ([p, l]: Shot, k: number): Shot => [[l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k], l];
// phones: further back, and the plan view centred a little right so the buffet stays in frame
const TALL_PLAN: Shot = [[0.8, 9.6, 7.6], [0.8, 0, -0.1]];
export const SHOTS = { wide: WIDE, tall: WIDE.map((s, i) => (i === 0 ? TALL_PLAN : away(s, 1.4))) };

/** the plan labels (Stage · Seating · Buffet · Entrance), then the food labels (Veg · Non-veg) */
export const TAGS: { at: V3; from: number; to: number }[] = [
  { at: [0, 0.45, STAGE.z], from: 0.35, to: S[1] + 0.15 },
  { at: [-1.1, 0.45, 0.4], from: 0.55, to: S[1] + 0.15 },
  { at: [BUFFET.x - 0.3, 0.45, 0], from: 0.75, to: S[1] + 0.15 },
  { at: [0, 0.3, 2.85], from: 0.95, to: S[1] + 0.15 },
  { at: [BUFFET.x - 0.1, 1.3, -0.58], from: S[2] + 1.0, to: S[3] + 0.3 },
  { at: [BUFFET.x - 0.1, 1.3, 0.87], from: S[2] + 1.1, to: S[3] + 0.3 },
];

/* ── textures (drawn in code) ── */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
const floorTex = () =>
  canvasTex(
    256,
    256,
    (g) => {
      const r = rng(7);
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const v = 236 + Math.floor(r() * 10);
          g.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
          g.fillRect(i * 128, j * 128, 128, 128);
          // soft marble veins
          g.strokeStyle = "rgba(160,150,130,0.18)";
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(i * 128 + r() * 128, j * 128);
          g.bezierCurveTo(i * 128 + r() * 128, j * 128 + 40, i * 128 + r() * 128, j * 128 + 90, i * 128 + r() * 128, j * 128 + 128);
          g.stroke();
        }
      g.fillStyle = "#b9ae99";
      g.fillRect(0, 0, 256, 2);
      g.fillRect(0, 128, 256, 2);
      g.fillRect(0, 0, 2, 256);
      g.fillRect(128, 0, 2, 256);
    },
    [6, 5]
  );
const backdropTex = (occasion: EventId) =>
  canvasTex(1024, 672, (g) => {
    if (occasion === "wedding") return weddingBackdrop(g);
    if (occasion === "housewarming") return homeBackdrop(g);
    const grd = g.createRadialGradient(512, 300, 40, 512, 336, 620);
    grd.addColorStop(0, "#2f6b55");
    grd.addColorStop(1, "#123228");
    g.fillStyle = grd;
    g.fillRect(0, 0, 1024, 672);
    // little gold stars
    const r = rng(3);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(240,200,110,${0.25 + r() * 0.6})`;
      const x = r() * 1024;
      const y = r() * 672;
      const s = 2 + r() * 5;
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x + s * 0.3, y - s * 0.3);
      g.lineTo(x + s, y);
      g.lineTo(x + s * 0.3, y + s * 0.3);
      g.lineTo(x, y + s);
      g.lineTo(x - s * 0.3, y + s * 0.3);
      g.lineTo(x - s, y);
      g.lineTo(x - s * 0.3, y - s * 0.3);
      g.fill();
    }
    const gold = g.createLinearGradient(0, 200, 0, 480);
    gold.addColorStop(0, "#ffe7a3");
    gold.addColorStop(0.5, "#e7b84a");
    gold.addColorStop(1, "#b9862a");
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = gold;
    g.font = "italic 700 150px Georgia, 'Times New Roman', serif";
    g.fillText("Happy", 512, 250);
    g.font = "900 128px Arial, Helvetica, sans-serif";
    g.fillText("BIRTHDAY", 512, 420);
    g.strokeStyle = "rgba(231,184,74,0.8)";
    g.lineWidth = 6;
    g.strokeRect(24, 24, 976, 624);
  });
/** a gold mandala, used on the wedding backdrop and the kolam */
function mandala(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, ink: string, petals = 12) {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = Math.max(2, R / 40);
  for (let ring = 0; ring < 3; ring++) {
    const r = R * (1 - ring * 0.3);
    const n = petals + ring * 4;
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i / n) * Math.PI * 2 + ring * 0.2);
      g.beginPath();
      g.moveTo(0, r * 0.45);
      g.quadraticCurveTo(r * 0.16, r * 0.75, 0, r);
      g.quadraticCurveTo(-r * 0.16, r * 0.75, 0, r * 0.45);
      g.stroke();
      g.beginPath();
      g.arc(0, r * 1.06, R / 50, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    g.stroke();
  }
  g.beginPath();
  g.arc(0, 0, R * 0.08, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
function weddingBackdrop(g: CanvasRenderingContext2D) {
  const grd = g.createRadialGradient(512, 336, 40, 512, 336, 640);
  grd.addColorStop(0, "#9b1f35");
  grd.addColorStop(1, "#5a0f1f");
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 672);
  // a big gold mandala behind the couple, and small ones in the corners
  mandala(g, 512, 300, 250, "rgba(240,196,104,0.9)", 14);
  [
    [90, 90],
    [934, 90],
    [90, 582],
    [934, 582],
  ].forEach(([x, y]) => mandala(g, x, y, 60, "rgba(240,196,104,0.55)", 10));
  g.strokeStyle = "rgba(240,196,104,0.9)";
  g.lineWidth = 8;
  g.strokeRect(20, 20, 984, 632);
}
function homeBackdrop(g: CanvasRenderingContext2D) {
  const grd = g.createLinearGradient(0, 0, 0, 672);
  grd.addColorStop(0, "#fff6df");
  grd.addColorStop(1, "#f5e3b8");
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 672);
  // a little house outline above the words
  g.strokeStyle = "#b9862a";
  g.lineWidth = 10;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(432, 230);
  g.lineTo(512, 160);
  g.lineTo(592, 230);
  g.moveTo(450, 214);
  g.lineTo(450, 290);
  g.lineTo(574, 290);
  g.lineTo(574, 214);
  g.stroke();
  g.fillStyle = "#c62f2f";
  g.fillRect(498, 244, 28, 46);
  const gold = g.createLinearGradient(0, 330, 0, 480);
  gold.addColorStop(0, "#d9a43a");
  gold.addColorStop(1, "#9b6a1c");
  g.fillStyle = gold;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "italic 700 120px Georgia, 'Times New Roman', serif";
  g.fillText("Welcome Home", 512, 400);
  // a row of kolam dots along the bottom
  g.fillStyle = "#c62f2f";
  for (let x = 60; x < 1000; x += 36) {
    g.beginPath();
    g.arc(x, 560, 6, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "#2f6b55";
  g.lineWidth = 8;
  g.strokeRect(20, 20, 984, 632);
}
/** a white-and-colour kolam for the entrance floor */
const kolamTex = () =>
  canvasTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = "rgba(0,0,0,0)";
    const rings: [number, string][] = [
      [240, "#c62f2f"],
      [190, "#f6c343"],
      [140, "#2f8a5a"],
      [90, "#f28c28"],
    ];
    rings.forEach(([r, c]) => {
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = i % 2 ? r * 0.86 : r;
        g.lineTo(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr);
      }
      g.fill();
    });
    mandala(g, 256, 256, 200, "#ffffff", 12);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      g.beginPath();
      g.arc(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250, 5, 0, Math.PI * 2);
      g.fill();
    }
  });
const glowTex = () =>
  canvasTex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(255,255,255,0.45)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
/** the Indian veg / non-veg mark: a square with a dot (green) or a triangle (brown) */
const markTex = (veg: boolean) =>
  canvasTex(64, 64, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 64, 64);
    const c = veg ? "#1e8a3c" : "#8a3a1e";
    g.strokeStyle = c;
    g.lineWidth = 6;
    g.strokeRect(6, 6, 52, 52);
    g.fillStyle = c;
    g.beginPath();
    if (veg) g.arc(32, 32, 13, 0, Math.PI * 2);
    else {
      g.moveTo(32, 17);
      g.lineTo(47, 45);
      g.lineTo(17, 45);
    }
    g.fill();
  });

/** grainy food surface (rice grains, gravy) — tinted by each dish's colour */
const foodTex = () =>
  canvasTex(128, 128, (g) => {
    g.fillStyle = "#d9d9d9";
    g.fillRect(0, 0, 128, 128);
    const r = rng(5);
    for (let i = 0; i < 900; i++) {
      const v = 150 + Math.floor(r() * 105);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      g.ellipse(r() * 128, r() * 128, 1 + r() * 1.6, 0.6 + r() * 0.8, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });

/** the floor plan as line segments, in drawing order */
function planGeometry() {
  const p: number[] = [];
  const y = 0.018;
  const seg = (ax: number, az: number, bx: number, bz: number) => p.push(ax, y, az, bx, y, bz);
  const rect = (x0: number, z0: number, x1: number, z1: number) => {
    seg(x0, z0, x1, z0);
    seg(x1, z0, x1, z1);
    seg(x1, z1, x0, z1);
    seg(x0, z1, x0, z0);
  };
  const circle = (cx: number, cz: number, r: number, n = 28) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = ((i + 1) / n) * Math.PI * 2;
      seg(cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cz + Math.sin(b) * r);
    }
  };
  rect(-SIDE + 0.08, BACK + 0.08, SIDE - 0.08, 3.25);
  rect(-STAGE.w / 2, STAGE.z - STAGE.d / 2, STAGE.w / 2, STAGE.z + STAGE.d / 2);
  TABLES.forEach(([x, z]) => {
    circle(x, z, TABLE_R + 0.04);
    for (let j = 0; j < SEATS; j++) {
      const a = (j / SEATS) * Math.PI * 2 + 0.3;
      circle(x + Math.cos(a) * CHAIR_R, z + Math.sin(a) * CHAIR_R, 0.12, 8);
    }
  });
  rect(BUFFET.x - BUFFET.w / 2, BUFFET.z0, BUFFET.x + BUFFET.w / 2, BUFFET.z1);
  seg(0, 3.3, 0, 2.35);
  seg(-0.25, 2.62, 0, 2.35);
  seg(0.25, 2.62, 0, 2.35);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return g;
}

/** a hanging string of lights between two points, sagging in the middle */
function swag(a: V3, b: V3, sag: number, n: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u)];
  });
}

/* the beads of the decoration: balloons for a birthday, marigold and jasmine garlands otherwise.
   u (0 → 1) is the order they appear in. */
type Bead = { p: V3; c: string; s: number; sy: number; u: number };
const MANDAP = { x: 1.45, zf: STAGE.z + 0.48, zb: STAGE.z - 0.42, h: 2.15 };
function beadsFor(occasion: EventId, palette: string[]): Bead[] {
  const r = rng(11);
  const out: Bead[] = [];
  if (occasion === "birthday") {
    // a balloon arch around the backdrop (two staggered rows), popping up from both ends to the top
    const n = 30;
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < n; i++) {
        const a = ((i + row * 0.5) / (n - 1 + row * 0.5)) * Math.PI;
        const rx = 2.2 - row * 0.13;
        const ry = 2.42 - row * 0.13;
        out.push({
          p: [Math.cos(a) * rx + (r() - 0.5) * 0.06, STAGE.h + Math.sin(a) * ry + (r() - 0.5) * 0.06, BACK + 0.32 + row * 0.14 + (r() - 0.5) * 0.05],
          c: palette[(i + row * 2) % 5],
          s: 0.17 + r() * 0.05,
          sy: 1.12,
          u: 1 - Math.abs(Math.cos(a)),
        });
      }
    return out;
  }
  // garland strands: a curtain on each side of the backdrop, dropping from the top
  const strandX = [-2.35, -2.12, -1.89, -1.66, 1.66, 1.89, 2.12, 2.35];
  strandX.forEach((x, k) => {
    const top = STAGE.h + 2.3;
    const len = 1.5 + (k % 2) * 0.35;
    for (let i = 0; i < 26; i++) {
      const y = top - (i / 25) * len;
      out.push({ p: [x, y, BACK + 0.12], c: MARIGOLD[Math.floor(i / 3) % 4], s: 0.045, sy: 1, u: (i / 25) * 0.6 + (k % 4) * 0.08 });
    }
  });
  // a swag along the top of the backdrop
  for (let i = 0; i < 60; i++) {
    const u = i / 59;
    out.push({ p: [-1.7 + u * 3.4, STAGE.h + 2.28 - Math.sin(u * Math.PI) * 0.22, BACK + 0.16], c: MARIGOLD[Math.floor(i / 4) % 4], s: 0.045, sy: 1, u: 0.2 + Math.abs(u - 0.5) * 0.6 });
  }
  if (occasion === "wedding") {
    // swags between the mandap pillars (front and sides), and a garland down each front pillar
    const top = STAGE.h + MANDAP.h - 0.05;
    const swag = (a: V3, b: V3, n: number, sag: number, u0: number) => {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        out.push({
          p: [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)],
          c: MARIGOLD[Math.floor(i / 3) % 4],
          s: 0.04,
          sy: 1,
          u: u0 + t * 0.2,
        });
      }
    };
    swag([-MANDAP.x, top, MANDAP.zf], [MANDAP.x, top, MANDAP.zf], 56, 0.35, 0.5);
    swag([-MANDAP.x, top, MANDAP.zf], [-MANDAP.x, top, MANDAP.zb], 20, 0.18, 0.55);
    swag([MANDAP.x, top, MANDAP.zf], [MANDAP.x, top, MANDAP.zb], 20, 0.18, 0.55);
    [-1, 1].forEach((sx) => {
      for (let i = 0; i < 34; i++) {
        const y = top - (i / 33) * (MANDAP.h - 0.1);
        const a = i * 0.9;
        out.push({ p: [sx * MANDAP.x + Math.cos(a) * 0.075, y, MANDAP.zf + Math.sin(a) * 0.075], c: i % 6 < 3 ? "#c2263b" : "#fff7e8", s: 0.035, sy: 1, u: 0.6 + (i / 33) * 0.3 });
      }
    });
  }
  return out;
}

/* mango-leaf thoranam: leaves hanging from a cord above the backdrop (and the mandap front) */
type Leaf = { p: V3; tilt: number; u: number };
function leavesFor(occasion: EventId): Leaf[] {
  if (occasion === "birthday") return [];
  const out: Leaf[] = [];
  const cord = (x0: number, x1: number, y: number, z: number, n: number, u0: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      out.push({ p: [lerp(x0, x1, t), y - Math.sin(t * Math.PI) * 0.06, z], tilt: (i % 2 ? 1 : -1) * 0.12, u: u0 + Math.abs(t - 0.5) * 0.4 });
    }
  };
  cord(-1.65, 1.65, STAGE.h + 2.42, BACK + 0.2, 26, 0);
  if (occasion === "wedding") cord(-MANDAP.x + 0.1, MANDAP.x - 0.1, STAGE.h + MANDAP.h - 0.02, MANDAP.zf + 0.03, 22, 0.15);
  return out;
}

const tmpO = () => new THREE.Object3D();

export default function Hall({ clockRef, occasion }: { clockRef: Clock; occasion: EventId }) {
  const tex = useMemo(() => ({ floor: floorTex(), glow: glowTex(), veg: markTex(true), non: markTex(false), food: foodTex(), kolam: kolamTex() }), []);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  const backdropMap = useMemo(() => backdropTex(occasion), [occasion]);
  useEffect(() => () => backdropMap.dispose(), [backdropMap]);
  const plan = useMemo(() => planGeometry(), []);
  useEffect(() => () => plan.dispose(), [plan]);
  const palette = PALETTE[occasion];

  const arch = useMemo(() => beadsFor(occasion, palette), [occasion, palette]);
  const leaves = useMemo(() => leavesFor(occasion), [occasion]);
  const bulbs = useMemo(
    () => [
      ...swag([-SIDE + 0.05, H - 0.15, -2.6], [SIDE - 0.05, H - 0.15, -2.6], 0.5, 24),
      ...swag([-SIDE + 0.05, H - 0.15, -0.6], [SIDE - 0.05, H - 0.15, -0.6], 0.55, 24),
      ...swag([-SIDE + 0.05, H - 0.15, 1.4], [SIDE - 0.05, H - 0.15, 1.4], 0.55, 24),
    ],
    []
  );
  const wires = useMemo(() => {
    const p: number[] = [];
    for (let i = 0; i < bulbs.length - 1; i++) if ((i + 1) % 24 !== 0) p.push(...bulbs[i], ...bulbs[i + 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, [bulbs]);
  useEffect(() => () => wires.dispose(), [wires]);
  const confetti = useMemo(() => {
    const r = rng(23);
    return Array.from({ length: 170 }, () => ({
      x: (r() - 0.5) * 7.2,
      z: BACK + 0.4 + r() * 5.6,
      delay: r() * 0.9,
      speed: 1.1 + r() * 0.8,
      spin: (r() - 0.5) * 14,
      sway: r() * 6,
      c: Math.floor(r() * 5),
      tilt: r() * Math.PI,
    }));
  }, []);

  // refs
  const hemi = useRef<THREE.HemisphereLight>(null);
  const warm = useRef<(THREE.PointLight | null)[]>([]);
  const planLines = useRef<THREE.LineSegments>(null);
  const planMat = useRef<THREE.LineBasicMaterial>(null);
  const zones = useRef<THREE.Group>(null);
  const bulbMesh = useRef<THREE.InstancedMesh>(null);
  const bulbMat = useRef<THREE.MeshBasicMaterial>(null);
  const wireMat = useRef<THREE.LineBasicMaterial>(null);
  const tables = useRef<(THREE.Group | null)[]>([]);
  const chairSeat = useRef<THREE.InstancedMesh>(null);
  const chairBack = useRef<THREE.InstancedMesh>(null);
  const chairSash = useRef<THREE.InstancedMesh>(null);
  const centre = useRef<THREE.InstancedMesh>(null);
  const strings = useRef<THREE.InstancedMesh>(null);
  const backdrop = useRef<THREE.Group>(null);
  const archMesh = useRef<THREE.InstancedMesh>(null);
  const cake = useRef<THREE.Group>(null);
  const rise = useRef<THREE.Group>(null);
  const leafMesh = useRef<THREE.InstancedMesh>(null);
  const kolam = useRef<THREE.Mesh>(null);
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const uplights = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const buffet = useRef<THREE.Group>(null);
  const trays = useRef<(THREE.Group | null)[]>([]);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const steam = useRef<(THREE.Sprite | null)[]>([]);
  const plates = useRef<THREE.InstancedMesh>(null);
  const conf = useRef<THREE.InstancedMesh>(null);
  const o = useRef<THREE.Object3D | null>(null);

  // per-instance colours (balloons, sashes, confetti)
  useLayoutEffect(() => {
    const c = new THREE.Color();
    const a = archMesh.current;
    if (a) {
      arch.forEach((b, i) => a.setColorAt(i, c.set(b.c)));
      if (a.instanceColor) a.instanceColor.needsUpdate = true;
    }
    const m = centre.current;
    if (m) {
      for (let i = 0; i < TABLES.length * 3; i++) m.setColorAt(i, c.set(occasion === "birthday" ? palette[(i + Math.floor(i / 3)) % 4] : [palette[3], palette[0], palette[2]][i % 3]));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    const f = conf.current;
    if (f) {
      confetti.forEach((p, i) => f.setColorAt(i, c.set(palette[p.c])));
      if (f.instanceColor) f.instanceColor.needsUpdate = true;
    }
  }, [arch, confetti, palette, occasion]);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!o.current) o.current = tmpO();
    const d = o.current;

    /* lighting: a dim empty hall, then warm and festive once decorating starts */
    const lit = span(t, S[1] + 0.05, S[1] + 0.7);
    if (hemi.current) hemi.current.intensity = lerp(0.32, 1.05, lit);
    warm.current.forEach((l) => {
      if (l) l.intensity = lit * 7;
    });

    /* 1 · plan — the lines draw themselves, then fade as the real things arrive */
    const pl = planLines.current;
    if (pl) {
      const total = pl.geometry.getAttribute("position").count;
      const k = span(t, 0.15, S[1] - 0.2);
      pl.geometry.setDrawRange(0, Math.floor((total * k) / 2) * 2);
      pl.visible = t < S[1] + 1.2;
    }
    const zk = span(t, 0.5, S[1] - 0.3) * (1 - span(t, S[1] + 0.2, S[1] + 0.9));
    if (zones.current) {
      zones.current.visible = zk > 0.01;
      zones.current.children.forEach((m, i) => {
        ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = zk * (i < 2 ? 0.22 : 0.16);
      });
    }
    if (planMat.current) planMat.current.opacity = 0.95 * (1 - span(t, S[1] + 0.3, S[1] + 1.1)) * (0.85 + 0.15 * Math.sin(e * 4));

    /* 2 · decorate */
    // string lights switch on from left to right
    const bm = bulbMesh.current;
    if (bm) {
      bulbs.forEach((p, i) => {
        const u = (i % 24) / 23;
        const on = span(t, S[1] + 0.05 + u * 0.45, S[1] + 0.2 + u * 0.45);
        d.position.set(...p);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar(0.6 + on * 0.4);
        d.updateMatrix();
        bm.setMatrixAt(i, d.matrix);
      });
      bm.instanceMatrix.needsUpdate = true;
    }
    if (bulbMat.current) bulbMat.current.color.setRGB(lerp(0.25, 1.6, lit), lerp(0.22, 1.25, lit), lerp(0.2, 0.7, lit));
    if (wireMat.current) wireMat.current.opacity = 0.25 + lit * 0.45;

    // tables and chairs drop into place, one table after another
    const drop = (i: number) => clamp01((t - (S[1] + 0.25 + i * 0.12)) / 0.42);
    TABLES.forEach(([x, z], i) => {
      const g = tables.current[i];
      if (!g) return;
      const k = drop(i);
      g.visible = k > 0;
      g.position.set(x, (1 - backOut(k)) * 1.1, z);
    });
    const seats = [chairSeat.current, chairBack.current, chairSash.current];
    seats.forEach((m, part) => {
      if (!m) return;
      TABLES.forEach(([x, z], i) => {
        const k = drop(i);
        const y = (1 - backOut(k)) * 1.1;
        for (let j = 0; j < SEATS; j++) {
          const a = (j / SEATS) * Math.PI * 2 + 0.3;
          d.position.set(x + Math.cos(a) * CHAIR_R, y + (part === 0 ? 0.23 : part === 1 ? 0.72 : 0.64), z + Math.sin(a) * CHAIR_R);
          d.rotation.set(0, Math.PI / 2 - a, 0);
          if (part > 0) d.translateZ(0.17);
          d.scale.setScalar(k > 0 ? 1 : 0);
          d.updateMatrix();
          m.setMatrixAt(i * SEATS + j, d.matrix);
        }
      });
      m.instanceMatrix.needsUpdate = true;
    });

    // a little bunch of balloons on each table
    const cm = centre.current;
    const sm = strings.current;
    if (cm && sm) {
      TABLES.forEach(([x, z], i) => {
        for (let j = 0; j < 3; j++) {
          const n = i * 3 + j;
          const k = backOut(clamp01((t - (S[1] + 1.25 + i * 0.07 + j * 0.05)) / 0.35));
          const a = (j / 3) * Math.PI * 2 + i;
          const bx = x + Math.cos(a) * 0.12;
          const bz = z + Math.sin(a) * 0.12;
          const balloon = occasion === "birthday";
          const by = balloon ? 1.62 + j * 0.08 + Math.sin(e * 1.4 + n) * 0.02 : 0.86 + (j === 0 ? 0.05 : 0);
          d.position.set(balloon ? bx : lerp(x, bx, 0.45), by, balloon ? bz : lerp(z, bz, 0.45));
          d.rotation.set(0, 0, 0);
          if (balloon) d.scale.set(0.13 * k, 0.15 * k, 0.13 * k);
          else d.scale.set(0.075 * k, 0.065 * k, 0.075 * k);
          d.updateMatrix();
          cm.setMatrixAt(n, d.matrix);
          d.position.set(lerp(x, bx, 0.5), (0.78 + by - 0.14) / 2, lerp(z, bz, 0.5));
          d.scale.set(k > 0.01 && balloon ? 1 : 0, Math.max(0.001, by - 0.14 - 0.78), k > 0.01 && balloon ? 1 : 0);
          d.updateMatrix();
          sm.setMatrixAt(n, d.matrix);
        }
      });
      cm.instanceMatrix.needsUpdate = true;
      sm.instanceMatrix.needsUpdate = true;
    }

    // the backdrop unrolls from the top
    if (backdrop.current) {
      const k = span(t, S[1] + 0.35, S[1] + 0.95);
      backdrop.current.scale.set(1, Math.max(0.001, k), 1);
      backdrop.current.visible = k > 0;
    }
    // the balloon arch pops up from both ends to the top
    const am = archMesh.current;
    if (am) {
      arch.forEach((b, i) => {
        const k = backOut(clamp01((t - (S[1] + 0.75 + b.u * 0.9)) / 0.3));
        d.position.set(b.p[0], b.p[1] + Math.sin(e * 1.2 + i) * (b.sy > 1 ? 0.008 : 0), b.p[2]);
        d.rotation.set(0, 0, 0);
        d.scale.set(b.s * k, b.s * b.sy * k, b.s * k);
        d.updateMatrix();
        am.setMatrixAt(i, d.matrix);
      });
      am.instanceMatrix.needsUpdate = true;
    }
    // the cake
    if (cake.current) {
      const k = backOut(clamp01((t - (S[1] + 1.55)) / 0.4));
      cake.current.scale.setScalar(Math.max(0.001, k));
      cake.current.visible = k > 0.001;
    }
    if (rise.current) {
      const k = span(t, S[1] + 0.3, S[1] + 0.95);
      rise.current.scale.set(1, Math.max(0.001, k), 1);
      rise.current.visible = k > 0;
    }
    const lm = leafMesh.current;
    if (lm) {
      leaves.forEach((l, i) => {
        const k = backOut(clamp01((t - (S[1] + 0.55 + l.u * 0.7)) / 0.3));
        d.position.set(l.p[0], l.p[1], l.p[2]);
        d.rotation.set(0, 0, Math.PI + l.tilt + Math.sin(e * 1.5 + i) * 0.04);
        d.scale.set(k, k, k);
        d.updateMatrix();
        lm.setMatrixAt(i, d.matrix);
      });
      lm.instanceMatrix.needsUpdate = true;
    }
    if (kolam.current) {
      const k = span(t, S[1] + 0.6, S[1] + 1.5);
      kolam.current.scale.setScalar(Math.max(0.001, k));
      kolam.current.rotation.z = (1 - k) * 1.2;
      kolam.current.visible = k > 0;
    }
    flames.current.forEach((f, i) => {
      if (f) f.scale.set(1, 0.85 + 0.25 * Math.sin(e * 13 + i * 2.1) + 0.1 * Math.sin(e * 29 + i), 1);
    });
    uplights.current.forEach((m, i) => {
      if (m) m.opacity = span(t, S[1] + 0.4 + i * 0.1, S[1] + 0.9 + i * 0.1) * 0.55;
    });

    /* 3 · serve — buffet table, trays, lids, steam, plates */
    if (buffet.current) {
      const k = span(t, S[2], S[2] + 0.35);
      buffet.current.scale.set(1, Math.max(0.001, k), 1);
      buffet.current.visible = k > 0;
    }
    TRAYS.forEach((_, i) => {
      const g = trays.current[i];
      if (g) {
        const k = backOut(clamp01((t - (S[2] + 0.3 + i * 0.1)) / 0.3));
        g.scale.setScalar(Math.max(0.001, k));
        g.visible = k > 0.001;
      }
      const lid = lids.current[i];
      const open = span(t, S[2] + 0.85 + i * 0.1, S[2] + 1.25 + i * 0.1);
      if (lid) lid.rotation.z = -1.75 * open;
      for (let j = 0; j < 3; j++) {
        const s = steam.current[i * 3 + j];
        if (!s) continue;
        const ph = (e * 0.55 + j / 3 + i * 0.17) % 1;
        s.position.set(0, 0.14 + ph * 0.55, (j - 1) * 0.08);
        s.scale.setScalar(0.12 + ph * 0.22);
        (s.material as THREE.SpriteMaterial).opacity = open * (1 - ph) * 0.42;
      }
    });
    const pm = plates.current;
    if (pm) {
      TABLES.forEach(([x, z], i) => {
        const k = backOut(clamp01((t - (S[2] + 1.2 + i * 0.07)) / 0.3));
        for (let j = 0; j < SEATS; j++) {
          const a = (j / SEATS) * Math.PI * 2 + 0.3;
          d.position.set(x + Math.cos(a) * 0.31, 0.785, z + Math.sin(a) * 0.31);
          d.rotation.set(0, 0, 0);
          d.scale.setScalar(Math.max(0.0001, k));
          d.updateMatrix();
          pm.setMatrixAt(i * SEATS + j, d.matrix);
        }
      });
      pm.instanceMatrix.needsUpdate = true;
    }

    /* 4 · capture — confetti */
    const fm = conf.current;
    if (fm) {
      const t0 = S[3] + 0.15;
      confetti.forEach((p, i) => {
        const dt = t - t0 - p.delay;
        if (dt <= 0) {
          d.scale.setScalar(0);
        } else {
          const y = Math.max(0.02, H - 0.2 - dt * p.speed);
          const landed = y <= 0.02;
          d.position.set(p.x + Math.sin(dt * 2 + p.sway) * 0.12, y, p.z + Math.cos(dt * 1.7 + p.sway) * 0.08);
          if (landed) d.rotation.set(-Math.PI / 2, 0, p.tilt);
          else d.rotation.set(dt * p.spin, p.tilt, dt * p.spin * 0.7);
          d.scale.setScalar(1);
        }
        d.updateMatrix();
        fm.setMatrixAt(i, d.matrix);
      });
      fm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <hemisphereLight ref={hemi} args={["#fff3dc", "#3b4a40", 0.55]} />
      {(
        [
          [0, 2.4, -1.6],
          [-2, 2.5, 0.8],
          [2, 2.5, 0.8],
        ] as V3[]
      ).map((p, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            warm.current[i] = l;
          }}
          position={p}
          intensity={0}
          color="#ffc978"
          distance={7}
          decay={1.6}
        />
      ))}

      {/* ── the hall ── */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0.05]} receiveShadow>
        <planeGeometry args={[SIDE * 2, 6.5]} />
        <meshStandardMaterial map={tex.floor} roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh position={[0, H / 2, BACK - 0.05]} receiveShadow>
        <boxGeometry args={[SIDE * 2 + 0.2, H, 0.1]} />
        <meshStandardMaterial color="#e9e1cf" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (SIDE + 0.05), H / 2, 0.05]} receiveShadow>
            <boxGeometry args={[0.1, H, 6.5]} />
            <meshStandardMaterial color="#e3dac6" roughness={0.9} />
          </mesh>
          {/* tall windows with curtains */}
          {[-1.6, 0.6, 2.4].map((z) => (
            <group key={z} position={[s * (SIDE - 0.01), 1.45, z]} rotation-y={-s * (Math.PI / 2)}>
              <mesh>
                <planeGeometry args={[0.8, 1.9]} />
                <meshStandardMaterial color="#1f4639" roughness={0.3} metalness={0.2} />
              </mesh>
              {[-0.46, 0.46].map((cx) => (
                <mesh key={cx} position={[cx, 0.02, 0.03]}>
                  <boxGeometry args={[0.2, 2.1, 0.04]} />
                  <meshStandardMaterial color="#b7894d" roughness={0.85} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      {/* skirting */}
      <mesh position={[0, 0.05, BACK + 0.01]}>
        <boxGeometry args={[SIDE * 2, 0.1, 0.03]} />
        <meshStandardMaterial color="#b9ad95" />
      </mesh>

      {/* stage */}
      <group position={[0, 0, STAGE.z]}>
        <mesh position={[0, STAGE.h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[STAGE.w, STAGE.h, STAGE.d]} />
          <meshStandardMaterial color="#1f4f40" roughness={0.85} />
        </mesh>
        <mesh position={[0, STAGE.h - 0.02, STAGE.d / 2 + 0.002]}>
          <boxGeometry args={[STAGE.w, 0.04, 0.01]} />
          <meshStandardMaterial color="#e7b84a" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.06, STAGE.d / 2 + 0.17]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.12, 0.34]} />
          <meshStandardMaterial color="#1f4f40" roughness={0.85} />
        </mesh>
      </group>

      {/* floor plan */}
      <lineSegments ref={planLines} geometry={plan}>
        <lineBasicMaterial ref={planMat} color="#0f86ad" transparent opacity={0.95} depthWrite={false} />
      </lineSegments>

      {/* soft fills under the planned zones */}
      <group ref={zones}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, STAGE.z]}>
          <planeGeometry args={[STAGE.w, STAGE.d]} />
          <meshBasicMaterial color="#5ec8e8" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[BUFFET.x, 0.012, (BUFFET.z0 + BUFFET.z1) / 2]}>
          <planeGeometry args={[BUFFET.w, BUFFET.z1 - BUFFET.z0]} />
          <meshBasicMaterial color="#5ec8e8" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        {TABLES.map(([x, z]) => (
          <mesh key={`${x}${z}`} rotation-x={-Math.PI / 2} position={[x, 0.012, z]}>
            <circleGeometry args={[CHAIR_R + 0.14, 32]} />
            <meshBasicMaterial color="#5ec8e8" transparent opacity={0.16} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* string lights */}
      <lineSegments geometry={wires}>
        <lineBasicMaterial ref={wireMat} color="#3b3222" transparent opacity={0.3} />
      </lineSegments>
      <instancedMesh ref={bulbMesh} args={[undefined, undefined, bulbs.length]} frustumCulled={false}>
        <sphereGeometry args={[0.035, 8, 6]} />
        <meshBasicMaterial ref={bulbMat} color="#3a3530" toneMapped={false} />
      </instancedMesh>

      {/* backdrop with a gold frame (unrolls from the top) */}
      <group ref={backdrop} position={[0, STAGE.h + 2.3, BACK + 0.02]} visible={false}>
        <mesh position={[0, -1.03, 0]}>
          <planeGeometry args={[3.1, 2.03]} />
          <meshStandardMaterial map={backdropMap} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[3.2, 0.06, 0.04]} />
          <meshStandardMaterial color="#e7b84a" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>
      {/* uplights washing the back wall */}
      {[-3.2, -1.9, 1.9, 3.2].map((x, i) => (
        <sprite key={x} position={[x, 0.9, BACK + 0.05]} scale={[1.4, 2.2, 1]}>
          <spriteMaterial
            ref={(m) => {
              uplights.current[i] = m;
            }}
            map={tex.glow}
            color={i % 2 ? (occasion === "birthday" ? "#ef9fb0" : "#ff9a5a") : "#ffbe6b"}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}

      {/* balloon arch */}
      <instancedMesh ref={archMesh} args={[undefined, undefined, arch.length]} frustumCulled={false} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
        <meshStandardMaterial roughness={0.22} metalness={0.15} envMapIntensity={1.4} />
      </instancedMesh>

      {/* mango-leaf thoranam */}
      {leaves.length > 0 && (
        <instancedMesh key={occasion} ref={leafMesh} args={[undefined, undefined, leaves.length]} frustumCulled={false}>
          <coneGeometry args={[0.045, 0.24, 4, 1]} />
          <meshStandardMaterial color="#3f7d2e" roughness={0.6} flatShading />
        </instancedMesh>
      )}

      {/* rises with the décor: the wedding mandap, banana trees */}
      <group ref={rise} visible={false}>
        {occasion !== "birthday" && <BananaTrees />}
        {occasion === "wedding" && <Mandap />}
      </group>

      {/* the centre of the stage: the cake, the couple's seats or the kalasam with lamps */}
      <group ref={cake} position={[0, STAGE.h, STAGE.z + 0.15]} visible={false}>
        {occasion === "birthday" && (
          <Cake
            flameRef={(i, m) => {
              flames.current[i] = m;
            }}
          />
        )}
        {occasion === "wedding" && <CoupleSeats />}
        {occasion === "housewarming" && (
          <Kalasam
            flameRef={(i, m) => {
              flames.current[i] = m;
            }}
          />
        )}
      </group>

      {/* kolam at the entrance (housewarming) */}
      {occasion === "housewarming" && (
        <mesh ref={kolam} rotation-x={-Math.PI / 2} position={[0, 0.014, 2.72]} visible={false}>
          <circleGeometry args={[0.55, 48]} />
          <meshBasicMaterial map={tex.kolam} transparent depthWrite={false} />
        </mesh>
      )}

      {/* round tables */}
      {TABLES.map((_, i) => (
        <group
          key={i}
          ref={(g) => {
            tables.current[i] = g;
          }}
          visible={false}
        >
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[TABLE_R, TABLE_R + 0.06, 0.76, 28, 1, true]} />
            <meshStandardMaterial color="#fbf8f1" roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.765, 0]} receiveShadow>
            <cylinderGeometry args={[TABLE_R, TABLE_R, 0.02, 28]} />
            <meshStandardMaterial color="#fbf8f1" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.79, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 0.06, 12]} />
            <meshStandardMaterial color="#e7b84a" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* chairs with covers and a sash */}
      <instancedMesh ref={chairSeat} args={[undefined, undefined, TABLES.length * SEATS]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.36, 0.46, 0.36]} />
        <meshStandardMaterial color="#fbf8f1" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={chairBack} args={[undefined, undefined, TABLES.length * SEATS]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.36, 0.52, 0.06]} />
        <meshStandardMaterial color="#fbf8f1" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={chairSash} args={[undefined, undefined, TABLES.length * SEATS]} frustumCulled={false}>
        <boxGeometry args={[0.37, 0.09, 0.075]} />
        <meshStandardMaterial color={SASH[occasion]} metalness={0.45} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={centre} args={[undefined, undefined, TABLES.length * 3]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial roughness={0.22} metalness={0.15} />
      </instancedMesh>
      <instancedMesh ref={strings} args={[undefined, undefined, TABLES.length * 3]} frustumCulled={false}>
        <cylinderGeometry args={[0.003, 0.003, 1, 4]} />
        <meshBasicMaterial color="#d8cfbd" />
      </instancedMesh>
      <instancedMesh ref={plates} args={[undefined, undefined, TABLES.length * SEATS]} frustumCulled={false}>
        <cylinderGeometry args={[0.075, 0.06, 0.015, 18]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </instancedMesh>

      {/* buffet along the right wall */}
      <group ref={buffet} position={[BUFFET.x, 0, (BUFFET.z0 + BUFFET.z1) / 2]} visible={false}>
        <mesh position={[0, 0.37, 0]} castShadow receiveShadow>
          <boxGeometry args={[BUFFET.w, 0.74, BUFFET.z1 - BUFFET.z0]} />
          <meshStandardMaterial color="#fbf8f1" roughness={0.85} />
        </mesh>
        <mesh position={[-BUFFET.w / 2 - 0.006, 0.6, 0]}>
          <boxGeometry args={[0.01, 0.1, BUFFET.z1 - BUFFET.z0]} />
          <meshStandardMaterial color="#2f6b55" roughness={0.6} />
        </mesh>
      </group>
      {TRAYS.map((tr, i) => (
        <group
          key={tr.z}
          ref={(g) => {
            trays.current[i] = g;
          }}
          position={[BUFFET.x, 0.75, tr.z]}
          visible={false}
        >
          {/* stand + pan + food */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.38, 0.08, 0.44]} />
            <meshStandardMaterial color="#c9ccce" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.085, 0]}>
            <boxGeometry args={[0.34, 0.02, 0.4]} />
            <meshStandardMaterial color={tr.food} map={tex.food} roughness={0.8} />
          </mesh>
          {/* the dish, heaped up in the pan */}
          <mesh position={[0, 0.09, 0]} scale={[0.15, 0.045, 0.18]}>
            <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={tr.food} map={tex.food} roughness={0.75} />
          </mesh>
          {/* serving spoon */}
          <mesh position={[-0.12, 0.14, 0.12]} rotation={[0.3, 0, 0.9]}>
            <cylinderGeometry args={[0.008, 0.008, 0.2, 6]} />
            <meshStandardMaterial color="#d6d9db" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* lid, hinged at the back */}
          <group
            ref={(g) => {
              lids.current[i] = g;
            }}
            position={[0.19, 0.09, 0]}
          >
            <mesh position={[-0.19, 0, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.44, 18, 1, false, Math.PI / 2, Math.PI]} />
              <meshStandardMaterial color="#d6d9db" metalness={0.9} roughness={0.2} side={THREE.DoubleSide} />
            </mesh>
          </group>
          {/* veg / non-veg mark on the front edge */}
          <mesh position={[-BUFFET.w / 2 + 0.005, -0.1, 0]} rotation-y={-Math.PI / 2}>
            <planeGeometry args={[0.09, 0.09]} />
            <meshBasicMaterial map={tr.veg ? tex.veg : tex.non} />
          </mesh>
          {[0, 1, 2].map((j) => (
            <sprite
              key={j}
              ref={(s) => {
                steam.current[i * 3 + j] = s;
              }}
            >
              <spriteMaterial map={tex.glow} color="#ffffff" transparent opacity={0} depthWrite={false} />
            </sprite>
          ))}
        </group>
      ))}

      {/* confetti */}
      <instancedMesh ref={conf} args={[undefined, undefined, confetti.length]} frustumCulled={false}>
        <planeGeometry args={[0.05, 0.03]} />
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.5} metalness={0.3} />
      </instancedMesh>
    </group>
  );
}

/* ───────────── occasion pieces ───────────── */

type FlameRef = (i: number, m: THREE.Mesh | null) => void;
const GOLD = { color: "#e7b84a", metalness: 0.7, roughness: 0.3 } as const;
const BRASS = { color: "#c9952e", metalness: 0.85, roughness: 0.28 } as const;

function Flame({ i, flameRef, at }: { i: number; flameRef: FlameRef; at: V3 }) {
  return (
    <mesh ref={(m) => flameRef(i, m)} position={at}>
      <coneGeometry args={[0.013, 0.045, 8]} />
      <meshBasicMaterial color="#ffcf5a" toneMapped={false} />
    </mesh>
  );
}

/** Birthday: a two-tier cake with three candles on a round table */
function Cake({ flameRef }: { flameRef: FlameRef }) {
  return (
    <group>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.38, 0.72, 28]} />
        <meshStandardMaterial color="#f5efe0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.345, 0.345, 0.08, 28]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, 0.81, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.17, 28]} />
        <meshStandardMaterial color="#fbf6ec" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.97, 0]} castShadow>
        <cylinderGeometry args={[0.135, 0.135, 0.15, 28]} />
        <meshStandardMaterial color="#ef9fb0" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.81, 0]}>
        <torusGeometry args={[0.2, 0.015, 6, 28]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {[-0.06, 0, 0.06].map((x, i) => (
        <group key={x} position={[x, 1.05, i === 1 ? 0.02 : -0.02]}>
          <mesh>
            <cylinderGeometry args={[0.008, 0.008, 0.08, 6]} />
            <meshStandardMaterial color={i === 1 ? "#8dbf9f" : "#f5efe0"} />
          </mesh>
          <Flame i={i} flameRef={flameRef} at={[0, 0.06, 0]} />
        </group>
      ))}
    </group>
  );
}

/** Wedding: two carved seats for the couple, side by side */
function CoupleSeats() {
  return (
    <group position={[0, 0, -0.15]}>
      {[-0.36, 0.36].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.56, 0.48, 0.5]} />
            <meshStandardMaterial color="#a3213a" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.5, 0.02]}>
            <boxGeometry args={[0.5, 0.05, 0.44]} />
            <meshStandardMaterial color="#c2263b" roughness={0.5} />
          </mesh>
          {/* tall carved back */}
          <mesh position={[0, 0.95, -0.22]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.06, 24, 1, false, -Math.PI / 2, Math.PI]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <mesh position={[0, 0.82, -0.22]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.27, 0.27, 0.05, 24]} />
            <meshStandardMaterial color="#a3213a" roughness={0.6} />
          </mesh>
          {[-0.28, 0.28].map((ax) => (
            <mesh key={ax} position={[ax, 0.62, 0]} castShadow>
              <boxGeometry args={[0.06, 0.2, 0.46]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Housewarming: the kalasam (pot, mango leaves, coconut) with a brass lamp on each side */
function Kalasam({ flameRef }: { flameRef: FlameRef }) {
  const leaves = Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2);
  return (
    <group>
      {/* low table with a banana leaf */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <boxGeometry args={[0.7, 0.32, 0.5]} />
        <meshStandardMaterial color="#7a4e33" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.325, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.62, 0.36]} />
        <meshStandardMaterial color="#4f9a3a" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* pot */}
      <mesh position={[0, 0.47, 0]} scale={[1, 0.9, 1]} castShadow>
        <sphereGeometry args={[0.15, 24, 16]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      <mesh position={[0, 0.61, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 0.06, 20]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      {/* mango leaves fanning out, coconut on top */}
      {leaves.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.08, 0.68, Math.sin(a) * 0.08]} rotation={[Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0]}>
          <coneGeometry args={[0.035, 0.2, 4]} />
          <meshStandardMaterial color="#3f7d2e" roughness={0.6} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.74, 0]} scale={[1, 1.15, 1]} castShadow>
        <sphereGeometry args={[0.08, 18, 12]} />
        <meshStandardMaterial color="#7b5230" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.83, 0]}>
        <coneGeometry args={[0.025, 0.06, 6]} />
        <meshStandardMaterial color="#9a7448" roughness={0.9} />
      </mesh>
      {/* kuthuvilakku: tall brass lamps */}
      {[-0.85, 0.85].map((x, li) => (
        <group key={x} position={[x, 0, 0.05]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.13, 0.15, 0.04, 24]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.028, 0.8, 12]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <cylinderGeometry args={[0.12, 0.05, 0.05, 20]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <coneGeometry args={[0.035, 0.16, 12]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => {
            const a = (k / 5) * Math.PI * 2;
            return <Flame key={k} i={li * 5 + k} flameRef={flameRef} at={[Math.cos(a) * 0.1, 0.89, Math.sin(a) * 0.1]} />;
          })}
        </group>
      ))}
    </group>
  );
}

/** Wedding: four pillars and a draped canopy over the couple's seats */
function Mandap() {
  const top = STAGE.h + MANDAP.h;
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [MANDAP.zf, MANDAP.zb].map((z) => (
          <group key={`${sx}${z}`} position={[sx * MANDAP.x, STAGE.h, z]}>
            <mesh position={[0, MANDAP.h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.07, MANDAP.h, 16]} />
              <meshStandardMaterial color="#f7efdc" roughness={0.5} />
            </mesh>
            {[0.06, MANDAP.h * 0.5, MANDAP.h - 0.08].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <cylinderGeometry args={[0.085, 0.085, 0.06, 16]} />
                <meshStandardMaterial {...GOLD} />
              </mesh>
            ))}
          </group>
        ))
      )}
      {/* canopy: gold frame + red cloth gently dipping */}
      <mesh position={[0, top + 0.03, (MANDAP.zf + MANDAP.zb) / 2]} castShadow>
        <boxGeometry args={[MANDAP.x * 2 + 0.2, 0.07, MANDAP.zf - MANDAP.zb + 0.2]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, top + 0.07, (MANDAP.zf + MANDAP.zb) / 2]} scale={[1, 0.12, 0.42]}>
        <sphereGeometry args={[MANDAP.x + 0.08, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a3213a" roughness={0.7} />
      </mesh>
      <mesh position={[0, top + 0.27, (MANDAP.zf + MANDAP.zb) / 2]}>
        <sphereGeometry args={[0.07, 14, 10]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    </group>
  );
}

/** Banana trees tied at both sides of the stage — a sign of a happy occasion */
function BananaTrees() {
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 2.15, 0, STAGE.z - 0.35]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 1.7, 12]} />
            <meshStandardMaterial color="#7e9b4a" roughness={0.8} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k / 6) * Math.PI * 2 + sx;
            return (
              <group key={k} position={[0, 1.6 + (k % 2) * 0.12, 0]} rotation={[0, a, 0]}>
                <mesh position={[0.4, 0.05, 0]} rotation={[0.25, 0, 0.3 - (k % 3) * 0.22]} castShadow>
                  <boxGeometry args={[0.85, 0.012, 0.3]} />
                  <meshStandardMaterial color={k % 2 ? "#4f9a3a" : "#5fae45"} roughness={0.55} side={THREE.DoubleSide} />
                </mesh>
              </group>
            );
          })}
          {/* a bunch of bananas */}
          <mesh position={[sx * -0.09, 1.2, 0.05]} scale={[1, 1.5, 1]}>
            <sphereGeometry args={[0.08, 12, 10]} />
            <meshStandardMaterial color="#c9b23a" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

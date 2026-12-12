"use client";

import { forwardRef } from "react";
import * as THREE from "three";

/* Small tools and textures shared by the Tiles and Painting scenes. */

/** a yellow aluminium spirit level, lying along x; its bubble is the forwarded ref */
export const SpiritLevel = forwardRef<THREE.Mesh, { length?: number }>(function SpiritLevel({ length = 0.6 }, bubble) {
  return (
    <group>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[length, 0.04, 0.03]} />
        <meshStandardMaterial color="#f2c14e" metalness={0.3} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.042, 0]}>
        <boxGeometry args={[0.09, 0.012, 0.018]} />
        <meshStandardMaterial color="#b9f5c6" transparent opacity={0.75} roughness={0.1} />
      </mesh>
      <mesh ref={bubble} position={[0, 0.046, 0]}>
        <sphereGeometry args={[0.006, 10, 8]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
      </mesh>
      {[-0.02, 0.02].map((x) => (
        <mesh key={x} position={[x, 0.043, 0]}>
          <boxGeometry args={[0.002, 0.014, 0.02]} />
          <meshBasicMaterial color="#173d32" />
        </mesh>
      ))}
    </group>
  );
});

function seeded(n: number) {
  let s = n * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** a polished marble-look vitrified tile: warm white with soft grey veins */
export function marbleTexture(seed: number) {
  return canvasTex(256, 256, (g) => {
    const rnd = seeded(seed);
    g.fillStyle = "#e6dccb";
    g.fillRect(0, 0, 256, 256);
    const cloud = g.createRadialGradient(80 + rnd() * 100, 80 + rnd() * 100, 10, 128, 128, 220);
    cloud.addColorStop(0, "rgba(255,255,255,0.5)");
    cloud.addColorStop(1, "rgba(210,200,185,0.35)");
    g.fillStyle = cloud;
    g.fillRect(0, 0, 256, 256);
    for (let v = 0; v < 5; v++) {
      g.strokeStyle = `rgba(105,96,86,${0.22 + rnd() * 0.25})`;
      g.lineWidth = 0.6 + rnd() * 1.6;
      g.beginPath();
      let x = rnd() * 256;
      let y = 0;
      g.moveTo(x, y);
      while (y < 256) {
        x += (rnd() - 0.5) * 40;
        y += 12 + rnd() * 26;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

/** notched-trowel adhesive: grey with parallel ridges */
export function adhesiveTexture() {
  const tex = canvasTex(128, 128, (g) => {
    g.fillStyle = "#9c9a92";
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      const grd = g.createLinearGradient(0, y, 0, y + 8);
      grd.addColorStop(0, "rgba(70,68,62,0.55)");
      grd.addColorStop(0.5, "rgba(210,208,200,0.55)");
      grd.addColorStop(1, "rgba(70,68,62,0.55)");
      g.fillStyle = grd;
      g.fillRect(0, y, 128, 8);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** an old plastered wall: faded, stained, with cracks and dents (what we start the painting job with) */
export function oldWallTexture() {
  return canvasTex(512, 340, (g) => {
    const rnd = seeded(29);
    g.fillStyle = "#d9cfbb";
    g.fillRect(0, 0, 512, 340);
    for (let i = 0; i < 18; i++) {
      const r = 30 + rnd() * 90;
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grd.addColorStop(0, `rgba(150,130,100,${0.08 + rnd() * 0.1})`);
      grd.addColorStop(1, "rgba(150,130,100,0)");
      g.save();
      g.translate(rnd() * 512, rnd() * 340);
      g.fillStyle = grd;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
    // damp patch along the bottom
    const damp = g.createLinearGradient(0, 340, 0, 250);
    damp.addColorStop(0, "rgba(120,105,80,0.35)");
    damp.addColorStop(1, "rgba(120,105,80,0)");
    g.fillStyle = damp;
    g.fillRect(0, 250, 512, 90);
    // cracks
    g.strokeStyle = "rgba(70,58,44,0.75)";
    for (const [x0, y0] of CRACKS) {
      g.lineWidth = 1.2;
      g.beginPath();
      let x = x0 * 512;
      let y = y0 * 340;
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += 6 + rnd() * 14;
        y += (rnd() - 0.4) * 16;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // dents / chips
    for (let i = 0; i < 14; i++) {
      g.fillStyle = `rgba(110,95,75,${0.25 + rnd() * 0.2})`;
      g.beginPath();
      g.arc(rnd() * 512, rnd() * 340, 1.5 + rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}
/** where the cracks start, as a fraction of the wall (the putty goes over these) */
export const CRACKS: [number, number][] = [
  [0.12, 0.28],
  [0.55, 0.2],
  [0.3, 0.62],
  [0.66, 0.66],
];

/**
 * A greyscale mask on a small canvas, redrawn from a progress value (so scrubbing backwards works).
 * White = covered. Used as alphaMap for the putty, primer and paint coats.
 */
export function makeMask(w = 256, h = 170) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return { c, g, tex, w, h, last: -1 };
}
export type Mask = ReturnType<typeof makeMask>;

/**
 * Roller coats: the wall is rolled in vertical lanes, left to right, each lane top → bottom then bottom → top.
 * `p` is 0 → 1 over the whole coat; `density` < 1 leaves the slight streaks of a first coat.
 */
export function drawRollerMask(m: Mask, p: number, lanes: number, density: number, seed: number) {
  const q = Math.round(p * 400) / 400;
  if (q === m.last) return false;
  m.last = q;
  const { g, w, h } = m;
  g.clearRect(0, 0, w, h);
  const rnd = seeded(seed);
  const laneW = w / lanes;
  const done = q * lanes;
  for (let i = 0; i < lanes; i++) {
    const f = Math.min(1, Math.max(0, done - i));
    // per-lane wobble, decided up front so it doesn't flicker
    const j = Array.from({ length: 6 }, () => rnd());
    if (f <= 0) continue;
    const down = i % 2 === 0;
    const len = f * h;
    const y0 = down ? 0 : h - len;
    const x = i * laneW - laneW * 0.12 + (j[0] - 0.5) * 3;
    const lw = laneW * 1.26;
    g.fillStyle = `rgba(255,255,255,${density})`;
    g.fillRect(x, y0, lw, len);
    // roller texture: faint lighter/darker streaks running along the lane
    for (let k = 0; k < 4; k++) {
      g.fillStyle = `rgba(${j[k + 1] > 0.5 ? "255,255,255" : "0,0,0"},${(1 - density) * 0.6 + 0.04})`;
      g.fillRect(x + j[k + 1] * lw * 0.9, y0, 1.5 + j[k + 2] * 2, len);
    }
    // the ragged, half-loaded edge where the roller is right now
    if (f < 1) {
      const edge = down ? y0 + len : y0;
      const grd = g.createLinearGradient(0, edge - (down ? 8 : -8), 0, edge);
      grd.addColorStop(0, `rgba(255,255,255,${density})`);
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(x, down ? edge - 8 : edge, lw, 8);
    }
  }
  m.tex.needsUpdate = true;
  return true;
}

/** putty: soft blobs pressed over each crack in turn, smoothed out by the knife */
export function drawPuttyMask(m: Mask, p: number) {
  const q = Math.round(p * 300) / 300;
  if (q === m.last) return false;
  m.last = q;
  const { g, w, h } = m;
  g.clearRect(0, 0, w, h);
  const per = 1 / CRACKS.length;
  CRACKS.forEach(([cx, cy], i) => {
    const f = Math.min(1, Math.max(0, (q - i * per) / per));
    if (f <= 0) return;
    // the knife drags the putty along the crack, left to right
    const steps = Math.ceil(f * 16);
    for (let k = 0; k < steps; k++) {
      const x = (cx + k * 0.014) * w;
      const y = (cy + Math.sin(k * 0.9) * 0.018) * h;
      // a thin, knife-flattened smear: wider than tall
      g.save();
      g.translate(x, y);
      g.scale(1.6, 0.7);
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, 7);
      grd.addColorStop(0, "rgba(255,255,255,0.9)");
      grd.addColorStop(0.75, "rgba(255,255,255,0.7)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(-7, -7, 14, 14);
      g.restore();
    }
  });
  m.tex.needsUpdate = true;
  return true;
}

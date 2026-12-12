"use client";

import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { span, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";

/* Small building blocks shared by every pest scene. */

export type Surface = "floor" | "wall";
/** a bug's local "up" is the surface normal: floors face up, walls face the camera */
export const surfaceRot = (on: Surface): V3 => (on === "floor" ? [0, 0, 0] : [Math.PI / 2, 0, 0]);

/* ── textures ── */
export function tiles(base: string, grout: string, n: number, gloss = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = grout;
  g.fillRect(0, 0, 256, 256);
  const s = 256 / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      g.fillStyle = base;
      g.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
      if (gloss) {
        g.fillStyle = "rgba(255,255,255,0.18)";
        g.fillRect(x * s + 3, y * s + 3, s * 0.45, s * 0.12);
      }
    }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
export function radial(inner: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Box({ at, size, color, rough = 0.8 }: { at: V3; size: V3; color: string; rough?: number }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  );
}

/** repeatable pseudo-random numbers, so the scene looks the same every visit */
export function seeded(n: number) {
  let s = n * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}


/** warm wood grain (planks run along x) */
export function wood(base: string, dark: string, planks = 4) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const rnd = seeded(planks);
  const h = 256 / planks;
  for (let p = 0; p < planks; p++) {
    for (let i = 0; i < 14; i++) {
      g.strokeStyle = dark;
      g.globalAlpha = 0.08 + rnd() * 0.12;
      g.lineWidth = 0.6 + rnd() * 1.6;
      const y = p * h + rnd() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(85, y + (rnd() - 0.5) * 8, 170, y + (rnd() - 0.5) * 8, 256, y + (rnd() - 0.5) * 6);
      g.stroke();
    }
    g.globalAlpha = 0.35;
    g.fillStyle = dark;
    g.fillRect(0, p * h, 256, 1.2);
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** a soft dark blob on the floor (put it on the normal-only layer) */
export function Blob({ at, size, tex, opacity = 0.6 }: { at: V3; size: [number, number]; tex: THREE.Texture; opacity?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={at}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={opacity} />
    </mesh>
  );
}

/* ── a bug that scuttles round its hiding place and is gone once treated ── */
export type CrawlDef = { at: V3; on: Surface; r: number; speed: number; phase: number; size: number; gone: number };

export function Crawler({ def, clockRef, children }: { def: CrawlDef; clockRef: Clock; children: ReactNode }) {
  const walker = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const w = walker.current;
    if (!w) return;
    const t = clockRef.current?.t ?? 0;
    const gone = span(t, def.gone, def.gone + 0.5);
    const a = clock.elapsedTime * def.speed + def.phase;
    const r = def.r * (0.75 + 0.25 * Math.sin(a * 0.7));
    w.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.7);
    w.rotation.y = -a + (def.speed > 0 ? 0 : Math.PI);
    w.scale.setScalar(Math.max(0.0001, def.size * (1 - gone)));
  });
  return (
    <group position={def.at} rotation={surfaceRot(def.on)}>
      <group ref={walker}>{children}</group>
    </group>
  );
}

/** a few drops / drill points that pop in when the treatment reaches a spot: plain in the normal view, glowing under UV */
export function Drops({
  clockRef,
  at,
  on,
  from,
  points,
  color,
  glow,
  size = 0.04,
}: {
  clockRef: Clock;
  at: V3;
  on: Surface;
  from: number;
  points: V3[];
  color: string;
  glow: string;
  size?: number;
}) {
  const g = useRef<THREE.Group>(null);
  const uv = useRef<THREE.Group>(null);
  useLayer(uv, UV_LAYER);
  useFrame(() => {
    const k = span(clockRef.current?.t ?? 0, from, from + 0.3);
    g.current?.scale.setScalar(k < 0.01 ? 0.0001 : k * (1 + 0.25 * Math.sin(k * Math.PI)));
  });
  return (
    <group ref={g} position={at} rotation={surfaceRot(on)}>
      {points.map((d) => (
        <mesh key={d.join()} position={d} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[size, 12, 8]} />
          <meshStandardMaterial color={color} roughness={0.2} />
        </mesh>
      ))}
      <group ref={uv}>
        {points.map((d) => (
          <mesh key={d.join()} position={d} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[size * 1.12, 12, 8]} />
            <meshBasicMaterial color={glow} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** a quick spray mist: a soft white puff in the normal view, a cyan one under UV */
export function Puff({ clockRef, at, from, tex, scale = 1 }: { clockRef: Clock; at: V3; from: number; tex: THREE.Texture; scale?: number }) {
  const normal = useRef<THREE.Group>(null);
  const uv = useRef<THREE.Group>(null);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  useLayer(normal, NORMAL_ONLY);
  useLayer(uv, UV_LAYER);
  const blobs: V3[] = [
    [0, 0, 0],
    [0.16, 0.08, 0.02],
    [-0.14, 0.1, 0.03],
    [0.04, 0.2, 0.01],
  ];
  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    const k = (t - from) / 1.1;
    const on = k > 0 && k < 1;
    const s = on ? (0.4 + k * 1.1) * scale : 0.0001;
    normal.current?.scale.setScalar(s);
    uv.current?.scale.setScalar(s);
    const o = on ? Math.sin(k * Math.PI) : 0;
    mats.current.forEach((m, i) => {
      if (m) m.opacity = o * (i < blobs.length ? 0.55 : 0.8);
    });
  });
  const mat = (i: number, color: string, add: boolean) => (
    <meshBasicMaterial
      ref={(m) => {
        mats.current[i] = m;
      }}
      map={tex}
      color={color}
      transparent
      depthWrite={false}
      opacity={0}
      blending={add ? THREE.AdditiveBlending : THREE.NormalBlending}
    />
  );
  return (
    <group position={at}>
      <group ref={normal}>
        {blobs.map((b, i) => (
          <mesh key={i} position={b}>
            <planeGeometry args={[0.5, 0.5]} />
            {mat(i, "#ffffff", false)}
          </mesh>
        ))}
      </group>
      <group ref={uv}>
        {blobs.map((b, i) => (
          <mesh key={i} position={b}>
            <planeGeometry args={[0.5, 0.5]} />
            {mat(blobs.length + i, "#7fe8ff", true)}
          </mesh>
        ))}
      </group>
    </group>
  );
}

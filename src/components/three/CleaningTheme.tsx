"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { C } from "./palette";

/**
 * Cleaning colour theme for the hero's Smart Home Tour.
 *
 * While the tour is on a Cleaning stop, the island's brand greens glide to a fresh "clean water" palette
 * (aqua + crisp white, the colours people read as hygiene and freshness), and glide back to the forest greens
 * for the Technical stops and the overview. Only the brand greens change — wood, warm lights, dirt and sludge
 * keep their natural colours, so the cleaning story (dirty → clean) still reads.
 *
 * Works by remembering each material's original colour and blending it towards its partner below.
 */

export type Palette = Partial<Record<keyof typeof C, string>> & { accent: string };

export const PALETTES = {
  /** aqua water, deep ocean teal, ice white — with a lemon sparkle */
  aqua: {
    forest: "#0b3a48",
    forestSoft: "#1b5a6b",
    deepSage: "#1792ab",
    sage: "#6ccfe0",
    pale: "#cdeef5",
    water: "#1fb3cd",
    waterLight: "#dcf6fb",
    concrete: "#e5eff2",
    lawn: "#86c9d2",
    soil: "#123f4c",
    accent: "#ffcf4d",
  },
  /** clear sky blue, navy, cloud white — with a soft coral accent */
  sky: {
    forest: "#10294a",
    forestSoft: "#1f4675",
    deepSage: "#2f73c2",
    sage: "#83baf0",
    pale: "#d5e7fb",
    water: "#3d92e3",
    waterLight: "#ddecfc",
    concrete: "#e8eef6",
    lawn: "#93bfe8",
    soil: "#173a63",
    accent: "#ff8a73",
  },
  /** cool mint-teal, deep lagoon — with a sunny yellow accent */
  lagoon: {
    forest: "#0c3d3b",
    forestSoft: "#185c58",
    deepSage: "#0fa092",
    sage: "#5fd6c6",
    pale: "#cdf3ec",
    water: "#12b6a5",
    waterLight: "#d9f8f2",
    concrete: "#e4f1ee",
    lawn: "#7fd0c4",
    soil: "#114541",
    accent: "#ffd24a",
  },
} satisfies Record<string, Palette>;

export type PaletteName = keyof typeof PALETTES;

type Pair = { color: THREE.Color; from: THREE.Color; to: THREE.Color };

const key = (c: THREE.Color) => c.getHexString();

export default function CleaningTheme({ on, palette = "aqua" }: { on: boolean; palette?: PaletteName }) {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const pairs = useRef<Pair[]>([]);
  const seen = useRef(new WeakSet<THREE.Color>());
  const k = useRef(0);
  const lastScan = useRef(-1);
  const map = useRef<Map<string, THREE.Color> | null>(null);

  // original brand hex → themed colour
  useEffect(() => {
    const m = new Map<string, THREE.Color>();
    const p = PALETTES[palette] as Palette;
    (Object.keys(C) as (keyof typeof C)[]).forEach((name) => {
      const to = p[name];
      if (to) m.set(key(new THREE.Color(C[name])), new THREE.Color(to));
    });
    map.current = m;
    // re-pair everything with the new palette
    pairs.current.forEach((pr) => pr.color.copy(pr.from));
    pairs.current = [];
    seen.current = new WeakSet();
    lastScan.current = -1;
    invalidate();
  }, [palette, invalidate]);

  useEffect(() => invalidate(), [on, invalidate]);

  useFrame(({ clock }, delta) => {
    const m = map.current;
    if (!m) return;
    const target = on ? 1 : 0;
    const settled = Math.abs(target - k.current) < 0.001;
    // look for newly mounted materials / lights now and then (only matters while themed)
    const t = clock.elapsedTime;
    if ((on || !settled) && (lastScan.current < 0 || t - lastScan.current > 0.4)) {
      lastScan.current = t;
      const add = (c: THREE.Color | undefined) => {
        if (!c || seen.current.has(c)) return;
        seen.current.add(c);
        const to = m.get(key(c));
        if (to) pairs.current.push({ color: c, from: c.clone(), to });
      };
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mt) => {
            const mm = mt as THREE.MeshStandardMaterial;
            add(mm.color);
            add(mm.emissive);
          });
        }
        if ((o as THREE.Light).isLight) {
          add((o as THREE.Light).color);
          add((o as THREE.HemisphereLight).groundColor);
        }
      });
    }
    if (settled && k.current === target) return;
    k.current = settled ? target : k.current + (target - k.current) * (1 - Math.exp(-3.2 * Math.min(delta, 0.05)));
    const e = k.current;
    pairs.current.forEach((pr) => pr.color.copy(pr.from).lerp(pr.to, e));
    invalidate();
  });

  return null;
}

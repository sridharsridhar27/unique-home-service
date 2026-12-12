"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { backOut, lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, labelTexture, plasterTexture, type Dissolve } from "./materials";
import { SpiritLevel, adhesiveTexture, marbleTexture } from "./tools";

/*
 * Tiles — a floor tiled the way a tiler does it:
 *   1 Level   the screed bed turns from blueprint to real; a straight edge is pulled across, the level checks it
 *   2 Spread  adhesive goes down with a notched trowel, ridges and all
 *   3 Set     600 × 600 tiles are set one by one from the back corner, with spacers in every joint
 *   4 Grout   spacers out, joints grouted, the float wipes the tiles to a shine
 */

const { starts: S, durations: D } = timeline("tiles");
const SPREAD = [S[1] + 0.15, S[1] + D[1] - 0.2] as const;
const SET = [S[2] + 0.1, S[2] + D[2] - 0.5] as const;
const GROUT = [S[3] + 0.35, S[3] + 1.9] as const;

const COLS = 4;
const ROWS = 3;
const JOINT = 0.006;
const TILE = 0.6 - JOINT;
const W = COLS * 0.6; // 2.4
const H = ROWS * 0.6; // 1.8
const X0 = -W / 2;
const Z0 = -H / 2;
const TOP = 0.012; // tile top surface

/** tiles in laying order: back-left corner first, working towards the front */
const TILES = Array.from({ length: COLS * ROWS }, (_, i) => {
  const r = Math.floor(i / COLS);
  const c = r % 2 === 0 ? i % COLS : COLS - 1 - (i % COLS); // snake along the rows, like a tiler working backwards
  return { x: X0 + c * 0.6 + 0.3, z: Z0 + r * 0.6 + 0.3, rot: ((c * 7 + r * 3) % 4) * (Math.PI / 2), tex: (c + r) % 3 };
});
const setAt = (i: number) => SET[0] + (i / TILES.length) * (SET[1] - SET[0]);

/** inner joint crossings, where the spacers go */
const CROSS: V3[] = [];
for (let c = 1; c < COLS; c++) for (let r = 1; r < ROWS; r++) CROSS.push([X0 + c * 0.6, TOP, Z0 + r * 0.6]);

export const TILES_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  wide: [
    [[2.5, 2.7, 3.4], [0, -0.05, -0.1]],
    [[-2.4, 2.1, 2.7], [0.1, 0, 0]],
    [[2.1, 2.3, 2.7], [0, 0, -0.15]],
    [[0.7, 1.9, 3.5], [0, 0, -0.15]],
  ],
  tall: [
    [[3.0, 3.8, 4.6], [0, -0.05, -0.1]],
    [[-2.9, 3.0, 3.7], [0.1, 0, 0]],
    [[2.5, 3.3, 3.8], [0, 0, -0.15]],
    [[0.8, 2.8, 4.8], [0, 0, -0.15]],
  ],
};

export const TILES_CHECKS: { at: V3; from: number; to: number }[] = [
  { at: [0, 0.1, 0.1], from: 1.9, to: S[1] + 0.2 },
  { at: [X0 + 0.6, TOP + 0.04, Z0 + 1.2], from: S[2] + D[2] - 0.4, to: S[3] + 0.5 },
];

export default function Tiles({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(
    () => ({
      screed: cementTexture("#a9a69d", 17),
      wall: plasterTexture(),
      adhesive: (() => {
        const a = adhesiveTexture();
        a.repeat.set(12, 9);
        return a;
      })(),
      marble: [marbleTexture(3), marbleTexture(8), marbleTexture(15)],
      grout: cementTexture("#8f8a80", 21),
      w: labelTexture(`${W.toFixed(1)} m`),
      h: labelTexture(`${H.toFixed(1)} m`),
    }),
    []
  );
  const mats = useMemo(() => {
    return {
      screed: dissolveMaterial({ map: tex.screed, roughness: 0.95 }, new THREE.Vector3(1, 0, 0.4), -1.6, 1.6),
      adhesive: dissolveMaterial({ map: tex.adhesive, roughness: 0.9, color: "#cfccc4" }, new THREE.Vector3(1, 0, 0), X0 - 0.02, -X0 + 0.02),
      grout: dissolveMaterial({ map: tex.grout, roughness: 0.9 }, new THREE.Vector3(1, 0, 0), X0, -X0),
      tiles: tex.marble.map(
        (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, color: "#ffffff" })
      ),
    };
  }, [tex]);
  useEffect(
    () => () => {
      [tex.screed, tex.wall, tex.adhesive, tex.grout, tex.w, tex.h, ...tex.marble].forEach((t) => t.dispose());
      [mats.screed, mats.adhesive, mats.grout, ...mats.tiles].forEach((m) => m.dispose());
    },
    [tex, mats]
  );
  const fx = useRef<{ screed: Dissolve; adhesive: Dissolve; grout: Dissolve } | null>(null);

  const tiles = useRef<(THREE.Group | null)[]>([]);
  const spacers = useRef<(THREE.Group | null)[]>([]);
  const rule = useRef<THREE.Group>(null);
  const level = useRef<THREE.Group>(null);
  const bubble = useRef<THREE.Mesh>(null);
  const trowel = useRef<THREE.Group>(null);
  const float = useRef<THREE.Group>(null);
  const blueprint = useRef<THREE.Group>(null);
  const bpMats = useRef<(THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!fx.current)
      fx.current = {
        screed: mats.screed.userData.dissolve as Dissolve,
        adhesive: mats.adhesive.userData.dissolve as Dissolve,
        grout: mats.grout.userData.dissolve as Dissolve,
      };
    const f = fx.current;
    f.screed.uP.value = span(t, 0.1, 1.1);
    const spread = span(t, SPREAD[0], SPREAD[1]);
    f.adhesive.uP.value = spread;
    f.grout.uP.value = span(t, GROUT[0], GROUT[1]);

    // 1 · straight edge pulled across, then the level
    const r = rule.current;
    if (r) {
      const k = span(t, 0.9, 1.7);
      r.visible = t > 0.8 && t < 1.95;
      r.position.set(0, 0.012, lerp(Z0 + 0.1, -Z0 - 0.1, k));
    }
    const lv = level.current;
    if (lv) {
      const show = span(t, 1.6, 1.95) * (1 - span(t, S[1] - 0.15, S[1] + 0.2));
      lv.visible = show > 0.01;
      lv.position.set(0, 0.002 + (1 - show) * 0.35, 0.1);
      const since = t - 1.95;
      if (bubble.current) bubble.current.position.x = since > 0 ? Math.sin(since * 9) * Math.exp(-since * 3) * 0.05 : 0.05;
    }

    // 2 · notched trowel combing the adhesive, back and forth as it advances
    const tr = trowel.current;
    if (tr) {
      tr.visible = t > SPREAD[0] - 0.1 && t < SPREAD[1] + 0.15;
      const x = lerp(X0, -X0, spread);
      tr.position.set(x, 0.04, Math.sin(e * 5) * (H / 2 - 0.2));
      tr.rotation.set(0, Math.cos(e * 5) * 0.25, 0.5);
    }

    // 3 · tiles drop in, one by one; spacers go into each joint once its tiles are down
    TILES.forEach((tile, i) => {
      const g = tiles.current[i];
      if (!g) return;
      const k = (t - setAt(i)) / 0.22;
      if (k <= 0) {
        g.visible = false;
        return;
      }
      g.visible = true;
      const d = backOut(k);
      g.position.set(tile.x, TOP / 2 + (1 - Math.min(1, k)) * 0.12, tile.z);
      g.rotation.set((1 - Math.min(1, d)) * 0.15, tile.rot, 0);
    });
    CROSS.forEach((_, i) => {
      const g = spacers.current[i];
      if (!g) return;
      const k = span(t, SET[0] + 0.4 + i * 0.25, SET[0] + 0.55 + i * 0.25) * (1 - span(t, S[3] + 0.05, S[3] + 0.35));
      g.scale.setScalar(Math.max(0.0001, k));
    });

    // 4 · grout float wipes across with the grout
    const fl = float.current;
    if (fl) {
      fl.visible = t > GROUT[0] - 0.1 && t < GROUT[1] + 0.3;
      const p = span(t, GROUT[0], GROUT[1]);
      fl.position.set(lerp(X0, -X0, p), TOP + 0.02, Math.sin(e * 4) * (H / 2 - 0.25));
      fl.rotation.y = Math.sin(e * 4) * 0.4;
    }

    // blueprint layout lines: draw in, fade once the tiles are down
    const bp = span(t, 0.05, 0.6) * (1 - 0.5 * span(t, SPREAD[0], SPREAD[1])) * (1 - span(t, SET[0], SET[1]));
    bpMats.current.forEach((mt) => {
      if (mt) mt.opacity = bp * (mt.userData.base ?? 1);
    });
    if (blueprint.current) blueprint.current.visible = bp > 0.01;
  });

  // blueprint: the floor outline, the tile grid, dimension lines
  const lines = useMemo(() => {
    const p: number[] = [];
    const y = 0.03;
    p.push(X0, y, Z0, -X0, y, Z0, -X0, y, Z0, -X0, y, -Z0, -X0, y, -Z0, X0, y, -Z0, X0, y, -Z0, X0, y, Z0);
    const grid: number[] = [];
    for (let c = 1; c < COLS; c++) grid.push(X0 + c * 0.6, y, Z0, X0 + c * 0.6, y, -Z0);
    for (let r = 1; r < ROWS; r++) grid.push(X0, y, Z0 + r * 0.6, -X0, y, Z0 + r * 0.6);
    const dims: number[] = [];
    const zD = -Z0 + 0.25;
    dims.push(X0, y, zD, -X0, y, zD, X0, y, zD - 0.04, X0, y, zD + 0.04, -X0, y, zD - 0.04, -X0, y, zD + 0.04);
    const xD = X0 - 0.25;
    dims.push(xD, y, Z0, xD, y, -Z0, xD - 0.04, y, Z0, xD + 0.04, y, Z0, xD - 0.04, y, -Z0, xD + 0.04, y, -Z0);
    const mk = (a: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
      return g;
    };
    return { outline: mk(p), grid: mk(grid), dims: mk(dims) };
  }, []);
  useEffect(
    () => () => {
      lines.outline.dispose();
      lines.grid.dispose();
      lines.dims.dispose();
    },
    [lines]
  );
  const bpMat = (i: number, base = 1) => ({
    ref: (el: THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null) => {
      bpMats.current[i] = el;
      if (el) el.userData.base = base;
    },
  });

  return (
    <group>
      {/* screed bed (blueprint → real) */}
      <mesh position={[0, -0.12, 0]} material={mats.screed} receiveShadow castShadow>
        <boxGeometry args={[W + 0.3, 0.24, H + 0.3]} />
      </mesh>
      {/* a low plastered wall behind, so it reads as a room */}
      <mesh position={[0, 0.3, Z0 - 0.21]} receiveShadow castShadow>
        <boxGeometry args={[W + 0.3, 0.84, 0.12]} />
        <meshStandardMaterial map={tex.wall} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.04, Z0 - 0.145]}>
        <boxGeometry args={[W + 0.3, 0.08, 0.015]} />
        <meshStandardMaterial color="#7a5a3c" roughness={0.6} />
      </mesh>

      {/* adhesive with trowel ridges */}
      <mesh position={[0, 0.002, 0]} rotation-x={-Math.PI / 2} material={mats.adhesive} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>

      {/* grout in the joints (rises with the float) */}
      <group position={[0, TOP / 2 - 0.0015, 0]}>
        {Array.from({ length: COLS + 1 }, (_, c) => (
          <mesh key={`c${c}`} position={[X0 + c * 0.6, 0, 0]} material={mats.grout}>
            <boxGeometry args={[JOINT + 0.001, TOP - 0.002, H]} />
          </mesh>
        ))}
        {Array.from({ length: ROWS + 1 }, (_, r) => (
          <mesh key={`r${r}`} position={[0, 0, Z0 + r * 0.6]} material={mats.grout}>
            <boxGeometry args={[W, TOP - 0.002, JOINT + 0.001]} />
          </mesh>
        ))}
      </group>

      {/* the tiles */}
      {TILES.map((tile, i) => (
        <group
          key={i}
          ref={(el) => {
            tiles.current[i] = el;
          }}
          visible={false}
        >
          <mesh material={mats.tiles[tile.tex]} castShadow receiveShadow>
            <boxGeometry args={[TILE, TOP, TILE]} />
          </mesh>
        </group>
      ))}

      {/* plastic cross spacers */}
      {CROSS.map((p, i) => (
        <group
          key={i}
          ref={(el) => {
            spacers.current[i] = el;
          }}
          position={p}
          scale={0.0001}
        >
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} rotation-y={r} position={[0, 0.01, 0]}>
              <boxGeometry args={[0.1, 0.016, 0.014]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.15} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* straight edge (aluminium rule) */}
      <group ref={rule} visible={false}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[W + 0.2, 0.08, 0.025]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>

      <group ref={level} visible={false}>
        <SpiritLevel ref={bubble} length={0.8} />
      </group>

      {/* notched trowel */}
      <group ref={trowel} visible={false}>
        <mesh>
          <boxGeometry args={[0.03, 0.003, 0.28]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.25} />
        </mesh>
        {Array.from({ length: 9 }, (_, k) => (
          <mesh key={k} position={[-0.018, 0, -0.12 + k * 0.03]}>
            <boxGeometry args={[0.008, 0.003, 0.014]} />
            <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0.05, 0.05, 0]} rotation-z={-0.6}>
          <cylinderGeometry args={[0.014, 0.014, 0.12, 10]} />
          <meshStandardMaterial color="#8a5a36" roughness={0.6} />
        </mesh>
      </group>

      {/* rubber grout float */}
      <group ref={float} visible={false}>
        <mesh>
          <boxGeometry args={[0.24, 0.025, 0.1]} />
          <meshStandardMaterial color="#e2a03f" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.14, 0.03, 0.025]} />
          <meshStandardMaterial color="#173d32" roughness={0.5} />
        </mesh>
      </group>

      {/* blueprint */}
      <group ref={blueprint}>
        <lineSegments geometry={lines.outline}>
          <lineBasicMaterial {...bpMat(0)} color="#7fe3ff" transparent depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={lines.grid}>
          <lineBasicMaterial {...bpMat(1, 0.7)} color="#7fe3ff" transparent depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={lines.dims}>
          <lineBasicMaterial {...bpMat(2, 0.9)} color="#a9ecff" transparent depthWrite={false} />
        </lineSegments>
        <mesh position={[0, 0.031, -Z0 + 0.36]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial {...bpMat(3)} map={tex.w} transparent depthWrite={false} />
        </mesh>
        <mesh position={[X0 - 0.36, 0.031, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial {...bpMat(4)} map={tex.h} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

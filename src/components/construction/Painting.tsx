"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, labelTexture, type Dissolve } from "./materials";
import { CRACKS, drawPuttyMask, drawRollerMask, makeMask, oldWallTexture, type Mask } from "./tools";

/*
 * Painting — an old, cracked wall brought back the way a painter does it:
 *   1 Putty   cracks and dents filled with the putty knife
 *   2 Prime   a white primer coat rolled on in lanes
 *   3 Paint   the colour rolled on (first coat — a little streaky, as first coats are)
 *   4 Second  the second coat evens it out; the wet sheen dries to a soft finish
 */

const { starts: S, durations: D } = timeline("painting");
const PUTTY = [0.7, S[1] - 0.2] as const;
const PRIME = [S[1] + 0.15, S[1] + D[1] - 0.2] as const;
const COAT1 = [S[2] + 0.15, S[2] + D[2] - 0.2] as const;
const COAT2 = [S[3] + 0.1, S[3] + D[3] - 0.9] as const;

const WW = 2.4; // wall width
const WH = 1.6; // wall height
const Y0 = 0.12; // above the skirting
const FRONT = 0.07;
const LANES = 12;

const PAINT = "#a9cdb4"; // soft sage
const PAINT2 = "#8dbf9f"; // the full second-coat colour

export const PAINTING_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  wide: [
    [[1.3, 1.35, 3.3], [-0.1, 0.8, 0]],
    [[-1.5, 1.25, 3.4], [0.0, 0.8, 0]],
    [[1.6, 1.2, 3.3], [0.1, 0.8, 0]],
    [[0.45, 1.1, 3.9], [0, 0.78, 0.2]],
  ],
  tall: [
    [[1.7, 1.6, 4.7], [-0.1, 0.75, 0]],
    [[-2.0, 1.5, 4.8], [0.0, 0.75, 0]],
    [[2.0, 1.45, 4.7], [0.1, 0.75, 0]],
    [[0.5, 1.35, 5.4], [0, 0.75, 0.2]],
  ],
};

export const PAINTING_CHECKS: { at: V3; from: number; to: number }[] = [{ at: [0, Y0 + WH + 0.08, FRONT], from: S[1] - 0.6, to: S[1] + 0.4 }];

/** wall-space position (u, v in 0..1, v from the top) → world */
const wallPos = (u: number, v: number, z = FRONT + 0.05): V3 => [-WW / 2 + u * WW, Y0 + WH * (1 - v), z];

/** where the roller is on its lane path at coat progress p */
function rollerAt(p: number): [number, number] {
  const done = Math.min(LANES - 0.001, p * LANES);
  const i = Math.floor(done);
  const f = done - i;
  const u = (i + 0.5) / LANES;
  const v = i % 2 === 0 ? f : 1 - f;
  return [u, v];
}

export default function Painting({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(() => ({ wall: oldWallTexture(), floor: cementTexture("#b9b4a9", 31), label: labelTexture(`${WW.toFixed(1)} m`) }), []);
  const floorMat = useMemo(() => dissolveMaterial({ map: tex.floor, roughness: 0.9 }, new THREE.Vector3(1, 0, 0), -1.6, 1.6), [tex]);
  const wallMat = useMemo(() => dissolveMaterial({ map: tex.wall, roughness: 0.95 }, new THREE.Vector3(0, 1, 0), 0, Y0 + WH + 0.05), [tex]);
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      floorMat.dispose();
      wallMat.dispose();
    },
    [tex, floorMat, wallMat]
  );
  const fx = useRef<{ floor: Dissolve; wall: Dissolve } | null>(null);

  // the coats: each a mesh over the wall whose alphaMap is redrawn from its progress
  const masks = useRef<{ putty: Mask; prime: Mask; coat1: Mask; coat2: Mask } | null>(null);
  const putty = useRef<THREE.MeshStandardMaterial>(null);
  const prime = useRef<THREE.MeshStandardMaterial>(null);
  const coat1 = useRef<THREE.MeshStandardMaterial>(null);
  const coat2 = useRef<THREE.MeshStandardMaterial>(null);
  const roller = useRef<THREE.Group>(null);
  const sleeve = useRef<THREE.MeshStandardMaterial>(null);
  const knife = useRef<THREE.Group>(null);
  const trayPaint = useRef<THREE.MeshStandardMaterial>(null);
  const blueprint = useRef<THREE.Group>(null);
  const bpMats = useRef<(THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null)[]>([]);
  const col = useMemo(() => ({ primer: new THREE.Color("#f3f0e8"), paint: new THREE.Color(PAINT), paint2: new THREE.Color(PAINT2) }), []);

  useEffect(
    () => () => {
      const m = masks.current;
      if (m) Object.values(m).forEach((x) => x.tex.dispose());
    },
    []
  );

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!fx.current) fx.current = { floor: floorMat.userData.dissolve as Dissolve, wall: wallMat.userData.dissolve as Dissolve };
    fx.current.floor.uP.value = span(t, 0.05, 0.7);
    fx.current.wall.uP.value = span(t, 0.2, 0.9);

    // create the coat masks on the first frame and hand them to the materials
    if (!masks.current) {
      masks.current = { putty: makeMask(), prime: makeMask(), coat1: makeMask(), coat2: makeMask() };
      const pairs: [THREE.MeshStandardMaterial | null, Mask][] = [
        [putty.current, masks.current.putty],
        [prime.current, masks.current.prime],
        [coat1.current, masks.current.coat1],
        [coat2.current, masks.current.coat2],
      ];
      for (const [mat, m] of pairs) {
        if (!mat) continue;
        mat.alphaMap = m.tex;
        mat.needsUpdate = true;
      }
    }
    const m = masks.current;
    const pP = span(t, PUTTY[0], PUTTY[1]);
    const p1 = (t - PRIME[0]) / (PRIME[1] - PRIME[0]);
    const p2 = (t - COAT1[0]) / (COAT1[1] - COAT1[0]);
    const p3 = (t - COAT2[0]) / (COAT2[1] - COAT2[0]);
    const c = (x: number) => Math.min(1, Math.max(0, x));
    drawPuttyMask(m.putty, pP);
    drawRollerMask(m.prime, c(p1), LANES, 0.92, 5);
    drawRollerMask(m.coat1, c(p2), LANES, 0.86, 9);
    drawRollerMask(m.coat2, c(p3), LANES, 1, 13);

    // wet paint shines, then dries to a soft finish
    if (coat2.current) coat2.current.roughness = lerp(0.18, 0.85, span(t, COAT2[1] - 0.2, COAT2[1] + 0.7));
    if (coat1.current) coat1.current.roughness = lerp(0.25, 0.85, span(t, COAT1[1], COAT1[1] + 0.6));

    // the putty knife works along each crack in turn
    const kn = knife.current;
    if (kn) {
      kn.visible = t > PUTTY[0] - 0.1 && t < PUTTY[1] + 0.1;
      const per = 1 / CRACKS.length;
      const i = Math.min(CRACKS.length - 1, Math.floor(pP / per));
      const f = (pP - i * per) / per;
      const [cu, cv] = CRACKS[i];
      const [x, y, z] = wallPos(cu + f * 0.22, cv + Math.sin(f * 6) * 0.02, FRONT + 0.03);
      kn.position.set(x + 0.04, y, z);
      kn.rotation.set(0, -0.5, -0.4 + Math.sin(e * 8) * 0.08);
    }

    // the roller: primer, then colour, then the second coat
    const ro = roller.current;
    if (ro) {
      const phase = t < S[2] ? { p: p1, c: col.primer } : t < S[3] ? { p: p2, c: col.paint } : { p: p3, c: col.paint2 };
      ro.visible = phase.p > -0.05 && phase.p < 1.05 && t > PRIME[0] - 0.2;
      const [u, v] = rollerAt(c(phase.p));
      const [x, y] = wallPos(u, Math.min(0.95, Math.max(0.05, v)));
      ro.position.set(x, y, FRONT + 0.06);
      ro.rotation.z = Math.sin(e * 3) * 0.05;
      sleeve.current?.color.copy(phase.c);
      trayPaint.current?.color.copy(phase.c);
    }

    // blueprint outline of the wall: fades as the wall turns real
    const bp = span(t, 0.0, 0.4) * (1 - span(t, 0.6, 1.4));
    bpMats.current.forEach((mt) => {
      if (mt) mt.opacity = bp * (mt.userData.base ?? 1);
    });
    if (blueprint.current) blueprint.current.visible = bp > 0.01;
  });

  const lines = useMemo(() => {
    const p: number[] = [];
    const z = FRONT + 0.004;
    const x0 = -WW / 2;
    const x1 = WW / 2;
    const y1 = Y0 + WH;
    p.push(x0, 0, z, x1, 0, z, x1, 0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, 0, z);
    const yD = y1 + 0.12;
    p.push(x0, yD, z, x1, yD, z, x0, yD - 0.04, z, x0, yD + 0.04, z, x1, yD - 0.04, z, x1, yD + 0.04, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(() => () => lines.dispose(), [lines]);

  const coat = (ref: RefObject<THREE.MeshStandardMaterial | null>, color: string, z: number, rough = 0.85) => (
    <mesh position={[0, Y0 + WH / 2, FRONT + z]} receiveShadow>
      <planeGeometry args={[WW, WH]} />
      <meshStandardMaterial ref={ref} color={color} roughness={rough} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1 - z * 1000} />
    </mesh>
  );

  return (
    <group>
      {/* floor (blueprint → real) */}
      <mesh position={[0, -0.12, 0.6]} material={floorMat} receiveShadow>
        <boxGeometry args={[3.2, 0.24, 2.0]} />
      </mesh>
      {/* the wall (blueprint → real, bottom up) */}
      <mesh position={[0, (Y0 + WH) / 2, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[WW, Y0 + WH, 0.14]} />
      </mesh>
      {/* skirting */}
      <mesh position={[0, Y0 / 2, FRONT + 0.008]}>
        <boxGeometry args={[WW, Y0, 0.016]} />
        <meshStandardMaterial color="#5e4a36" roughness={0.6} />
      </mesh>

      {/* putty, primer, colour, second coat */}
      {coat(putty, "#f4f1e8", 0.001)}
      {coat(prime, "#f3f0e8", 0.002)}
      {coat(coat1, PAINT, 0.003, 0.25)}
      {coat(coat2, PAINT2, 0.004, 0.18)}

      {/* putty knife */}
      <group ref={knife} visible={false}>
        <mesh>
          <boxGeometry args={[0.1, 0.08, 0.003]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.08, -0.02, 0.01]} rotation-z={-0.4}>
          <boxGeometry args={[0.09, 0.025, 0.02]} />
          <meshStandardMaterial color="#173d32" roughness={0.5} />
        </mesh>
      </group>

      {/* paint roller: sleeve against the wall, frame and handle out towards us */}
      <group ref={roller} visible={false}>
        <mesh rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.035, 0.035, WW / LANES + 0.02, 18]} />
          <meshStandardMaterial ref={sleeve} color="#f3f0e8" roughness={1} />
        </mesh>
        <mesh position={[0.12, 0, 0.03]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.004, 0.004, 0.04, 6]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.14, -0.12, 0.06]} rotation-x={0.4}>
          <cylinderGeometry args={[0.004, 0.004, 0.25, 6]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.14, -0.3, 0.13]} rotation-x={0.4}>
          <cylinderGeometry args={[0.016, 0.014, 0.16, 12]} />
          <meshStandardMaterial color="#e2a03f" roughness={0.6} />
        </mesh>
      </group>

      {/* paint tray on the floor */}
      <group position={[0.85, 0, 0.55]} rotation-y={-0.3}>
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.06, 0.42]} />
          <meshStandardMaterial color="#d8dcda" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.062, 0.06]} rotation-x={-Math.PI / 2 + 0.12}>
          <planeGeometry args={[0.3, 0.26]} />
          <meshStandardMaterial ref={trayPaint} color="#f3f0e8" roughness={0.2} />
        </mesh>
      </group>

      {/* blueprint */}
      <group ref={blueprint}>
        <lineSegments geometry={lines}>
          <lineBasicMaterial
            ref={(el) => {
              bpMats.current[0] = el;
            }}
            color="#7fe3ff"
            transparent
            depthWrite={false}
          />
        </lineSegments>
        <mesh position={[0, Y0 + WH + 0.2, FRONT + 0.004]}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial
            ref={(el) => {
              bpMats.current[1] = el;
            }}
            map={tex.label}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

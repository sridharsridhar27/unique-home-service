"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, labelTexture, type Dissolve } from "./materials";
import Worker, { gripOn, path, type Body } from "./Worker";
import { CRACKS, drawPuttyMask, drawRollerMask, makeMask, oldWallTexture, type Mask } from "./tools";

/*
 * Painting — an old, cracked wall brought back the way a painter does it:
 *   1 Putty   cracks and dents filled with the putty knife
 *   2 Prime   a white primer coat rolled on in lanes
 *   3 Paint   the colour rolled on (first coat — a little streaky, as first coats are)
 *   4 Second  the second coat evens it out; the wet sheen dries to a soft finish
 * Two painters: one fills the cracks with the putty knife and rolls the first colour coat; the other primes and rolls
 * the second coat. The roller is on an extension pole, so the painter works the full height of the wall from a step back.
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
  // pulled back so the painters are in frame
  wide: [
    [[1.6, 1.6, 4.3], [-0.1, 0.92, 0.2]],
    [[-1.8, 1.5, 4.3], [0.0, 0.92, 0.2]],
    [[1.9, 1.45, 4.3], [0.1, 0.92, 0.2]],
    [[0.5, 1.35, 4.9], [0, 0.9, 0.3]],
  ],
  tall: [
    [[2.1, 1.9, 5.9], [-0.1, 0.9, 0.2]],
    [[-2.4, 1.8, 5.9], [0.0, 0.9, 0.2]],
    [[2.4, 1.75, 5.9], [0.1, 0.9, 0.2]],
    [[0.6, 1.6, 6.6], [0, 0.88, 0.3]],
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

/* ── the two painters ── */
const puttyP = (t: number) => span(t, PUTTY[0], PUTTY[1]);
/** the putty knife's path (without the little wobble) */
function knifeAt(t: number): V3 {
  const p = puttyP(t);
  const per = 1 / CRACKS.length;
  const i = Math.min(CRACKS.length - 1, Math.floor(p / per));
  const f = (p - i * per) / per;
  const [cu, cv] = CRACKS[i];
  const [x, y, z] = wallPos(cu + f * 0.22, cv + Math.sin(f * 6) * 0.02, FRONT + 0.03);
  return [x + 0.04, y, z];
}
/** which coat is being rolled at t, and how far along it is */
function coatAt(t: number) {
  if (t < S[2]) return { k: 0, p: (t - PRIME[0]) / (PRIME[1] - PRIME[0]) };
  if (t < S[3]) return { k: 1, p: (t - COAT1[0]) / (COAT1[1] - COAT1[0]) };
  return { k: 2, p: (t - COAT2[0]) / (COAT2[1] - COAT2[0]) };
}
/** the second coat is rolled right → left (its mask is mirrored to match) */
const MIRROR = [false, false, true];
function rollerXY(t: number): [number, number] {
  const { k, p } = coatAt(t);
  const [u0, v] = rollerAt(Math.min(1, Math.max(0, p)));
  const u = MIRROR[k] ? 1 - u0 : u0;
  const [x, y] = wallPos(u, Math.min(0.95, Math.max(0.05, v)));
  return [x, y];
}
const rolling = (t: number) => {
  const { p } = coatAt(t);
  return t > PRIME[0] - 0.2 && p > -0.05 && p < 1.05;
};
/** where the painter on the roller stands: a step back from the wall, just right of the lane he is on */
function rollerBody(t: number): Body {
  let sx = 0;
  for (let k = -2; k <= 2; k++) sx += rollerXY(t + k * 0.1)[0];
  // stand beside the lane on the side that is still to do, so the fresh paint stays in view
  return { x: sx / 5 + (MIRROR[coatAt(t).k] ? -0.3 : 0.3), z: 0.98, face: Math.PI, lean: 0.05 };
}
/** the hands on the pole: low hand near the waist, rising and falling a little with the roller */
function poleHands(t: number, body: Body, out: [THREE.Vector3, THREE.Vector3], roller: THREE.Vector3) {
  const [, y] = rollerXY(t);
  const low = out[0].set(body.x + (roller.x > body.x ? 0.06 : -0.06), 0.9 + (y - 0.92) * 0.3, body.z - 0.3);
  out[1].copy(low).lerp(roller, 0.32);
  return out;
}
/** who rolls which coat: 0 = primer (painter A), 1 = first coat (painter B), 2 = second coat (painter A) */
const ROLLER_BY = [0, 1, 0];

const painterA = (() => {
  const before = path([
    { t: 0, x: -3.0, z: 1.2, face: Math.PI / 2 },
    { t: 1.1, x: -1.4, z: 1.25, face: 0.6 },
    { t: PRIME[0] - 0.3, x: -1.4, z: 1.25, face: 0.6 },
  ]);
  const between = path([
    { t: PRIME[1] + 0.1, ...rollerBody(PRIME[1]) },
    { t: PRIME[1] + 0.7, x: 1.85, z: 1.35, face: -0.5 },
    { t: COAT2[0] - 0.4, x: 1.85, z: 1.35, face: -0.5 },
    { t: COAT2[0] - 0.05, ...rollerBody(COAT2[0]) },
  ]);
  const after = path([
    { t: COAT2[1] + 0.05, ...rollerBody(COAT2[1]) },
    { t: COAT2[1] + 0.4, x: -1.7, z: 1.15, face: 0.4 },
    { t: COAT2[1] + 0.6, x: -1.7, z: 1.15, face: 0.4, thumb: 1 },
    { t: COAT2[1] + 1.1, x: -1.7, z: 1.15, face: 0.4, thumb: 1 },
    { t: S[3] + D[3], x: -3.2, z: 1.15, face: -Math.PI / 2 },
  ]);
  return (t: number): Body => {
    if (t < PRIME[0] - 0.3) return before(t);
    if (t < PRIME[0]) return blend(before(PRIME[0] - 0.3), rollerBody(PRIME[0]), span(t, PRIME[0] - 0.3, PRIME[0]));
    if (t <= PRIME[1]) return rollerBody(t);
    if (t < COAT2[0]) return between(t);
    if (t <= COAT2[1]) return rollerBody(t);
    return after(t);
  };
})();
const painterB = (() => {
  const putty = (t: number): Body => {
    const [x, y] = knifeAt(t);
    return { x: x - 0.24, z: 0.42, face: Math.PI, crouch: Math.min(0.85, Math.max(0, (1.05 - y) / 0.55)), lean: 0.15 };
  };
  const walkIn = path([
    { t: 0, x: -2.8, z: 0.6, face: Math.PI / 2 },
    { t: PUTTY[0] - 0.05, ...putty(PUTTY[0]) },
  ]);
  const wait = path([
    { t: PUTTY[1] + 0.05, ...putty(PUTTY[1]) },
    { t: PUTTY[1] + 0.6, x: -1.75, z: 1.25, face: 0.5 },
    { t: COAT1[0] - 0.4, x: -1.75, z: 1.25, face: 0.5 },
    { t: COAT1[0] - 0.05, ...rollerBody(COAT1[0]) },
  ]);
  // hands the roller over at the right end, steps clear, thumbs-up and off to the right
  const after = path([
    { t: COAT1[1] + 0.05, ...rollerBody(COAT1[1]) },
    { t: COAT1[1] + 0.5, x: 2.15, z: 1.3, face: -0.6 },
    { t: COAT1[1] + 0.7, x: 2.15, z: 1.3, face: -0.6, thumb: 1 },
    { t: COAT1[1] + 1.3, x: 2.15, z: 1.3, face: -0.6, thumb: 1 },
    { t: COAT1[1] + 2.0, x: 3.4, z: 1.3, face: Math.PI / 2 },
  ]);
  return (t: number): Body => {
    if (t < PUTTY[0]) return walkIn(t);
    if (t <= PUTTY[1]) return putty(t);
    if (t < COAT1[0]) return wait(t);
    if (t <= COAT1[1]) return rollerBody(t);
    return after(t);
  };
})();
function blend(a: Body, b: Body, k: number): Body {
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), face: lerp(a.face, b.face, k), crouch: lerp(a.crouch ?? 0, b.crouch ?? 0, k), lean: lerp(a.lean ?? 0, b.lean ?? 0, k) };
}
const PAINTERS = [painterA, painterB];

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
  const pole = useRef<THREE.Mesh>(null);
  const grip = useMemo(() => ({ end: new THREE.Vector3(), hands: [new THREE.Vector3(), new THREE.Vector3()] as [THREE.Vector3, THREE.Vector3], knife: new THREE.Vector3(), mid: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), []);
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
      // the second coat goes on right → left, so its mask is drawn mirrored
      const t2 = masks.current.coat2.tex;
      t2.wrapS = THREE.RepeatWrapping;
      t2.repeat.x = -1;
      t2.offset.x = 1;
      t2.needsUpdate = true;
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
      const [x, y] = rollerXY(t);
      ro.position.set(x, y, FRONT + 0.06);
      ro.rotation.z = Math.sin(e * 3) * 0.05;
      sleeve.current?.color.copy(phase.c);
      // the extension pole, from the roller's handle down to the painter's hands
      const pl = pole.current;
      if (pl) {
        pl.visible = ro.visible;
        if (ro.visible) {
          const who = ROLLER_BY[coatAt(t).k];
          const end = gripOn(ro, [0.14, -0.38, 0.16], grip.end);
          if (end) {
            const [low] = poleHands(t, PAINTERS[who](t), grip.hands, end);
            grip.mid.subVectors(low, end);
            const len = grip.mid.length() + 0.12;
            pl.position.copy(end).addScaledVector(grip.mid, (len / 2) / (len - 0.12));
            pl.scale.set(1, len, 1);
            pl.quaternion.setFromUnitVectors(grip.up, grip.mid.normalize());
          }
        }
      }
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

      {/* extension pole (placed every frame between the roller and the painter's hands) */}
      <mesh ref={pole} visible={false} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 1, 8]} />
        <meshStandardMaterial color="#8a5a36" roughness={0.6} />
      </mesh>

      {/* the painters */}
      {PAINTERS.map((body, who) => (
        <Worker
          key={who}
          clockRef={clockRef}
          body={body}
          outfit="painter"
          grips={(t) => {
            if (who === 1 && t > PUTTY[0] - 0.1 && t < PUTTY[1] + 0.1) return { r: gripOn(knife.current, [0.11, -0.03, 0.01], grip.knife) };
            if (rolling(t) && ROLLER_BY[coatAt(t).k] === who && roller.current?.visible) {
              const end = gripOn(roller.current, [0.14, -0.38, 0.16], grip.end);
              if (!end) return {};
              const [low, high] = poleHands(t, body(t), grip.hands, end);
              return { r: low, l: high };
            }
            return {};
          }}
        />
      ))}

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

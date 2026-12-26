"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { backOut, lerp, span, timeline, type Clock, type V3 } from "./config";
import { brickTexture, cementTexture, dissolveMaterial, labelTexture, plasterTexture, type Dissolve } from "./materials";
import Worker, { gripOn, path, type Body } from "./Worker";

/*
 * Masonry — a brick wall built the way a mason builds it:
 *   1 Mark out   the plinth turns from blueprint to concrete; line posts go up, the string is pulled, the level checks the base
 *   2 Lay        bricks go down course by course on mortar, joints staggered; the string moves up a course at a time
 *   3 Check      spirit level on the top course, plumb line down the end
 *   4 Finish     plaster goes on with the trowel, turning the wall from brick to smooth finish
 * Real sizes, in metres: Indian clay brick 230 × 110 × 75 mm, 10 mm joints.
 * Two masons do the work from behind the wall — each with his own trowel, laying his half of every course —
 * then one holds the level while the other drops the plumb line, walks round and plasters the face.
 */

const { starts, durations } = timeline("masonry");
const S = starts;
const D3 = durations[3];
const LAY = [S[1] + 0.1, S[1] + durations[1] - 0.25] as const;
const PLASTER = [S[3] + 0.2, S[3] + 2.1] as const;

const B = { l: 0.23, h: 0.075, w: 0.11, j: 0.01 };
const PITCH_X = B.l + B.j;
const PITCH_Y = B.h + B.j;
const COLS = 9;
const COURSES = 9;
const WALL_L = COLS * PITCH_X - B.j; // 2.15
const WALL_H = COURSES * PITCH_Y; // 0.765
const X0 = -WALL_L / 2;
const FRONT = B.w / 2;

/** every brick, in the order the mason lays them: course by course, left to right; half bricks at the ends of odd courses */
type Brick = { x: number; y: number; len: number; course: number };
const BRICKS: Brick[] = (() => {
  const out: Brick[] = [];
  for (let c = 0; c < COURSES; c++) {
    const y = B.j + c * PITCH_Y + B.h / 2;
    if (c % 2 === 0) {
      for (let i = 0; i < COLS; i++) out.push({ x: X0 + i * PITCH_X + B.l / 2, y, len: B.l, course: c });
    } else {
      const half = (B.l - B.j) / 2;
      out.push({ x: X0 + half / 2, y, len: half, course: c });
      for (let i = 0; i < COLS - 1; i++) out.push({ x: X0 + half + B.j + i * PITCH_X + B.l / 2, y, len: B.l, course: c });
      out.push({ x: -X0 - half / 2, y, len: half, course: c });
    }
  }
  return out;
})();
const N = BRICKS.length;
/** when brick i is laid */
const layAt = (i: number) => LAY[0] + (i / N) * (LAY[1] - LAY[0]);
/** how many courses are done at time t (fractional) */
const coursesAt = (t: number) => {
  let done = 0;
  for (let i = 0; i < N; i++) if (t >= layAt(i) + 0.08) done = BRICKS[i].course + (i === N - 1 || BRICKS[i + 1].course !== BRICKS[i].course ? 1 : 0.5);
  return done;
};

/** which mason lays brick i: 0 = left half, 1 = right half */
const sideOf = (b: Brick) => (b.x < 0 ? 0 : 1);
/** the brick each mason is working on at time t (his most recent one, or his first) */
const FIRST = [BRICKS.findIndex((b) => sideOf(b) === 0), BRICKS.findIndex((b) => sideOf(b) === 1)];
function brickFor(side: number, t: number) {
  const i = Math.min(N - 1, Math.max(0, Math.floor(((t - LAY[0]) / (LAY[1] - LAY[0])) * N)));
  for (let j = i; j >= 0; j--) if (sideOf(BRICKS[j]) === side) return j;
  return FIRST[side];
}
/** where each mason's trowel is while laying (on the back edge of his brick), without the little tap */
const layTrowel = (side: number, t: number): V3 => {
  const b = BRICKS[brickFor(side, t)];
  return [b.x + (side === 0 ? 0.08 : -0.08), b.y + 0.12, -0.04];
};
/** plaster goes on from the right end to the left */
const plasterX = (t: number) => lerp(-X0, X0, span(t, PLASTER[0], PLASTER[1]));

/** the two masons: where they stand (pure functions of the clock) */
const BEHIND = -0.47;
const layBody = (side: number) => (t: number): Body => {
  // drift a little with the work, crouch lower for the low courses
  let sx = 0;
  for (let k = -2; k <= 2; k++) sx += layTrowel(side, t + k * 0.12)[0];
  const y = layTrowel(side, t)[1];
  const crouch = Math.min(1, Math.max(0, (0.95 - y) / 0.65));
  return { x: sx / 5 + (side === 0 ? -0.16 : 0.16), z: BEHIND, face: 0, crouch, lean: 0.3 + 0.25 * crouch };
};
const leftMason = (() => {
  const walk = path([
    { t: 0, x: -2.8, z: BEHIND, face: Math.PI / 2 },
    { t: 1.0, x: -0.62, z: BEHIND, face: 0 },
    { t: 1.4, x: -0.62, z: BEHIND, face: 0, crouch: 1, lean: 0.55 },
  ]);
  const check = path([
    { t: S[2], x: -0.5, z: BEHIND, face: 0, crouch: 0.2, lean: 0.3 },
    { t: S[2] + 0.35, x: -0.1, z: BEHIND, face: 0, crouch: 0.15, lean: 0.35 },
    { t: S[3] + 0.4, x: -0.1, z: BEHIND, face: 0, crouch: 0.15, lean: 0.35 },
    { t: S[3] + 0.8, x: -0.1, z: BEHIND, face: 0, crouch: 0, lean: 0 },
    { t: S[3] + 1.9, x: -0.1, z: BEHIND, face: 0, thumb: 0 },
    { t: S[3] + 2.2, x: -0.1, z: BEHIND, face: 0, thumb: 1 },
    { t: S[3] + 2.6, x: 0.4, z: BEHIND, face: 0, thumb: 0 },
    { t: S[3] + D3, x: 2.8, z: BEHIND, face: -Math.PI / 2 },
  ]);
  const lay = layBody(0);
  return (t: number): Body => (t < 1.9 ? walk(t) : t < S[2] ? (t < LAY[0] ? blend(walk(1.9), lay(LAY[0]), span(t, 1.9, LAY[0])) : lay(t)) : check(t));
})();
const rightMason = (() => {
  const walk = path([
    { t: 0, x: 2.8, z: BEHIND, face: -Math.PI / 2 },
    { t: 1.0, x: 0.62, z: BEHIND, face: 0 },
  ]);
  const after = path([
    { t: S[2], x: 0.55, z: BEHIND, face: 0, crouch: 0.2, lean: 0.3 },
    { t: S[2] + 0.6, x: 1.38, z: -0.05, face: -Math.PI / 2 }, // round the end of the wall to the plumb line
    { t: S[2] + 0.9, x: 1.38, z: -0.05, face: -0.6 },
    { t: S[3], x: 1.38, z: -0.05, face: -0.6 },
    { t: PLASTER[0], x: plasterX(PLASTER[0]) - 0.12, z: 0.48, face: Math.PI, lean: 0.1 },
    ...[0.2, 0.4, 0.6, 0.8, 1].map((k) => {
      const tt = lerp(PLASTER[0], PLASTER[1], k);
      return { t: tt, x: plasterX(tt) - 0.12, z: 0.48, face: Math.PI, lean: 0.1 };
    }),
    { t: PLASTER[1] + 0.4, x: -1.45, z: 0.75, face: 0.4, lean: 0 },
    { t: S[3] + 2.2, x: -1.45, z: 0.75, face: 0.4, thumb: 1 },
    { t: S[3] + 2.6, x: -1.6, z: 0.75, face: -Math.PI / 2, thumb: 0 },
    { t: S[3] + D3, x: -2.9, z: 0.75, face: -Math.PI / 2 },
  ]);
  const lay = layBody(1);
  return (t: number): Body => (t < 1.0 ? walk(t) : t < S[2] ? (t < LAY[0] ? blend(walk(1.0), lay(LAY[0]), span(t, 1.0, LAY[0])) : lay(t)) : after(t));
})();
function blend(a: Body, b: Body, k: number): Body {
  return {
    x: lerp(a.x, b.x, k),
    z: lerp(a.z, b.z, k),
    face: lerp(a.face, b.face, k),
    crouch: lerp(a.crouch ?? 0, b.crouch ?? 0, k),
    lean: lerp(a.lean ?? 0, b.lean ?? 0, k),
  };
}

/** camera for each step: [camera position, look at] — wide stages, then phones (pulled back) */
export const MASONRY_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  // pulled back so the masons are in frame, head to boots
  wide: [
    [[2.5, 1.95, 4.0], [0, 0.6, -0.1]],
    [[-1.75, 1.7, 3.4], [0.05, 0.65, -0.1]],
    [[2.3, 1.75, 3.3], [0.35, 0.72, -0.1]],
    [[1.7, 1.45, 4.1], [-0.15, 0.72, 0]],
  ],
  tall: [
    [[3.1, 2.4, 5.4], [0, 0.65, -0.1]],
    [[-2.2, 2.1, 4.7], [0.05, 0.7, -0.1]],
    [[2.8, 2.1, 4.6], [0.35, 0.75, -0.1]],
    [[2.1, 1.75, 5.6], [-0.15, 0.75, 0]],
  ],
};

/** the "Level ✓" / "Plumb ✓" chips: where, and when they show */
export const MASONRY_CHECKS: { at: V3; from: number; to: number }[] = [
  { at: [0.05, WALL_H + 0.1, 0], from: S[2] + 0.9, to: S[3] + 0.1 },
  { at: [-X0 + 0.14, 0.32, FRONT + 0.05], from: S[2] + 1.4, to: S[3] + 0.1 },
];

/** all the parts whose blueprint → real dissolve we drive each frame */
type Fx = { plinth: Dissolve | null; plaster: Dissolve | null };

export default function Masonry({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(
    () => ({ brick: brickTexture(), cement: cementTexture(), concrete: cementTexture("#b4b1a7", 9), plaster: plasterTexture() }),
    []
  );
  const mats = useMemo(() => {
    const plinth = dissolveMaterial({ map: tex.concrete, roughness: 0.95, color: "#d6d3ca" }, new THREE.Vector3(1, 0, 0), -1.3, 1.3);
    const plaster = dissolveMaterial({ map: tex.plaster, roughness: 0.9, color: "#ffffff" }, new THREE.Vector3(-1, 0, 0), X0 - 0.03, -X0 + 0.03);
    return { plinth, plaster };
  }, [tex]);
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      mats.plinth.dispose();
      mats.plaster.dispose();
    },
    [tex, mats]
  );
  const fx = useRef<Fx>({ plinth: null, plaster: null });

  const bricks = useRef<THREE.InstancedMesh>(null);
  const mortar = useRef<THREE.Mesh>(null);
  const string = useRef<THREE.Group>(null);
  const posts = useRef<THREE.Group>(null);
  const level = useRef<THREE.Group>(null);
  const bubble = useRef<THREE.Mesh>(null);
  const plumb = useRef<THREE.Group>(null);
  const plumbLine = useRef<THREE.Group>(null);
  const trowel = useRef<THREE.Group>(null);
  const trowel2 = useRef<THREE.Group>(null);
  const grip = useMemo(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], []);
  const blueprint = useRef<THREE.Group>(null);
  const bpMats = useRef<(THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null)[]>([]);

  // a little colour variation from brick to brick, like real fired clay
  useLayoutEffect(() => {
    const m = bricks.current;
    if (!m) return;
    const c = new THREE.Color();
    let s = 3;
    for (let i = 0; i < N; i++) {
      s = (s * 9301 + 49297) % 233280;
      const r = s / 233280;
      m.setColorAt(i, c.setHSL(0.035 + r * 0.02, 0.45 + r * 0.15, 0.72 + r * 0.16));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!fx.current.plinth) fx.current = { plinth: mats.plinth.userData.dissolve as Dissolve, plaster: mats.plaster.userData.dissolve as Dissolve };
    const f = fx.current;

    // 1 · the plinth turns real, then the line posts and string go up
    if (f.plinth) f.plinth.uP.value = span(t, 0.15, 1.3);
    if (f.plaster) f.plaster.uP.value = span(t, PLASTER[0], PLASTER[1]);
    // posts go up while marking out, and come down once the wall is plastered
    const postsUp = span(t, 0.9, 1.4) * (1 - span(t, PLASTER[1] - 0.2, PLASTER[1] + 0.3));
    if (posts.current) posts.current.scale.set(1, Math.max(0.0001, postsUp), 1);

    // 2 · the bricks
    const m = bricks.current;
    if (m) {
      for (let i = 0; i < N; i++) {
        const b = BRICKS[i];
        const k = (t - layAt(i)) / 0.16;
        if (k <= 0) {
          o.scale.setScalar(0.0001);
          o.position.set(b.x, b.y, 0);
          o.rotation.set(0, 0, 0);
        } else {
          const d = backOut(k);
          o.position.set(b.x, b.y + (1 - Math.min(1, k)) * 0.16, (1 - Math.min(1, d)) * 0.05);
          o.rotation.set(0, 0, (1 - Math.min(1, k)) * 0.12);
          o.scale.set(b.len, B.h, B.w);
        }
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    const courses = coursesAt(t);
    // mortar shows in the joints as the wall rises
    if (mortar.current) {
      const h = Math.max(0.0001, (courses / COURSES) * WALL_H);
      mortar.current.scale.set(1, h, 1);
      mortar.current.position.y = h / 2;
    }
    // the string line sits one course above the work
    if (string.current) {
      const draw = span(t, 1.3, 1.9);
      const next = Math.min(COURSES, Math.floor(courses) + 1);
      string.current.position.y = B.j + next * PITCH_Y - 0.004;
      string.current.scale.x = Math.max(0.0001, draw);
      string.current.visible = t < S[2] + 0.2;
    }

    // the trowels: each mason's follows the brick he is laying; then one plasters the wall from right to left
    const tr = trowel.current;
    const tr2 = trowel2.current;
    const laying = t > LAY[0] - 0.3 && t < LAY[1] + 0.3;
    if (tr2) {
      tr2.visible = laying;
      const [x, y, z] = layTrowel(1, t);
      tr2.position.set(x, y + Math.abs(Math.sin(e * 9 + 1)) * 0.025, z);
      tr2.rotation.set(0.5, -0.4, 0.25 - Math.sin(e * 9 + 1) * 0.2);
    }
    if (tr) {
      tr.visible = laying || (t > PLASTER[0] - 0.3 && t < PLASTER[1] + 0.3);
      if (t < S[3]) {
        const [x, y, z] = layTrowel(0, t);
        tr.position.set(x, y + Math.abs(Math.sin(e * 9)) * 0.025, z);
        tr.rotation.set(0.5, 0.4, -0.25 + Math.sin(e * 9) * 0.2);
      } else {
        tr.position.set(plasterX(t) + 0.02, 0.38 + Math.sin(e * 5) * 0.22, FRONT + 0.05);
        tr.rotation.set(0, 0, Math.PI / 2 + Math.sin(e * 5) * 0.3);
      }
    }

    // 1 + 3 · the spirit level: on the plinth while marking out, on the top course while checking
    const lv = level.current;
    if (lv) {
      const onBase = span(t, 1.5, 1.9) * (1 - span(t, S[1] - 0.2, S[1] + 0.2));
      const onTop = span(t, S[2] + 0.1, S[2] + 0.6) * (1 - span(t, S[3] + 0.1, S[3] + 0.5));
      const show = Math.max(onBase, onTop);
      lv.visible = show > 0.01;
      const y = onTop > 0.01 ? WALL_H + 0.02 : 0.004;
      lv.position.set(onTop > 0.01 ? 0.05 : -0.6, y + (1 - show) * 0.4, onTop > 0.01 ? 0 : -0.1);
      lv.rotation.z = (1 - show) * 0.2;
      // the bubble wobbles, then settles in the middle
      const since = t - (onTop > 0.01 ? S[2] + 0.6 : 1.9);
      if (bubble.current) bubble.current.position.x = since > 0 ? Math.sin(since * 9) * Math.exp(-since * 3) * 0.05 : 0.05;
    }

    // 3 · plumb line down the end of the wall, swinging to rest
    const pb = plumb.current;
    if (pb) {
      const drop = span(t, S[2] + 0.5, S[2] + 1.0) * (1 - span(t, S[3] + 0.1, S[3] + 0.5));
      pb.visible = drop > 0.01;
      const since = t - (S[2] + 0.9);
      pb.rotation.z = since > 0 ? Math.sin(since * 6) * Math.exp(-since * 2.2) * 0.12 : 0;
      if (plumbLine.current) plumbLine.current.scale.y = Math.max(0.0001, drop);
    }

    // blueprint lines: draw in at the start, fade as the wall becomes real
    const bp = span(t, 0.05, 0.7) * (1 - 0.6 * span(t, LAY[0], LAY[1])) * (1 - span(t, S[3] + 0.4, PLASTER[1]));
    bpMats.current.forEach((mt) => {
      if (mt) mt.opacity = bp * (mt.userData.base ?? 1);
    });
    if (blueprint.current) blueprint.current.visible = bp > 0.01;
  });

  // ── blueprint geometry: wall outline, course lines, dimension lines ──
  const lines = useMemo(() => {
    const p: number[] = [];
    const seg = (a: V3, b: V3) => p.push(...a, ...b);
    const zF = FRONT + 0.004;
    const zB = -FRONT;
    // outline (front + back + connecting edges)
    for (const z of [zF, zB]) {
      seg([X0, 0, z], [-X0, 0, z]);
      seg([-X0, 0, z], [-X0, WALL_H, z]);
      seg([-X0, WALL_H, z], [X0, WALL_H, z]);
      seg([X0, WALL_H, z], [X0, 0, z]);
    }
    for (const x of [X0, -X0]) for (const y of [0, WALL_H]) seg([x, y, zF], [x, y, zB]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    // course lines (fainter)
    const q: number[] = [];
    for (let c = 1; c < COURSES; c++) q.push(X0, c * PITCH_Y, zF, -X0, c * PITCH_Y, zF);
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute("position", new THREE.Float32BufferAttribute(q, 3));
    // dimension lines with end ticks: length along the bottom front, height up the left
    const d: number[] = [];
    const zD = FRONT + 0.32;
    d.push(X0, 0.002, zD, -X0, 0.002, zD);
    for (const x of [X0, -X0]) d.push(x, 0.002, zD - 0.04, x, 0.002, zD + 0.04);
    const xH = X0 - 0.18;
    d.push(xH, 0, zF, xH, WALL_H, zF);
    for (const y of [0, WALL_H]) d.push(xH - 0.04, y, zF, xH + 0.04, y, zF);
    const g3 = new THREE.BufferGeometry();
    g3.setAttribute("position", new THREE.Float32BufferAttribute(d, 3));
    return { outline: g, courses: g2, dims: g3 };
  }, []);
  const labels = useMemo(() => ({ len: labelTexture(`${WALL_L.toFixed(2)} m`), h: labelTexture(`${WALL_H.toFixed(2)} m`) }), []);
  useEffect(
    () => () => {
      lines.outline.dispose();
      lines.courses.dispose();
      lines.dims.dispose();
      labels.len.dispose();
      labels.h.dispose();
    },
    [lines, labels]
  );
  // ref callback for blueprint material i (its base opacity is kept in userData)
  const bpMat = useCallback(
    (i: number, base = 1) => (el: THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null) => {
      bpMats.current[i] = el;
      if (el) el.userData.base = base;
    },
    [],
  );

  return (
    <group>
      {/* plinth beam (blueprint → concrete) */}
      <mesh position={[0, -0.12, 0]} material={mats.plinth} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.24, 0.3]} />
      </mesh>

      {/* mortar behind the bricks — it shows through the joints */}
      <mesh ref={mortar} position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[WALL_L - 0.004, 1, B.w - 0.012]} />
        <meshStandardMaterial map={tex.cement} roughness={1} color="#cfccc2" />
      </mesh>

      {/* the bricks (each instance is a unit box scaled to its brick) */}
      <instancedMesh ref={bricks} args={[undefined, undefined, N]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={tex.brick} roughness={0.85} />
      </instancedMesh>

      {/* plaster coat on the front face (brick → smooth finish) */}
      <mesh position={[0, WALL_H / 2, FRONT + 0.008]} material={mats.plaster} receiveShadow>
        <boxGeometry args={[WALL_L + 0.02, WALL_H + 0.01, 0.016]} />
      </mesh>

      {/* line posts + string line */}
      <group ref={posts}>
        {[X0 - 0.09, -X0 + 0.09].map((x) => (
          <mesh key={x} position={[x, 0.5, 0]} castShadow>
            <boxGeometry args={[0.035, 1.0, 0.035]} />
            <meshStandardMaterial color="#9a6a3c" roughness={0.8} />
          </mesh>
        ))}
      </group>
      <group position={[X0 - 0.09, 0, FRONT + 0.004]}>
        {/* the string runs from the left post; scale.x pulls it across */}
        <group ref={string} position={[0, B.j + PITCH_Y, 0]}>
          <mesh position={[(WALL_L + 0.18) / 2, 0, 0]}>
            <boxGeometry args={[WALL_L + 0.18, 0.004, 0.004]} />
            <meshBasicMaterial color="#ffcf3a" />
          </mesh>
        </group>
      </group>

      {/* spirit level */}
      <group ref={level} visible={false}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.6, 0.04, 0.03]} />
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
          <mesh key={x} position={[x, 0.043, 0.0]}>
            <boxGeometry args={[0.002, 0.014, 0.02]} />
            <meshBasicMaterial color="#173d32" />
          </mesh>
        ))}
      </group>

      {/* plumb line from a bracket at the top of the right end */}
      <group ref={plumb} position={[-X0 + 0.14, WALL_H + 0.08, FRONT + 0.05]} visible={false}>
        <mesh position={[-0.07, 0, 0]}>
          <boxGeometry args={[0.16, 0.012, 0.03]} />
          <meshStandardMaterial color="#6b6f6c" metalness={0.6} roughness={0.4} />
        </mesh>
        <group ref={plumbLine}>
          <mesh position={[0, -0.33, 0]}>
            <boxGeometry args={[0.0025, 0.66, 0.0025]} />
            <meshBasicMaterial color="#f5f2e9" />
          </mesh>
          <mesh position={[0, -0.69, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.022, 0.06, 16]} />
            <meshStandardMaterial color="#c79a3a" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* trowel */}
      <group ref={trowel} visible={false}>
        <mesh>
          <boxGeometry args={[0.13, 0.004, 0.08]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.1, 0.03, 0]} rotation-z={0.5}>
          <cylinderGeometry args={[0.012, 0.012, 0.09, 10]} />
          <meshStandardMaterial color="#8a5a36" roughness={0.6} />
        </mesh>
      </group>

      {/* the second mason's trowel */}
      <group ref={trowel2} visible={false}>
        <mesh>
          <boxGeometry args={[0.13, 0.004, 0.08]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[-0.1, 0.03, 0]} rotation-z={-0.5}>
          <cylinderGeometry args={[0.012, 0.012, 0.09, 10]} />
          <meshStandardMaterial color="#8a5a36" roughness={0.6} />
        </mesh>
      </group>

      {/* the masons */}
      <Worker
        clockRef={clockRef}
        body={leftMason}
        grips={(t) => {
          const lv = level.current;
          if (lv?.visible) return { r: gripOn(lv, [-0.22, 0.04, 0], grip[0]), l: gripOn(lv, [0.22, 0.04, 0], grip[1]) };
          if (t > LAY[0] - 0.2 && t < LAY[1] + 0.2) {
            const b = BRICKS[brickFor(0, t)];
            return { l: gripOn(trowel.current, [0.12, 0.05, 0], grip[0]), r: grip[1].set(b.x - 0.03, b.y + 0.045, -0.02) };
          }
          return {};
        }}
      />
      <Worker
        clockRef={clockRef}
        body={rightMason}
        grips={(t) => {
          if (t > LAY[0] - 0.2 && t < LAY[1] + 0.2) {
            const b = BRICKS[brickFor(1, t)];
            return { r: gripOn(trowel2.current, [-0.12, 0.05, 0], grip[2]), l: grip[3].set(b.x + 0.03, b.y + 0.045, -0.02) };
          }
          const pl = plumb.current;
          if (pl?.visible && t < S[3] + 0.1) return { r: gripOn(pl, [-0.1, 0.01, 0], grip[2]) };
          if (t > PLASTER[0] - 0.2 && t < PLASTER[1] + 0.2) return { r: gripOn(trowel.current, [0.12, 0.05, 0], grip[2]) };
          return {};
        }}
      />

      {/* mortar pan (chatti) + brick stack beside the work */}
      <group position={[-1.75, 0, 0.55]}>
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.17, 0.12, 28, 1, true]} />
          <meshStandardMaterial color="#3b3d3a" metalness={0.5} roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.235, 28]} />
          <meshStandardMaterial map={tex.cement} color="#bdb9ae" roughness={1} />
        </mesh>
      </group>
      <group position={[1.75, 0, 0.55]} rotation-y={-0.3}>
        {Array.from({ length: 4 }, (_, row) =>
          [-0.12, 0.12].map((x) => (
            <mesh key={`${row}${x}`} position={[row % 2 ? 0 : x, B.h / 2 + row * B.h, row % 2 ? x : 0]} rotation-y={row % 2 ? Math.PI / 2 : 0} castShadow receiveShadow>
              <boxGeometry args={[B.l, B.h, B.w]} />
              <meshStandardMaterial map={tex.brick} roughness={0.85} />
            </mesh>
          ))
        )}
      </group>

      {/* blueprint */}
      <group ref={blueprint}>
        <lineSegments geometry={lines.outline}>
          <lineBasicMaterial ref={bpMat(0)} color="#7fe3ff" transparent depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={lines.courses}>
          <lineBasicMaterial ref={bpMat(1, 0.45)} color="#7fe3ff" transparent depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={lines.dims}>
          <lineBasicMaterial ref={bpMat(2, 0.9)} color="#a9ecff" transparent depthWrite={false} />
        </lineSegments>
        <mesh position={[0, 0.003, FRONT + 0.42]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial ref={bpMat(3)} map={labels.len} transparent depthWrite={false} />
        </mesh>
        <mesh position={[X0 - 0.34, WALL_H / 2, FRONT + 0.004]} rotation-z={Math.PI / 2}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial ref={bpMat(4)} map={labels.h} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

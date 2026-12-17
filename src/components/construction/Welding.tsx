"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, labelTexture, type Dissolve } from "./materials";
import Worker, { gripOn, path, type Body } from "./Worker";

/*
 * Welding — a steel gate fabricated on trestles:
 *   1 Measure  steel pieces appear from the blueprint, the tape runs along the frame, the grinder cuts a bar to size
 *   2 Weld     every joint welded: arc flash, sparks flying, a glowing bead that cools to grey
 *   3 Grind    the grinder smooths the welds (a long stream of sparks)
 *   4 Prime    red-oxide primer, then the finish coat — and the gate is stood up, ready to fit
 * Everything is worked out from the clock alone, so dragging the build handle backwards replays it exactly.
 * Two welders on either side of the trestles: the one at the back measures, cuts and welds the back two rows of joints;
 * the one at the front welds and grinds the front row. They prime and paint a half each, then stand the gate up together.
 */

const { starts: S, durations: D } = timeline("welding");
const WELD = [S[1] + 0.15, S[1] + D[1] - 0.2] as const;
const GRIND = [S[2] + 0.15, S[2] + D[2] - 0.15] as const;
const PRIMER = [S[3] + 0.05, S[3] + 1.0] as const;
const PAINT = [S[3] + 0.9, S[3] + 1.9] as const;
const STAND = [S[3] + 2.0, S[3] + 2.9] as const;

// the gate (local, standing in the XY plane; it lies face-up on the trestles while being made)
const GW = 1.6;
const GH = 1.0;
const T = 0.04; // square tube
const B = 0.022; // infill bars
const BARS = 5;
const LIE_Y = 0.8; // trestle height
const TOP_Y = LIE_Y + T / 2; // top face while lying

type Piece = { x: number; y: number; w: number; h: number; d: number };
const PIECES: Piece[] = [
  { x: 0, y: GH / 2 - T / 2, w: GW, h: T, d: T },
  { x: 0, y: -GH / 2 + T / 2, w: GW, h: T, d: T },
  { x: -GW / 2 + T / 2, y: 0, w: T, h: GH - 2 * T, d: T },
  { x: GW / 2 - T / 2, y: 0, w: T, h: GH - 2 * T, d: T },
  { x: 0, y: 0, w: GW - 2 * T, h: T * 0.8, d: T * 0.8 },
  ...Array.from({ length: BARS }, (_, i) => ({ x: -GW / 2 + T + ((i + 1) * (GW - 2 * T)) / (BARS + 1), y: 0, w: B, h: GH - 2 * T, d: B })),
];

/** joints in welding order (local x, y) → world, while the gate lies flat */
const JOINTS_LOCAL: [number, number][] = [
  [-GW / 2 + T / 2, GH / 2 - T / 2],
  [GW / 2 - T / 2, GH / 2 - T / 2],
  [GW / 2 - T / 2, -GH / 2 + T / 2],
  [-GW / 2 + T / 2, -GH / 2 + T / 2],
  [-GW / 2 + T, 0],
  [GW / 2 - T, 0],
  ...PIECES.slice(5).flatMap((p) => [
    [p.x, GH / 2 - T] as [number, number],
    [p.x, 0] as [number, number],
    [p.x, -GH / 2 + T] as [number, number],
  ]),
];
const ALL: V3[] = JOINTS_LOCAL.map(([x, y]) => [x, TOP_Y + 0.004, -y]);
/** who welds a joint: 0 = the welder at the back (back + middle rows), 1 = the welder at the front (front row) */
const ownerOf = (p: V3): number => (p[2] > 0.2 ? 1 : 0);
const BACK_ROW = ALL.filter((p) => ownerOf(p) === 0).sort((a, b) => a[0] - b[0] || a[2] - b[2]);
const FRONT_ROW = ALL.filter((p) => ownerOf(p) === 1).sort((a, b) => a[0] - b[0]);
/** welding order: two back joints, then one front joint — both men working left to right at once */
const JOINTS: V3[] = (() => {
  const out: V3[] = [];
  let a = 0;
  let b = 0;
  while (a < BACK_ROW.length || b < FRONT_ROW.length) {
    if (a < BACK_ROW.length) out.push(BACK_ROW[a++]);
    if (a < BACK_ROW.length) out.push(BACK_ROW[a++]);
    if (b < FRONT_ROW.length) out.push(FRONT_ROW[b++]);
  }
  return out;
})();
const OWNER = JOINTS.map(ownerOf);
const NJ = JOINTS.length;
const weldAt = (i: number) => WELD[0] + (i / NJ) * (WELD[1] - WELD[0]);
/** the grinder (front welder) smooths the front row, left to right */
const GRINDS = FRONT_ROW.slice(0, 6).map((p) => JOINTS.indexOf(p));
const grindAt = (k: number) => GRIND[0] + (k / GRINDS.length) * (GRIND[1] - GRIND[0]);
const CUT_AT = 1.55;
const CUT: V3 = [GW / 2 + 0.02, TOP_Y, -(GH / 2 - T / 2)];

/* ── sparks: a fixed pool, each spark belongs to one burst; position is a pure function of time ── */
type Burst = { at: V3; t0: number; dur: number; kind: "weld" | "grind" };
const BURSTS: Burst[] = [
  { at: CUT, t0: CUT_AT, dur: 0.55, kind: "grind" },
  ...JOINTS.map((at, i) => ({ at, t0: weldAt(i), dur: 0.12, kind: "weld" as const })),
  ...GRINDS.map((j, k) => ({ at: JOINTS[j], t0: grindAt(k), dur: (GRIND[1] - GRIND[0]) / GRINDS.length - 0.08, kind: "grind" as const })),
];
type Spark = { b: number; delay: number; life: number; v: V3 };
const SPARKS: Spark[] = (() => {
  let s = 11;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  const out: Spark[] = [];
  BURSTS.forEach((b, bi) => {
    const n = b.kind === "weld" ? 12 : 34;
    for (let k = 0; k < n; k++) {
      const delay = rnd() * b.dur;
      if (b.kind === "weld") {
        const a = rnd() * Math.PI * 2;
        const up = 0.6 + rnd() * 1.4;
        const out_ = 0.6 + rnd() * 1.3;
        out.push({ b: bi, delay, life: 0.35 + rnd() * 0.45, v: [Math.cos(a) * out_, up, Math.sin(a) * out_] });
      } else {
        // grinder: a fan of sparks thrown off one side of the disc
        const a = -0.5 + rnd() * 1.0;
        const sp = 2.4 + rnd() * 2.2;
        out.push({ b: bi, delay, life: 0.3 + rnd() * 0.4, v: [Math.cos(a) * sp, 0.4 + rnd() * 1.1, Math.sin(a) * sp * 0.5 + 0.6] });
      }
    }
  });
  return out;
})();
const G = 9.8;

/* ── the two welders ── */
/** the joint each welder is on at time t (his latest one, or his first) */
function jointFor(who: number, t: number) {
  const i = Math.min(NJ - 1, Math.max(0, Math.floor(((t - WELD[0]) / (WELD[1] - WELD[0])) * NJ)));
  for (let j = i; j >= 0; j--) if (OWNER[j] === who) return j;
  return OWNER.indexOf(who);
}
const grindIndex = (t: number) => Math.min(GRINDS.length - 1, Math.max(0, Math.floor(((t - GRIND[0]) / (GRIND[1] - GRIND[0])) * GRINDS.length)));
/** primer, then the finish coat: the brushes move left → right with the colour */
const brushX = (t: number) => (t < PAINT[0] ? lerp(-GW / 2, GW / 2, span(t, PRIMER[0], PRIMER[1])) : lerp(-GW / 2, GW / 2, span(t, PAINT[0], PAINT[1])));
const BRUSHING = [PRIMER[0] - 0.1, PAINT[1] + 0.1] as const;
const SIDE_Z = [-0.82, 0.88];
const SIDE_FACE = [0, Math.PI];
const smoothX = (f: (t: number) => number, t: number) => {
  let s = 0;
  for (let k = -2; k <= 2; k++) s += f(t + k * 0.12);
  return s / 5;
};
const tapeEnd = (t: number) => -GW / 2 + GW * span(t, 0.9, 1.5);

function welderBody(who: number) {
  const z = SIDE_Z[who];
  const face = SIDE_FACE[who];
  const work = (x: number, lean = 0.42): Body => ({ x, z, face, lean, crouch: 0.12 });
  const intro = who === 0
    ? path([
        { t: 0, x: -2.6, z, face: Math.PI / 2 },
        { t: 0.85, x: -GW / 2 - 0.05, z, face, lean: 0.3 },
        { t: 0.9, x: -GW / 2 - 0.05, z, face, lean: 0.3 },
        { t: 1.5, x: GW / 2 - 0.1, z, face, lean: 0.3 }, // pulling the tape along the back bar
        { t: 1.7, x: CUT[0] - 0.12, z, face, lean: 0.4 },
        { t: CUT_AT + 0.75, x: CUT[0] - 0.12, z, face, lean: 0.4 },
      ])
    : path([
        { t: 0, x: 2.6, z, face: -Math.PI / 2 },
        { t: 1.0, x: 0.35, z, face, lean: 0.35 },
        { t: S[1], x: 0.35, z, face, lean: 0.35 },
      ]);
  const weldX = (t: number) => JOINTS[jointFor(who, t)][0];
  const lift = path([
    { t: STAND[0] - 0.45, x: who === 0 ? 1.08 : -1.08, z: -0.15, face: who === 0 ? -Math.PI / 2 : Math.PI / 2, lean: 0.25, crouch: 0.2 },
    { t: STAND[0] + 0.3, x: who === 0 ? 1.08 : -1.08, z: 0.35, face: who === 0 ? -Math.PI / 2 : Math.PI / 2, lean: 0.15 },
    { t: STAND[1], x: who === 0 ? 1.1 : -1.1, z: 0.95, face: who === 0 ? -Math.PI / 2 : Math.PI / 2 },
    { t: STAND[1] + 0.25, x: who === 0 ? 1.15 : -1.15, z: 1.05, face: who === 0 ? -0.7 : 0.7, thumb: 1 },
    { t: S[3] + D[3], x: who === 0 ? 1.15 : -1.15, z: 1.05, face: who === 0 ? -0.7 : 0.7, thumb: 1 },
  ]);
  return (t: number): Body => {
    if (t < S[1] - 0.15) return intro(t);
    if (t < WELD[0]) return work(lerp(intro(S[1] - 0.15).x, smoothX(weldX, WELD[0]), span(t, S[1] - 0.15, WELD[0])));
    if (t < GRIND[0] - 0.1) return work(smoothX(weldX, Math.min(t, WELD[1])));
    if (t < GRIND[1] + 0.1) {
      if (who === 1) return work(smoothX((tt) => JOINTS[GRINDS[grindIndex(tt)]][0], t) + 0.12);
      return work(-0.15, 0.35);
    }
    if (t < BRUSHING[0]) return work(lerp(who === 1 ? JOINTS[GRINDS[GRINDS.length - 1]][0] : -0.15, -GW / 2 + 0.1, span(t, GRIND[1] + 0.1, BRUSHING[0])));
    if (t < BRUSHING[1]) return work(smoothX(brushX, t) + (who === 0 ? -0.08 : 0.08), 0.45);
    if (t < STAND[0] - 0.45) {
      const from = work(GW / 2, 0.3);
      const to = lift(STAND[0] - 0.45);
      const k = span(t, BRUSHING[1], STAND[0] - 0.45);
      return { x: lerp(from.x, to.x, k), z: lerp(from.z, to.z, k), face: lerp(face, to.face, k), lean: lerp(0.3, 0.25, k), crouch: 0.2 * k };
    }
    return lift(t);
  };
}
const WELDERS = [welderBody(0), welderBody(1)];

export const WELDING_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  // high side angles, so both welders and the gate between them stay in view
  wide: [
    [[2.4, 2.5, 3.1], [0.1, 0.75, -0.1]],
    [[2.75, 2.45, 1.25], [-0.15, 0.78, 0.0]],
    [[-2.75, 2.4, 1.45], [0.15, 0.78, 0.1]],
    [[2.1, 1.75, 4.3], [0, 0.75, 0.55]],
  ],
  tall: [
    [[3.0, 3.2, 4.1], [0.1, 0.75, -0.1]],
    [[3.6, 3.1, 1.7], [-0.15, 0.78, 0.0]],
    [[-3.6, 3.0, 1.9], [0.15, 0.78, 0.1]],
    [[2.6, 2.1, 5.7], [0, 0.75, 0.55]],
  ],
};

export const WELDING_CHECKS: { at: V3; from: number; to: number }[] = [
  { at: [0, TOP_Y + 0.06, -(GH / 2)], from: 2.0, to: S[1] + 0.3 },
  { at: [JOINTS[0][0], TOP_Y + 0.06, JOINTS[0][2]], from: WELD[1] - 0.1, to: S[2] + 0.6 },
];

export default function Welding({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(() => ({ floor: cementTexture("#8e8b84", 41), w: labelTexture(`${GW.toFixed(1)} m`), h: labelTexture(`${GH.toFixed(1)} m`) }), []);
  const mats = useMemo(
    () => ({
      steel: PIECES.map(() =>
        dissolveMaterial({ color: "#7f8588", metalness: 0.75, roughness: 0.42 }, new THREE.Vector3(1, 0, 0.3), -GW / 2 - 0.1, GW / 2 + 0.1)
      ),
      primer: dissolveMaterial({ color: "#8a3b28", roughness: 0.75, metalness: 0.1 }, new THREE.Vector3(1, 0, 0), -GW / 2, GW / 2),
      paint: dissolveMaterial({ color: "#173d32", roughness: 0.28, metalness: 0.3 }, new THREE.Vector3(1, 0, 0), -GW / 2, GW / 2),
      floor: dissolveMaterial({ map: tex.floor, roughness: 0.95 }, new THREE.Vector3(1, 0, 0.5), -2, 2),
    }),
    [tex]
  );
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      [...mats.steel, mats.primer, mats.paint, mats.floor].forEach((m) => m.dispose());
    },
    [tex, mats]
  );
  const fx = useRef<{ steel: Dissolve[]; primer: Dissolve; paint: Dissolve; floor: Dissolve } | null>(null);

  const pivot = useRef<THREE.Group>(null);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const hot = useRef<THREE.InstancedMesh>(null);
  const torch = useRef<THREE.Group>(null);
  const torch2 = useRef<THREE.Group>(null);
  const brushes = useRef<(THREE.Group | null)[]>([]);
  const grip = useMemo(() => [0, 1, 2, 3].map(() => new THREE.Vector3()), []);
  const grinder = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Mesh>(null);
  const arc = useRef<THREE.PointLight>(null);
  const glare = useRef<THREE.Sprite>(null);
  const tape = useRef<THREE.Group>(null);
  const tapeCase = useRef<THREE.Mesh>(null);
  const blueprint = useRef<THREE.Group>(null);
  const bpMats = useRef<(THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null)[]>([]);
  const glareTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(200,230,255,0.6)");
    grd.addColorStop(1, "rgba(120,170,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => glareTex.dispose(), [glareTex]);

  // scratch objects (made on the first frame)
  const tmp = useRef<{ o: THREE.Object3D; c: THREE.Color; up: THREE.Vector3; d: THREE.Vector3 } | null>(null);

  useLayoutEffect(() => {
    const b = beads.current;
    const h = hot.current;
    if (!b || !h) return;
    const o = new THREE.Object3D();
    o.scale.setScalar(0.0001);
    o.updateMatrix();
    for (let i = 0; i < NJ; i++) {
      b.setMatrixAt(i, o.matrix);
      h.setMatrixAt(i, o.matrix);
    }
  }, []);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!tmp.current) tmp.current = { o: new THREE.Object3D(), c: new THREE.Color(), up: new THREE.Vector3(0, 1, 0), d: new THREE.Vector3() };
    const { o, c, up, d } = tmp.current;
    if (!fx.current)
      fx.current = {
        steel: mats.steel.map((m) => m.userData.dissolve as Dissolve),
        primer: mats.primer.userData.dissolve as Dissolve,
        paint: mats.paint.userData.dissolve as Dissolve,
        floor: mats.floor.userData.dissolve as Dissolve,
      };
    const f = fx.current;
    f.floor.uP.value = span(t, 0.05, 0.7);
    f.steel.forEach((s, i) => (s.uP.value = span(t, 0.35 + i * 0.12, 0.85 + i * 0.12)));
    f.primer.uP.value = span(t, PRIMER[0], PRIMER[1]);
    f.paint.uP.value = span(t, PAINT[0], PAINT[1]);

    // 4 · stand the finished gate up
    const st = span(t, STAND[0], STAND[1]);
    const pv = pivot.current;
    if (pv) {
      pv.rotation.x = -Math.PI / 2 * (1 - st);
      // it pivots up on its front edge and is set down standing, in front of the trestles
      pv.position.set(0, lerp(TOP_Y - T / 2, 0.0, span(st, 0.3, 1)), lerp(GH / 2, 1.0, st));
    }

    // 1 · the tape measure runs along the top bar
    const tp = tape.current;
    if (tp) {
      const k = span(t, 0.9, 1.5) * (1 - span(t, S[1] - 0.3, S[1]));
      tp.visible = k > 0.01;
      tp.scale.x = Math.max(0.0001, k);
    }
    if (tapeCase.current) tapeCase.current.visible = t > 0.7 && t < S[1];

    // weld beads: glowing hot, cooling to grey; flattened once ground
    const bm = beads.current;
    const hm = hot.current;
    if (bm && hm && st < 0.001) {
      for (let i = 0; i < NJ; i++) {
        const age = t - weldAt(i);
        const [x, y, z] = JOINTS[i];
        if (age < 0) {
          o.scale.setScalar(0.0001);
        } else {
          const g = GRINDS.indexOf(i);
          const ground = g >= 0 ? span(t, grindAt(g) + 0.1, grindAt(g) + 0.35) : 0;
          o.position.set(x, y, z);
          o.rotation.set(0, 0, 0);
          o.scale.set(0.026, 0.012 * (1 - ground * 0.75) * Math.min(1, age / 0.1), 0.026);
        }
        o.updateMatrix();
        bm.setMatrixAt(i, o.matrix);
        const heat = age < 0 ? 0 : Math.exp(-age * 2.2);
        o.scale.multiplyScalar(1.15);
        o.updateMatrix();
        hm.setMatrixAt(i, o.matrix);
        hm.setColorAt(i, c.setRGB(1.0 * heat, 0.45 * heat, 0.12 * heat));
      }
      bm.instanceMatrix.needsUpdate = true;
      hm.instanceMatrix.needsUpdate = true;
      if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
    }
    if (bm) bm.visible = st < 0.001 && t < PRIMER[1];
    if (hm) hm.visible = st < 0.001;

    // sparks
    const sm = sparks.current;
    if (sm) {
      SPARKS.forEach((s, i) => {
        const b = BURSTS[s.b];
        const age = t - (b.t0 + s.delay);
        if (age < 0 || age > s.life) {
          o.scale.setScalar(0.0001);
          o.position.set(0, -5, 0);
          o.updateMatrix();
          sm.setMatrixAt(i, o.matrix);
          return;
        }
        const [vx, vy, vz] = s.v;
        let y = b.at[1] + vy * age - 0.5 * G * age * age;
        const fall = vy - G * age;
        if (y < 0.002) y = 0.002;
        o.position.set(b.at[0] + vx * age, y, b.at[2] + vz * age);
        d.set(vx, fall, vz);
        const sp = d.length();
        o.quaternion.setFromUnitVectors(up, d.normalize());
        const fade = 1 - age / s.life;
        o.scale.set(0.006, Math.min(0.09, sp * 0.022), 0.006);
        o.updateMatrix();
        sm.setMatrixAt(i, o.matrix);
        // white-yellow when fresh, cooling to orange-red
        sm.setColorAt(i, c.setRGB(1, 0.55 + 0.45 * fade * fade, 0.15 + 0.6 * fade * fade).multiplyScalar(0.4 + fade));
      });
      sm.instanceMatrix.needsUpdate = true;
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    }

    // 2 · each welder's torch follows his joints; the arc flickers blue-white on whichever is welding
    let arcOn = 0;
    let lit: THREE.Group | null = null;
    [torch.current, torch2.current].forEach((tr, who) => {
      if (!tr) return;
      tr.visible = t > WELD[0] - 0.25 && t < WELD[1] + 0.25;
      const i = jointFor(who, t);
      const [x, y, z] = JOINTS[i];
      const age = t - weldAt(i);
      const on = tr.visible && age >= 0 && age < 0.12 ? 1 : 0;
      tr.position.set(x + (who === 0 ? 0.02 : -0.02), y + 0.03 + (on ? 0 : 0.03), z + (who === 0 ? 0.02 : -0.02));
      tr.rotation.set(who === 0 ? 0.6 : -0.6, who === 0 ? 0.5 : Math.PI + 0.5, 0);
      if (on) {
        arcOn = 1;
        lit = tr;
      }
    });
    const tr = lit as THREE.Group | null;
    if (arc.current) {
      arc.current.intensity = arcOn ? 3 + Math.random() * 4 : 0;
      if (tr) arc.current.position.copy(tr.position).add(d.set(0, 0.02, 0));
    }
    if (glare.current) {
      glare.current.visible = arcOn > 0;
      if (tr) glare.current.position.copy(tr.position).add(d.set(-0.02, -0.02, -0.02));
      glare.current.scale.setScalar(0.18 + Math.random() * 0.12);
    }

    // 1 + 3 · the angle grinder: cuts the bar to size, then smooths the welds
    const gr = grinder.current;
    if (gr) {
      const cutting = t > CUT_AT - 0.2 && t < CUT_AT + 0.75;
      const grinding = t > GRIND[0] - 0.2 && t < GRIND[1] + 0.2;
      gr.visible = cutting || grinding;
      if (cutting) {
        gr.position.set(CUT[0] + 0.02, CUT[1] + 0.06, CUT[2]);
        gr.rotation.set(0, 0, Math.PI / 2);
      } else if (grinding) {
        const [x, y, z] = JOINTS[GRINDS[grindIndex(t)]];
        gr.position.set(x + 0.05, y + 0.05 + Math.sin(e * 30) * 0.002, z + 0.03);
        gr.rotation.set(0, Math.PI + 0.4, 0.35);
      }
    }
    if (disc.current) disc.current.rotation.y = e * 60;

    // 4 · primer and paint go on with a brush each, a half of the gate per welder
    brushes.current.forEach((b, who) => {
      if (!b) return;
      b.visible = t > BRUSHING[0] && t < BRUSHING[1];
      b.position.set(brushX(t), TOP_Y + 0.03, (who === 0 ? -0.26 : 0.26) + Math.sin(e * 9 + who) * 0.17);
      b.rotation.set(who === 0 ? -0.5 : 0.5, 0, Math.sin(e * 9 + who) * 0.15);
    });

    // blueprint: drawn in, fades as the steel turns real
    const bp = span(t, 0.0, 0.4) * (1 - span(t, 1.4, S[1] + 0.3));
    bpMats.current.forEach((mt) => {
      if (mt) mt.opacity = bp * (mt.userData.base ?? 1);
    });
    if (blueprint.current) blueprint.current.visible = bp > 0.01;
  });

  // blueprint: gate outline + dimension lines, drawn flat at the gate's lying height
  const lines = useMemo(() => {
    const p: number[] = [];
    const y = TOP_Y + 0.005;
    const rect = (x0: number, z0: number, x1: number, z1: number) =>
      p.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
    rect(-GW / 2, -GH / 2, GW / 2, GH / 2);
    rect(-GW / 2 + T, -GH / 2 + T, GW / 2 - T, GH / 2 - T);
    PIECES.slice(5).forEach((b) => p.push(b.x, y, -GH / 2 + T, b.x, y, GH / 2 - T));
    p.push(-GW / 2 + T, y, 0, GW / 2 - T, y, 0);
    const zD = GH / 2 + 0.2;
    p.push(-GW / 2, y, zD, GW / 2, y, zD, -GW / 2, y, zD - 0.04, -GW / 2, y, zD + 0.04, GW / 2, y, zD - 0.04, GW / 2, y, zD + 0.04);
    const xD = GW / 2 + 0.2;
    p.push(xD, y, -GH / 2, xD, y, GH / 2, xD - 0.04, y, -GH / 2, xD + 0.04, y, -GH / 2, xD - 0.04, y, GH / 2, xD + 0.04, y, GH / 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(() => () => lines.dispose(), [lines]);
  const bpMat = (i: number, base = 1) => ({
    ref: (el: THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null) => {
      bpMats.current[i] = el;
      if (el) el.userData.base = base;
    },
  });

  const coat = (mat: THREE.Material, grow: number) =>
    PIECES.map((p, i) => (
      <mesh key={i} position={[p.x, p.y, 0]} material={mat}>
        <boxGeometry args={[p.w + grow, p.h + grow, p.d + grow]} />
      </mesh>
    ));

  return (
    <group>
      {/* workshop floor */}
      <mesh position={[0, -0.12, 0]} material={mats.floor} receiveShadow>
        <boxGeometry args={[4.2, 0.24, 3.0]} />
      </mesh>

      {/* two steel trestles */}
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, LIE_Y - 0.02, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.06, 0.04, 1.3]} />
            <meshStandardMaterial color="#3e4447" metalness={0.6} roughness={0.5} />
          </mesh>
          {[-0.55, 0.55].map((z) =>
            [-1, 1].map((s) => (
              <mesh key={`${z}${s}`} position={[s * 0.09, LIE_Y / 2 - 0.02, z]} rotation-z={s * 0.22} castShadow>
                <boxGeometry args={[0.03, LIE_Y, 0.03]} />
                <meshStandardMaterial color="#3e4447" metalness={0.6} roughness={0.5} />
              </mesh>
            ))
          )}
        </group>
      ))}

      {/* the gate: steel, then primer, then paint — pivots up to stand at the end */}
      <group ref={pivot} position={[0, TOP_Y - T / 2, GH / 2]} rotation-x={-Math.PI / 2}>
        <group position={[0, GH / 2, 0]}>
          {PIECES.map((p, i) => (
            <mesh key={i} position={[p.x, p.y, 0]} material={mats.steel[i]} castShadow receiveShadow>
              <boxGeometry args={[p.w, p.h, p.d]} />
            </mesh>
          ))}
          {coat(mats.primer, 0.003)}
          {coat(mats.paint, 0.006)}
        </group>
      </group>

      {/* weld beads + their heat glow */}
      <instancedMesh ref={beads} args={[undefined, undefined, NJ]} frustumCulled={false} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#9aa0a2" metalness={0.8} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={hot} args={[undefined, undefined, NJ]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* sparks */}
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* MIG welding torch */}
      <group ref={torch} visible={false}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.008, 0.012, 0.05, 12]} />
          <meshStandardMaterial color="#b88a4a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.02, 0.09, 0.02]} rotation={[0.5, 0, -0.4]}>
          <cylinderGeometry args={[0.014, 0.014, 0.12, 12]} />
          <meshStandardMaterial color="#1f2423" roughness={0.5} />
        </mesh>
        <mesh position={[0.07, 0.19, 0.08]} rotation={[0.5, 0, -0.4]}>
          <cylinderGeometry args={[0.02, 0.018, 0.14, 12]} />
          <meshStandardMaterial color="#c94c3c" roughness={0.5} />
        </mesh>
      </group>
      {/* the front welder's torch */}
      <group ref={torch2} visible={false}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.008, 0.012, 0.05, 12]} />
          <meshStandardMaterial color="#b88a4a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.02, 0.09, 0.02]} rotation={[0.5, 0, -0.4]}>
          <cylinderGeometry args={[0.014, 0.014, 0.12, 12]} />
          <meshStandardMaterial color="#1f2423" roughness={0.5} />
        </mesh>
        <mesh position={[0.07, 0.19, 0.08]} rotation={[0.5, 0, -0.4]}>
          <cylinderGeometry args={[0.02, 0.018, 0.14, 12]} />
          <meshStandardMaterial color="#c94c3c" roughness={0.5} />
        </mesh>
      </group>
      {/* paint brushes */}
      {[0, 1].map((who) => (
        <group
          key={who}
          ref={(g) => {
            brushes.current[who] = g;
          }}
          visible={false}
        >
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.07, 0.04, 0.015]} />
            <meshStandardMaterial color="#8a3b28" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.075, 0.025, 0.02]} />
            <meshStandardMaterial color="#c9ccce" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.012, 0.016, 0.14, 10]} />
            <meshStandardMaterial color="#c9965a" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* the welders */}
      {WELDERS.map((body, who) => (
        <Worker
          key={who}
          clockRef={clockRef}
          body={body}
          outfit="welder"
          grips={(t) => {
            const a = grip[who * 2];
            const b = grip[who * 2 + 1];
            if (who === 0 && t > 0.85 && t < 1.55) return { r: a.set(tapeEnd(t), TOP_Y + 0.01, -GH / 2 - 0.01) };
            const gr = grinder.current;
            if (gr?.visible && ((who === 0 && t < S[1]) || (who === 1 && t > GRIND[0] - 0.3)))
              return t < S[1] ? { r: gripOn(gr, [0.17, 0.03, 0], a), l: gripOn(gr, [0.04, 0.05, 0], b) } : { r: gripOn(gr, [0.17, 0.03, 0], a), l: gripOn(gr, [0.05, 0.05, 0], b) };
            if (who === 1 && t > 1.1 && t < S[1]) return { r: a.set(0.15, TOP_Y + 0.025, GH / 2 - 0.01), l: b.set(0.55, TOP_Y + 0.025, GH / 2 - 0.01) };
            const tw = who === 0 ? torch.current : torch2.current;
            if (tw?.visible) return { r: gripOn(tw, [0.07, 0.19, 0.08], a), l: gripOn(tw, [0.02, 0.09, 0.02], b) };
            if (who === 0 && t > GRIND[0] - 0.1 && t < GRIND[1] + 0.1) return { r: a.set(-0.35, TOP_Y + 0.025, -GH / 2 + 0.01), l: b.set(0.05, TOP_Y + 0.025, -GH / 2 + 0.01) };
            const br = brushes.current[who];
            if (br?.visible) return { r: gripOn(br, [0, 0.17, 0], a) };
            const pv = pivot.current;
            if (pv && t > STAND[0] - 0.4 && t < STAND[1] + 0.2) {
              const sx = who === 0 ? GW / 2 - T / 2 : -GW / 2 + T / 2;
              return { r: gripOn(pv, [sx, GH * 0.62, 0.02], a), l: gripOn(pv, [sx, GH * 0.38, 0.02], b) };
            }
            return {};
          }}
        />
      ))}

      <pointLight ref={arc} color="#cfe6ff" intensity={0} distance={2.5} decay={2} />
      <sprite ref={glare} visible={false}>
        <spriteMaterial map={glareTex} color="#e6f3ff" transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>

      {/* angle grinder: body, guard, spinning disc */}
      <group ref={grinder} visible={false}>
        <mesh position={[0.1, 0.03, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.025, 0.028, 0.18, 14]} />
          <meshStandardMaterial color="#1f6f8b" roughness={0.45} />
        </mesh>
        <mesh ref={disc} position={[0, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.004, 24]} />
          <meshStandardMaterial color="#5a5f61" metalness={0.5} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.012, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.012, 24, 1, true, 0, Math.PI]} />
          <meshStandardMaterial color="#9aa0a2" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* tape measure along the top bar */}
      <group ref={tape} position={[-GW / 2, TOP_Y + 0.003, -(GH / 2) - 0.002]} visible={false}>
        <mesh position={[GW / 2, 0, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[GW, 0.022]} />
          <meshStandardMaterial color="#f2c14e" roughness={0.4} />
        </mesh>
      </group>
      <mesh ref={tapeCase} position={[-GW / 2 - 0.06, TOP_Y + 0.02, -(GH / 2)]} castShadow>
        <boxGeometry args={[0.07, 0.07, 0.03]} />
        <meshStandardMaterial color="#e2a03f" roughness={0.5} />
      </mesh>

      {/* welding machine on the floor */}
      <group position={[-1.45, 0, 0.35]} rotation-y={0.4}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.44, 0.5]} />
          <meshStandardMaterial color="#1f6f8b" roughness={0.45} />
        </mesh>
        <mesh position={[0.162, 0.32, 0.1]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.03, 16]} />
          <meshStandardMaterial color="#1f2423" />
        </mesh>
      </group>

      {/* blueprint */}
      <group ref={blueprint}>
        <lineSegments geometry={lines}>
          <lineBasicMaterial {...bpMat(0)} color="#7fe3ff" transparent depthWrite={false} />
        </lineSegments>
        <mesh position={[0, TOP_Y + 0.006, GH / 2 + 0.3]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial {...bpMat(1)} map={tex.w} transparent depthWrite={false} />
        </mesh>
        <mesh position={[GW / 2 + 0.32, TOP_Y + 0.006, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial {...bpMat(2)} map={tex.h} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}


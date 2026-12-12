"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, type Dissolve } from "./materials";

/*
 * Demolition — an old single-storey house taken down in order:
 *   1 Secure  barricades go up; the door and window frames are taken out first
 *   2 Break   the breaker brings the roof slab and walls down from the top; chunks fall, dust rises
 *   3 Clear   the rubble is loaded into a skip
 *   4 Level   the old floor is broken out and the ground levelled — a clean plot, ready for the next plan
 * Every chunk's fall is worked out from the clock alone, so the build handle can run it backwards too.
 */

const { starts: S, durations: D } = timeline("demolition");
const BREAK = [S[1] + 0.1, S[1] + D[1] - 0.3] as const;
const CLEAR = [S[2] + 0.25, S[2] + D[2] - 0.35] as const;
const G = 9.8;

// the house
const HX = 1.2; // half width
const ZB = -0.9; // back wall
const ZF = 0.3; // front wall
const WH = 1.8; // wall height
const PL = 0.08; // plinth height
const WT = 0.18; // wall thickness
const CW = 0.17; // chunk width
const CH = 0.15; // chunk height
const ROWS = Math.round(WH / CH);

const SKIP: V3 = [2.35, 0, 0.75];

type Chunk = { home: V3; size: V3; n: V3; tb: number; v: V3; spin: V3; land: number; rest: V3; tc: number; tone: number; crumble: V3 };

/** the house as chunks: four walls (with a door and window in the front) and the roof slab */
const CHUNKS: Chunk[] = (() => {
  let s = 17;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  const raw: { home: V3; size: V3; n: V3; level: number; along: number }[] = [];
  const wall = (len: number, at: (u: number) => [number, number], n: V3, front: boolean, alongX: boolean) => {
    const cols = Math.round(len / CW);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < cols; c++) {
        const u = -len / 2 + (c + 0.5) * (len / cols);
        const v = PL + (r + 0.5) * CH;
        // openings in the front wall: door (left of centre) and window (right)
        if (front && ((u > -0.6 && u < -0.1 && v < PL + 1.3) || (u > 0.35 && u < 0.85 && v > PL + 0.6 && v < PL + 1.3))) continue;
        const [x, z] = at(u);
        const w = len / cols;
        raw.push({ home: [x, v, z], size: alongX ? [w, CH, WT] : [WT, CH, w], n, level: r / (ROWS - 1), along: (u + len / 2) / len });
      }
  };
  wall(2 * HX, (u) => [u, ZB], [0, 0, -1], false, true);
  wall(2 * HX, (u) => [u, ZF], [0, 0, 1], true, true);
  wall(ZF - ZB - WT, (u) => [-HX, (ZF + ZB) / 2 + u], [-1, 0, 0], false, false);
  wall(ZF - ZB - WT, (u) => [HX, (ZF + ZB) / 2 + u], [1, 0, 0], false, false);
  // roof slab, broken first
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 5; k++)
      raw.push({
        home: [-HX - 0.1 + (i + 0.5) * ((2 * HX + 0.2) / 9), PL + WH + 0.06, ZB - 0.1 + (k + 0.5) * ((ZF - ZB + 0.2) / 5)],
        size: [(2 * HX + 0.2) / 9, 0.12, (ZF - ZB + 0.2) / 5],
        n: [0, 1, 0],
        level: 1.1,
        along: i / 5,
      });

  const out: Chunk[] = raw.map((c) => {
    // top first, working right → left along each level
    const tb = BREAK[0] + (1.1 - c.level) / 1.1 * (BREAK[1] - BREAK[0]) * 0.92 + (1 - c.along) * 0.12 + rnd() * 0.06;
    const push = 0.35 + rnd() * 0.9;
    const v: V3 = [c.n[0] * push + (rnd() - 0.5) * 0.6, 0.2 + rnd() * 0.7, c.n[2] * push + (rnd() - 0.5) * 0.6];
    if (c.n[1] > 0) {
      v[0] = (rnd() - 0.5) * 0.8;
      v[1] = 0;
      v[2] = (rnd() - 0.5) * 0.8;
    }
    const restY = Math.min(c.size[0], c.size[1], c.size[2]) / 2 + rnd() * 0.05;
    const dy = c.home[1] - restY;
    const land = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * dy)) / G;
    const rest: V3 = [c.home[0] + v[0] * land * 1.15, restY, c.home[2] + v[2] * land * 1.15];
    // broken pieces are irregular: each shrinks a little differently once it breaks off
    const crumble: V3 = [0.6 + rnd() * 0.4, 0.6 + rnd() * 0.4, 0.6 + rnd() * 0.4];
    return { home: c.home, size: c.size, n: c.n, tb, v, spin: [(rnd() - 0.5) * 8, (rnd() - 0.5) * 6, (rnd() - 0.5) * 8], land, rest, tc: 0, tone: rnd(), crumble };
  });
  // loading order for the skip: nearest first
  const order = out.map((c, i) => ({ i, d: Math.hypot(c.rest[0] - SKIP[0], c.rest[2] - SKIP[2]) + rnd() * 0.3 })).sort((a, b) => a.d - b.d);
  order.forEach((o, rank) => (out[o.i].tc = CLEAR[0] + (rank / out.length) * (CLEAR[1] - CLEAR[0])));
  return out;
})();
const N = CHUNKS.length;
/** the chunk the breaker is working on at each moment (sorted by break time) */
const BY_BREAK = CHUNKS.map((c, i) => ({ i, tb: c.tb })).sort((a, b) => a.tb - b.tb);

/** dust: a puff where every third chunk lands, plus one at the breaker head as each level goes */
const PUFFS: { at: V3; t0: number; size: number }[] = CHUNKS.filter((_, i) => i % 5 === 0).map((c) => ({
  at: [c.rest[0], 0.05, c.rest[2]],
  t0: c.tb + c.land,
  size: 0.35 + (c.size[0] + c.size[2]) * 0.6,
}));
const NP = PUFFS.length;

export const DEMOLITION_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  wide: [
    [[2.7, 2.2, 3.7], [0, 0.75, -0.3]],
    [[3.1, 2.0, 3.2], [0, 0.8, -0.3]],
    [[2.9, 2.5, 3.6], [0.6, 0.25, 0]],
    [[1.5, 2.8, 4.1], [0, 0.15, -0.2]],
  ],
  tall: [
    [[3.4, 2.9, 4.9], [0, 0.75, -0.3]],
    [[3.9, 2.6, 4.3], [0, 0.8, -0.3]],
    [[3.6, 3.2, 4.7], [0.6, 0.25, 0]],
    [[1.9, 3.6, 5.3], [0, 0.15, -0.2]],
  ],
};
export const DEMOLITION_CHECKS: { at: V3; from: number; to: number }[] = [];

/** a stretched cylinder between two points (for the excavator arm) */
function between(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, tmp: THREE.Vector3) {
  tmp.subVectors(b, a);
  const len = tmp.length();
  o.position.copy(a).addScaledVector(tmp, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
  o.scale.set(1, len, 1);
}

function stripeTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 16;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 16);
  g.fillStyle = "#d8342a";
  for (let x = -16; x < 140; x += 16) {
    g.beginPath();
    g.moveTo(x, 16);
    g.lineTo(x + 8, 0);
    g.lineTo(x + 16, 0);
    g.lineTo(x + 8, 16);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
function dustTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.5, "rgba(255,255,255,0.55)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Demolition({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(() => ({ plaster: cementTexture("#f2ede2", 54), earth: cementTexture("#8a6a4a", 51), floor: cementTexture("#a39e93", 52), fresh: cementTexture("#9a7652", 53), tape: stripeTexture(), dust: dustTexture() }), []);
  const mats = useMemo(() => {
    const dust = new THREE.MeshBasicMaterial({ map: tex.dust, color: "#cdbfa6", transparent: true, depthWrite: false });
    dust.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aAlpha;\nvarying float vAlpha;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlpha = aAlpha;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vAlpha;").replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\ndiffuseColor.a *= vAlpha;");
    };
    return {
      floor: dissolveMaterial({ map: tex.floor, roughness: 0.95 }, new THREE.Vector3(-1, 0, 0), -HX - 0.2, HX + 0.2),
      fresh: dissolveMaterial({ map: tex.fresh, roughness: 1 }, new THREE.Vector3(1, 0, 0.4), -2.2, 2.2),
      dust,
    };
  }, [tex]);
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    },
    [tex, mats]
  );
  const fx = useRef<{ floor: Dissolve; fresh: Dissolve } | null>(null);

  const chunks = useRef<THREE.InstancedMesh>(null);
  const dust = useRef<THREE.InstancedMesh>(null);
  const door = useRef<THREE.Group>(null);
  const win = useRef<THREE.Group>(null);
  const fence = useRef<THREE.Group>(null);
  const skip = useRef<THREE.Group>(null);
  const machine = useRef<THREE.Group>(null);
  const boom = useRef<THREE.Mesh>(null);
  const stick = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const plan = useRef<THREE.LineBasicMaterial>(null);
  const fill = useRef<THREE.Mesh>(null);
  const tmp = useRef<{ o: THREE.Object3D; e: THREE.Euler; a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; d: THREE.Vector3; tip: THREE.Vector3 } | null>(null);

  // colours: while standing, every chunk is the same old plaster (so the wall reads as one wall);
  // once broken, the inside shows — brick, grey mortar, or plaster
  const colors = useMemo(() => {
    const intact = CHUNKS.map((k) => new THREE.Color(k.n[1] > 0 ? "#a9a49a" : "#d4c08e"));
    const broken = CHUNKS.map((k) =>
      k.n[1] > 0
        ? new THREE.Color("#9d988e").offsetHSL(0, 0, (k.tone - 0.5) * 0.1)
        : k.tone > 0.45
          ? new THREE.Color("#a5573a").offsetHSL(0, 0, (k.tone - 0.7) * 0.15)
          : k.tone > 0.2
            ? new THREE.Color("#a8a397")
            : new THREE.Color("#cdb886")
    );
    return { intact, broken };
  }, []);
  useLayoutEffect(() => {
    const m = chunks.current;
    if (!m) return;
    CHUNKS.forEach((_, i) => m.setColorAt(i, colors.intact[i]));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [colors]);

  useFrame(({ clock, camera }) => {
    const t = clockRef.current?.t ?? 0;
    const el = clock.elapsedTime;
    if (!tmp.current)
      tmp.current = { o: new THREE.Object3D(), e: new THREE.Euler(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), tip: new THREE.Vector3(2.0, 2.2, -0.3) };
    const { o, a, b, c, d, tip } = tmp.current;
    if (!fx.current) fx.current = { floor: mats.floor.userData.dissolve as Dissolve, fresh: mats.fresh.userData.dissolve as Dissolve };
    // 4 · the old floor goes (in reverse), then fresh levelled ground comes in
    fx.current.floor.uP.value = 1 - span(t, S[3] + 0.05, S[3] + 0.9);
    fx.current.fresh.uP.value = span(t, S[3] + 0.5, S[3] + 1.6);

    // 1 · barricades up; door and window frames lifted out to a stack on the left
    if (fence.current) fence.current.scale.y = Math.max(0.0001, span(t, 0.15, 0.7));
    const out = (g: THREE.Group | null, t0: number, from: V3, to: V3) => {
      if (!g) return;
      const k = span(t, t0, t0 + 0.7);
      g.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k) + Math.sin(k * Math.PI) * 0.6, lerp(from[2], to[2], k));
      g.rotation.set(-Math.PI / 2 * k, 0, 0);
      g.visible = t < S[2] + 0.4;
    };
    out(door.current, 1.0, [-0.35, PL, ZF + 0.02], [-2.1, 0.05, 0.75]);
    out(win.current, 1.45, [0.6, PL + 0.6, ZF + 0.02], [-2.05, 0.12, 0.7]);

    // 2 + 3 · the chunks: standing → falling (spinning) → resting in the rubble → loaded into the skip
    const m = chunks.current;
    if (m) {
      for (let i = 0; i < N; i++) {
        const k = CHUNKS[i];
        const age = t - k.tb;
        o.scale.set(k.size[0], k.size[1], k.size[2]);
        if (age > 0) o.scale.multiply(d.set(...k.crumble));
        m.setColorAt(i, age > 0 ? colors.broken[i] : colors.intact[i]);
        if (age <= 0) {
          o.position.set(...k.home);
          o.rotation.set(0, 0, 0);
        } else if (age < k.land) {
          o.position.set(k.home[0] + k.v[0] * age * 1.15, k.home[1] + k.v[1] * age - 0.5 * G * age * age, k.home[2] + k.v[2] * age * 1.15);
          o.rotation.set(k.spin[0] * age, k.spin[1] * age, k.spin[2] * age);
        } else {
          const ld = t - k.tc;
          o.rotation.set(k.spin[0] * k.land * 0.3, k.spin[1] * k.land, k.spin[2] * k.land * 0.3);
          if (ld <= 0) {
            o.position.set(...k.rest);
          } else if (ld < 0.35) {
            const f = ld / 0.35;
            o.position.set(lerp(k.rest[0], SKIP[0], f), lerp(k.rest[1], 0.4, f) + Math.sin(f * Math.PI) * 0.7, lerp(k.rest[2], SKIP[2], f));
          } else {
            o.scale.setScalar(0.0001);
            o.position.set(SKIP[0], 0.3, SKIP[2]);
          }
        }
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }

    // dust puffs, always facing the camera
    const dm = dust.current;
    if (dm) {
      const alpha = dm.geometry.getAttribute("aAlpha") as THREE.InstancedBufferAttribute;
      for (let i = 0; i < NP; i++) {
        const p = PUFFS[i];
        const age = t - p.t0;
        const life = 1.4;
        if (age < 0 || age > life) {
          o.scale.setScalar(0.0001);
          alpha.setX(i, 0);
        } else {
          const f = age / life;
          o.position.set(p.at[0], p.at[1] + 0.1 + f * 0.35, p.at[2]);
          o.quaternion.copy(camera.quaternion);
          o.scale.setScalar(p.size * (0.5 + f * 1.3));
          alpha.setX(i, 0.55 * (1 - f) * Math.min(1, age / 0.08));
        }
        o.updateMatrix();
        dm.setMatrixAt(i, o.matrix);
        o.quaternion.identity();
      }
      dm.instanceMatrix.needsUpdate = true;
      alpha.needsUpdate = true;
    }

    // the excavator: drives in, breaker works across each level, then the arm works the rubble pile
    const mc = machine.current;
    if (mc) {
      const inK = span(t, S[1] - 0.6, S[1] + 0.1) * (1 - span(t, S[3] + 0.2, S[3] + 0.9));
      mc.visible = inK > 0.01;
      mc.position.set(lerp(4.2, 2.45, inK), 0, -0.45);
    }
    // where the breaker tip should be
    if (t < BREAK[1] + 0.2) {
      let j = 0;
      while (j < BY_BREAK.length - 1 && BY_BREAK[j + 1].tb < t + 0.08) j++;
      const k = CHUNKS[BY_BREAK[j].i];
      d.set(k.home[0] + k.n[0] * 0.2, k.home[1] + 0.12 + (k.n[1] > 0 ? 0.1 : 0), k.home[2] + k.n[2] * 0.2);
    } else {
      d.set(1.2 + Math.sin(el * 1.5) * 0.4, 0.35, 0.3);
    }
    tip.lerp(d, 0.18);
    const armOn = !!mc && mc.visible;
    if (boom.current) boom.current.visible = armOn;
    if (stick.current) stick.current.visible = armOn;
    if (head.current) head.current.visible = armOn;
    if (mc && mc.visible) {
      const pivot = a.set(mc.position.x - 0.15, 0.75, mc.position.z);
      const hammer = c.copy(tip).add(b.set(Math.sin(el * 60) * 0.006, 0.05 + Math.abs(Math.sin(el * 30)) * 0.02, 0));
      const elbow = b.copy(pivot).lerp(hammer, 0.45);
      elbow.y += 0.75;
      if (boom.current) between(boom.current, pivot, elbow, d.set(0, 0, 0));
      if (stick.current) between(stick.current, elbow, hammer, d.set(0, 0, 0));
      if (head.current) {
        head.current.position.copy(hammer);
        head.current.lookAt(hammer.x - 1, hammer.y - 0.4, hammer.z);
      }
    }

    // skip: arrives for clearing, leaves full
    const sk = skip.current;
    if (sk) {
      const arrive = span(t, S[2] - 0.3, S[2] + 0.2);
      const leave = span(t, S[3] + 0.3, S[3] + 1.2);
      sk.visible = arrive > 0.01 && leave < 0.99;
      sk.position.set(SKIP[0] + (1 - arrive) * 2.5 + leave * 3, 0, SKIP[2]);
    }
    // rubble piles up in the skip as it's loaded
    if (fill.current) {
      const k = span(t, CLEAR[0], CLEAR[1] + 0.3);
      fill.current.scale.y = Math.max(0.0001, k);
      fill.current.position.y = 0.06 + 0.18 * k;
    }

    // the new plot outline glows faintly once the ground is level
    if (plan.current) plan.current.opacity = span(t, S[3] + 1.3, S[3] + 2.0) * 0.8 + span(t, 0, 0.5) * (1 - span(t, 1.6, 2.4)) * 0.9;
  });

  // dust geometry with a per-instance alpha
  const dustGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(new Float32Array(NP), 1));
    return g;
  }, []);
  // plot outline (survey at the start, the clean plot at the end)
  const planGeo = useMemo(() => {
    const y = 0.012;
    const x0 = -HX - 0.2;
    const x1 = HX + 0.2;
    const z0 = ZB - 0.2;
    const z1 = ZF + 0.2;
    const p = [x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0];
    for (let x = x0 + 0.4; x < x1; x += 0.4) p.push(x, y, z0, x, y, z1);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(
    () => () => {
      dustGeo.dispose();
      planGeo.dispose();
    },
    [dustGeo, planGeo]
  );

  // barricade around the plot, open at the front-right corner for the machine
  const posts: V3[] = [
    [-1.75, 0, -1.35],
    [-0.6, 0, -1.35],
    [0.6, 0, -1.35],
    [1.75, 0, -1.35],
    [-1.75, 0, -0.2],
    [-1.75, 0, 0.95],
    [-0.6, 0, 0.95],
    [0.6, 0, 0.95],
  ];
  const tapes: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [0, 4],
    [4, 5],
    [5, 6],
    [6, 7],
  ];

  return (
    <group>
      {/* ground (earth) */}
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[5.4, 0.24, 3.8]} />
        <meshStandardMaterial map={tex.earth} roughness={1} />
      </mesh>
      {/* fresh levelled ground (comes in at the end) */}
      <mesh position={[0, 0.006, -0.3]} rotation-x={-Math.PI / 2} material={mats.fresh} receiveShadow>
        <planeGeometry args={[3.2, 2.0]} />
      </mesh>
      {/* old floor / plinth (broken out at the end) */}
      <mesh position={[0, PL / 2, (ZB + ZF) / 2]} material={mats.floor} receiveShadow castShadow>
        <boxGeometry args={[2 * HX + 0.2, PL, ZF - ZB + 0.2]} />
      </mesh>

      {/* the house, as chunks */}
      <instancedMesh ref={chunks} args={[undefined, undefined, N]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={tex.plaster} roughness={0.95} />
      </instancedMesh>

      {/* door + window frames (taken out first) */}
      <group ref={door}>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[0.48, 1.24, 0.05]} />
          <meshStandardMaterial color="#6f4a2e" roughness={0.7} />
        </mesh>
      </group>
      <group ref={win}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[0.48, 0.68, 0.05]} />
          <meshStandardMaterial color="#5a7a8a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.34, 0.03]}>
          <boxGeometry args={[0.03, 0.68, 0.02]} />
          <meshStandardMaterial color="#6f4a2e" />
        </mesh>
      </group>

      {/* barricade */}
      <group ref={fence}>
        {posts.map((p, i) => (
          <mesh key={i} position={[p[0], 0.45, p[2]]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.9, 10]} />
            <meshStandardMaterial color="#e2a03f" roughness={0.5} />
          </mesh>
        ))}
        {tapes.map(([i, j]) => {
          const a = posts[i];
          const b = posts[j];
          const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
          const ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
          return (
            <mesh key={`${i}${j}`} position={[(a[0] + b[0]) / 2, 0.72, (a[2] + b[2]) / 2]} rotation-y={-ang}>
              <planeGeometry args={[len, 0.08]} />
              <meshStandardMaterial map={tex.tape} side={THREE.DoubleSide} roughness={0.6} />
            </mesh>
          );
        })}
      </group>

      {/* excavator with a hydraulic breaker */}
      <group ref={machine} visible={false}>
        <mesh position={[0.35, 0.28, 0]} castShadow>
          <boxGeometry args={[1.0, 0.42, 0.8]} />
          <meshStandardMaterial color="#f2b705" roughness={0.5} />
        </mesh>
        <mesh position={[0.15, 0.68, 0.18]} castShadow>
          <boxGeometry args={[0.42, 0.42, 0.4]} />
          <meshStandardMaterial color="#f2b705" roughness={0.5} />
        </mesh>
        <mesh position={[0.05, 0.7, 0.18]}>
          <boxGeometry args={[0.24, 0.3, 0.41]} />
          <meshStandardMaterial color="#2a3a40" roughness={0.15} metalness={0.4} />
        </mesh>
        {[-0.33, 0.33].map((z) => (
          <mesh key={z} position={[0.35, 0.08, z]} castShadow>
            <boxGeometry args={[1.15, 0.16, 0.2]} />
            <meshStandardMaterial color="#2b2f30" roughness={0.8} />
          </mesh>
        ))}
      </group>
      <mesh ref={boom} castShadow>
        <cylinderGeometry args={[0.055, 0.07, 1, 10]} />
        <meshStandardMaterial color="#f2b705" roughness={0.5} />
      </mesh>
      <mesh ref={stick} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1, 10]} />
        <meshStandardMaterial color="#f2b705" roughness={0.5} />
      </mesh>
      <group ref={head}>
        {/* the head points its chisel (+z) at the work */}
        <mesh position={[0, 0, -0.12]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.24, 12]} />
          <meshStandardMaterial color="#2b2f30" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.04]} rotation-x={Math.PI / 2}>
          <coneGeometry args={[0.025, 0.12, 10]} />
          <meshStandardMaterial color="#9aa0a2" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* skip */}
      <group ref={skip} visible={false}>
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.06, 0.7]} />
          <meshStandardMaterial color="#c98a2e" roughness={0.6} />
        </mesh>
        {[
          [0, 0.26, -0.33, 1.0, 0.46, 0.04],
          [0, 0.26, 0.33, 1.0, 0.46, 0.04],
          [-0.48, 0.26, 0, 0.04, 0.46, 0.7],
          [0.48, 0.26, 0, 0.04, 0.46, 0.7],
        ].map(([x, y, z, w, h, dd], i) => (
          <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
            <boxGeometry args={[w, h, dd]} />
            <meshStandardMaterial color="#e2a03f" roughness={0.55} metalness={0.2} />
          </mesh>
        ))}
        <mesh ref={fill} position={[0, 0.06, 0]}>
          <boxGeometry args={[0.9, 0.36, 0.6]} />
          <meshStandardMaterial color="#b9a88a" roughness={1} />
        </mesh>
      </group>

      {/* dust */}
      <instancedMesh ref={dust} args={[dustGeo, mats.dust, NP]} frustumCulled={false} renderOrder={2} />

      {/* plot outline */}
      <lineSegments geometry={planGeo}>
        <lineBasicMaterial ref={plan} color="#7fe3ff" transparent opacity={0} depthWrite={false} />
      </lineSegments>
    </group>
  );
}

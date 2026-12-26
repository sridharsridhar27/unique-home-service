"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clamp01, lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, labelTexture, plasterTexture, type Dissolve } from "./materials";
import Worker, { gripOn, path, type Body } from "./Worker";

/*
 * Epoxy flooring — an old concrete floor turned into a seamless glossy one, the way an applicator crew does it:
 *   1 Prepare  the stained, cracked slab appears; cracks are filled, a floor grinder opens up the surface in two passes
 *   2 Prime    primer rolled on with long-pole rollers, one half each
 *   3 Pour     epoxy mixed with a paddle drill and poured; a long squeegee spreads it and a spiked roller pops the bubbles
 *   4 Finish   a gloss top coat is rolled on; the floor cures to a mirror shine
 * Real sizes, in metres. Two applicators; their hands hold the tools (arm IK) as the tools do the work.
 */

const { starts: S, durations: D } = timeline("epoxy");
const W = 2.6;
const H = 1.8;
const X0 = -W / 2;
const Z0 = -H / 2;
const HALF_Z = [-H / 4, H / 4];

const GRIND = [
  [0.95, 1.65],
  [1.7, 2.4],
] as const; // back lane →, front lane ←
const CRACK = [0.75, 1.55] as const;
const PRIME = [S[1] + 0.15, S[1] + D[1] - 0.2] as const;
const MIX = [S[2] + 0.1, S[2] + 0.7] as const;
const POUR = [S[2] + 0.75, S[2] + 1.2] as const;
const SPREAD = [S[2] + 1.25, S[2] + D[2] - 0.55] as const;
const SPIKE = [SPREAD[0] + 0.6, S[2] + D[2] - 0.05] as const;
const TOP = [S[3] + 0.1, S[3] + 1.7] as const;
const GLINT = [S[3] + 1.75, S[3] + 2.4] as const;

const COAT_Y = 0.004;
const BUCKET: V3 = [X0 - 0.32, 0, -0.1]; // just off the left edge of the floor

/* ── where each tool head is (pure functions of the clock) ── */
const grindX = (t: number) => (t < GRIND[1][0] ? lerp(X0 + 0.25, -X0 - 0.25, span(t, GRIND[0][0], GRIND[0][1])) : lerp(-X0 - 0.25, X0 + 0.25, span(t, GRIND[1][0], GRIND[1][1])));
const grindZ = (t: number) => (t < GRIND[1][0] - 0.02 ? HALF_Z[0] : HALF_Z[1]);
/** primer: the back half left → right (applicator A), the front half right → left (B) */
const primeX = (who: number, t: number) => {
  const k = span(t, PRIME[0], PRIME[1]);
  return who === 0 ? lerp(X0 + 0.15, -X0 - 0.15, k) : lerp(-X0 - 0.15, X0 + 0.15, k);
};
/** the epoxy's spreading edge, left → right */
const coatX = (t: number) => lerp(X0, -X0, span(t, SPREAD[0], SPREAD[1]));
const spikeX = (t: number) => lerp(X0 + 0.1, -X0 - 0.1, span(t, SPIKE[0], SPIKE[1]));
/** top coat, right → left, one half each */
const topX = (t: number) => lerp(-X0 - 0.15, X0 + 0.15, span(t, TOP[0], TOP[1]));
const sweep = (t: number, f = 2.2, a = 0.32) => Math.sin(t * f) * a;

/* ── long-handled floor tools: head at the origin, the pole rises towards the man (+z in tool space) ── */
const POLE = { len: 1.45, rise: 0.62 }; // pole goes up at about 38°
const poleDir = new THREE.Vector3(0, Math.sin(POLE.rise), Math.cos(POLE.rise));
const poleAt = (k: number): V3 => [0, poleDir.y * POLE.len * k + 0.04, poleDir.z * POLE.len * k];
/** where a man stands to work a pole tool whose head is at (x, z), facing back towards the head */
const behindPole = (x: number, z: number, side = 1): Body => ({ x, z: z + side * (POLE.len * poleDir.z + 0.22), face: side > 0 ? Math.PI : 0, lean: 0.18 });

/* ── the two applicators ── */
const smoothOf = (f: (t: number) => number, t: number, w = 0.12) => {
  let s = 0;
  for (let k = -2; k <= 2; k++) s += f(t + k * w);
  return s / 5;
};
function blend(a: Body, b: Body, k: number): Body {
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), face: lerp(a.face, b.face, k), crouch: lerp(a.crouch ?? 0, b.crouch ?? 0, k), lean: lerp(a.lean ?? 0, b.lean ?? 0, k), thumb: lerp(a.thumb ?? 0, b.thumb ?? 0, k) };
}
const GRINDER_BACK = 0.62; // the grinder's handle reaches back this far to the man

/** A: grinds the floor, primes the back half, spreads the epoxy with the squeegee, top-coats the back half */
const bodyA = (() => {
  const grind = (t: number): Body => ({ x: smoothOf(grindX, t, 0.08), z: grindZ(t) + GRINDER_BACK + 0.25, face: Math.PI, lean: 0.12 });
  const walkIn = path([
    { t: 0, x: -3.0, z: HALF_Z[0] + GRINDER_BACK + 0.25, face: Math.PI / 2 },
    { t: GRIND[0][0] - 0.05, ...grind(GRIND[0][0]) },
  ]);
  const prime = (t: number) => behindPole(smoothOf((tt) => primeX(0, tt), t), HALF_Z[0]);
  const spread = (t: number) => behindPole(smoothOf(coatX, t) + 0.05, smoothOf((tt) => sweep(tt, 2, 0.5), t, 0.06) * 0.6);
  const top = (t: number) => behindPole(smoothOf(topX, t), HALF_Z[0]);
  return (t: number): Body => {
    if (t < GRIND[0][0]) return walkIn(t);
    if (t < GRIND[1][1]) return grind(t);
    if (t < PRIME[0]) return blend(grind(GRIND[1][1]), prime(PRIME[0]), span(t, GRIND[1][1], PRIME[0]));
    if (t < PRIME[1]) return prime(t);
    // waits clear of the pour with the squeegee, then starts spreading from the puddle
    const wait: Body = { x: -0.55, z: 1.4, face: Math.PI * 0.85 };
    if (t < POUR[0]) return blend(prime(PRIME[1]), wait, span(t, PRIME[1] + 0.1, POUR[0]));
    if (t < SPREAD[0]) return blend(wait, spread(SPREAD[0]), span(t, POUR[0] + 0.15, SPREAD[0]));
    if (t < SPREAD[1]) return spread(t);
    if (t < TOP[0]) return blend(spread(SPREAD[1]), top(TOP[0]), span(t, SPREAD[1], TOP[0]));
    if (t < TOP[1]) return top(t);
    const end: Body = { x: X0 - 1.05, z: 0.75, face: 0.9 };
    if (t < TOP[1] + 0.45) return blend(top(TOP[1]), end, span(t, TOP[1], TOP[1] + 0.45));
    return { ...end, thumb: span(t, GLINT[0], GLINT[0] + 0.25) };
  };
})();

/** B: fills the cracks, primes the front half, mixes and pours, follows with the spiked roller, top-coats the front half */
const CRACKS: [V3, V3][] = [
  [
    [0.35, 0, 0.62],
    [0.95, 0, 0.3],
  ],
  [
    [-0.75, 0, 0.55],
    [-0.25, 0, 0.7],
  ],
];
const crackAt = (t: number): V3 => {
  const k = clamp01((t - CRACK[0]) / (CRACK[1] - CRACK[0])) * 2;
  const c = CRACKS[Math.min(1, Math.floor(k))];
  const f = Math.min(1, k - Math.floor(k));
  return [lerp(c[0][0], c[1][0], f), 0.005, lerp(c[0][2], c[1][2], f)];
};
const bodyB = (() => {
  const kneel = (t: number): Body => {
    const p = crackAt(t);
    return { x: p[0] + 0.05, z: p[2] + 0.5, face: Math.PI, crouch: 0.92, lean: 0.5 };
  };
  const intro = path([
    { t: 0, x: 3.0, z: 1.1, face: -Math.PI / 2 },
    { t: CRACK[0] - 0.05, ...kneel(CRACK[0]) },
  ]);
  const prime = (t: number) => behindPole(smoothOf((tt) => primeX(1, tt), t), HALF_Z[1]);
  const mix: Body = { x: BUCKET[0] - 0.42, z: BUCKET[2], face: Math.PI / 2, crouch: 0.35, lean: 0.35 };
  const pour: Body = { x: BUCKET[0] - 0.18, z: BUCKET[2] + 0.05, face: Math.PI / 2, crouch: 0.3, lean: 0.4 };
  const spike = (t: number) => behindPole(smoothOf(spikeX, t) - 0.05, smoothOf((tt) => sweep(tt + 0.4, 2, 0.5), t, 0.06) * 0.6);
  const top = (t: number) => behindPole(smoothOf(topX, t) + 0.25, HALF_Z[1]);
  return (t: number): Body => {
    if (t < CRACK[0]) return intro(t);
    if (t < CRACK[1]) return kneel(t);
    // step clear of the grinder's front pass
    const aside: Body = { x: -X0 + 0.55, z: 1.25, face: -0.5 };
    if (t < GRIND[1][0]) return blend(kneel(CRACK[1]), aside, span(t, CRACK[1], GRIND[1][0]));
    if (t < PRIME[0]) return blend(aside, prime(PRIME[0]), span(t, GRIND[1][1] - 0.2, PRIME[0]));
    if (t < PRIME[1]) return prime(t);
    if (t < MIX[0]) return blend(prime(PRIME[1]), mix, span(t, PRIME[1], MIX[0]));
    if (t < MIX[1]) return mix;
    if (t < POUR[1]) return blend(mix, pour, span(t, MIX[1], POUR[0]));
    if (t < SPIKE[0]) return blend(pour, spike(SPIKE[0]), span(t, POUR[1], SPIKE[0]));
    if (t < SPIKE[1]) return spike(t);
    if (t < TOP[0]) return blend(spike(SPIKE[1]), top(TOP[0]), span(t, SPIKE[1], TOP[0]));
    if (t < TOP[1]) return top(t);
    const end: Body = { x: X0 - 0.85, z: 1.45, face: 0.7 };
    if (t < TOP[1] + 0.5) return blend(top(TOP[1]), end, span(t, TOP[1], TOP[1] + 0.5));
    return { ...end, thumb: span(t, GLINT[0] + 0.1, GLINT[0] + 0.35) };
  };
})();

/* bubbles in the fresh epoxy (popped by the spiked roller) */
const BUBBLES: V3[] = Array.from({ length: 70 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12543.123;
  return [X0 + 0.1 + (a - Math.floor(a)) * (W - 0.2), COAT_Y + 0.004, Z0 + 0.1 + (b - Math.floor(b)) * (H - 0.2)];
});

/* ── camera + chips ── */
export const EPOXY_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  wide: [
    [[2.9, 3.3, 4.2], [-0.1, 0.1, 0.05]],
    [[-2.9, 3.2, 3.9], [0.1, 0.1, 0.15]],
    [[-1.2, 4.3, 3.6], [-0.55, 0, 0.1]],
    [[1.9, 2.9, 4.6], [-0.15, 0, -0.15]],
  ],
  tall: [
    [[3.5, 4.3, 5.4], [-0.1, 0.1, 0.05]],
    [[-3.5, 4.1, 5.0], [0.1, 0.1, 0.15]],
    [[-1.4, 5.4, 4.5], [-0.55, 0, 0.1]],
    [[2.3, 3.6, 5.8], [-0.15, 0, -0.15]],
  ],
};
export const EPOXY_CHECKS: { at: V3; from: number; to: number }[] = [
  { at: [0, 0.12, 0], from: GRIND[1][1] - 0.05, to: S[1] + 0.35 },
  { at: [0.3, 0.12, -0.2], from: SPIKE[1] - 0.05, to: S[3] + 0.4 },
];

export default function Epoxy({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(
    () => ({
      slab: cementTexture("#8f8b82", 31),
      shine: (() => {
        const c = document.createElement("canvas");
        c.width = 4;
        c.height = 128;
        const g = c.getContext("2d")!;
        const gr = g.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, "rgba(255,255,255,1)");
        gr.addColorStop(0.35, "rgba(255,255,255,0.45)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 4, 128);
        const tx = new THREE.CanvasTexture(c);
        tx.colorSpace = THREE.SRGBColorSpace;
        return tx;
      })(),
      ground: cementTexture("#b8b5ad", 9),
      wall: plasterTexture(),
      w: labelTexture(`${W.toFixed(1)} m`),
      h: labelTexture(`${H.toFixed(1)} m`),
    }),
    []
  );
  const mats = useMemo(() => {
    const ax = (s: number) => new THREE.Vector3(s, 0, 0);
    return {
      slab: dissolveMaterial({ map: tex.slab, roughness: 0.95 }, new THREE.Vector3(1, 0, 0.4), -1.7, 1.7),
      ground: [dissolveMaterial({ map: tex.ground, roughness: 0.75 }, ax(1), X0 + 0.1, -X0 - 0.1), dissolveMaterial({ map: tex.ground, roughness: 0.75 }, ax(-1), X0 + 0.1, -X0 - 0.1)],
      primer: [
        dissolveMaterial({ color: "#c7a46a", roughness: 0.35, transparent: true, opacity: 0.55 }, ax(1), X0 + 0.05, -X0 - 0.05),
        dissolveMaterial({ color: "#c7a46a", roughness: 0.35, transparent: true, opacity: 0.55 }, ax(-1), X0 + 0.05, -X0 - 0.05),
      ],
      coat: dissolveMaterial({ color: "#2f5d4e", roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 }, ax(1), X0, -X0, true),
      top: dissolveMaterial({ color: "#356b59", roughness: 0.05, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 }, ax(-1), X0 + 0.05, -X0 - 0.05, true),
      crack: new THREE.MeshStandardMaterial({ color: "#2b2926", roughness: 1 }),
      filled: dissolveMaterial({ color: "#c9c6bd", roughness: 0.8 }, new THREE.Vector3(1, 0, -0.5), -1.2, 1.2),
    };
  }, [tex]);
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      [mats.slab, ...mats.ground, ...mats.primer, mats.coat, mats.top, mats.crack, mats.filled].forEach((m) => m.dispose());
    },
    [tex, mats]
  );
  const fx = useRef<{ slab: Dissolve; ground: Dissolve[]; primer: Dissolve[]; coat: Dissolve; top: Dissolve; filled: Dissolve } | null>(null);

  const grinder = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Group>(null);
  const dust = useRef<(THREE.Mesh | null)[]>([]);
  const knife = useRef<THREE.Group>(null);
  const rollers = useRef<(THREE.Group | null)[]>([]);
  const squeegee = useRef<THREE.Group>(null);
  const spiker = useRef<THREE.Group>(null);
  const spikeSleeve = useRef<THREE.Group>(null);
  const bucket = useRef<THREE.Group>(null);
  const mixer = useRef<THREE.Group>(null);
  const paddle = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const puddle = useRef<THREE.Mesh>(null);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const glint = useRef<THREE.Mesh>(null);
  const glintMat = useRef<THREE.MeshBasicMaterial>(null);
  const shine = useRef<THREE.MeshBasicMaterial>(null);
  const blueprint = useRef<THREE.Group>(null);
  const bpMats = useRef<(THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null)[]>([]);
  const grip = useMemo(() => [0, 1, 2, 3].map(() => new THREE.Vector3()), []);
  const tmp = useRef<THREE.Object3D | null>(null);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!tmp.current) tmp.current = new THREE.Object3D();
    const o = tmp.current;
    if (!fx.current)
      fx.current = {
        slab: mats.slab.userData.dissolve as Dissolve,
        ground: mats.ground.map((m) => m.userData.dissolve as Dissolve),
        primer: mats.primer.map((m) => m.userData.dissolve as Dissolve),
        coat: mats.coat.userData.dissolve as Dissolve,
        top: mats.top.userData.dissolve as Dissolve,
        filled: mats.filled.userData.dissolve as Dissolve,
      };
    const f = fx.current;
    f.slab.uP.value = span(t, 0.1, 0.9);
    f.filled.uP.value = span(t, CRACK[0], CRACK[1] + 0.1);
    f.ground[0].uP.value = span(t, GRIND[0][0], GRIND[0][1]);
    f.ground[1].uP.value = span(t, GRIND[1][0], GRIND[1][1]);
    f.primer[0].uP.value = span(t, PRIME[0], PRIME[1]);
    f.primer[1].uP.value = span(t, PRIME[0], PRIME[1]);
    f.coat.uP.value = span(t, SPREAD[0], SPREAD[1]);
    f.top.uP.value = span(t, TOP[0], TOP[1]);

    // 1 · the floor grinder (planetary heads spinning under a dust shroud)
    const gr = grinder.current;
    if (gr) {
      gr.visible = t > 0.3 && t < GRIND[1][1] + 0.35;
      gr.position.set(grindX(t), 0, grindZ(t));
      gr.rotation.y = 0;
      if (disc.current) disc.current.rotation.y = e * 18;
      dust.current.forEach((d, i) => {
        if (!d) return;
        const on = t > GRIND[0][0] && t < GRIND[1][1] ? 1 : 0;
        const ph = (e * 0.9 + i / dust.current.length) % 1;
        d.visible = on > 0;
        d.position.set(Math.cos(i * 2.4) * (0.25 + ph * 0.25), 0.05 + ph * 0.35, Math.sin(i * 2.4) * (0.25 + ph * 0.2));
        d.scale.setScalar(0.06 + ph * 0.14);
        (d.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.35;
      });
    }
    // crack filling: putty knife along each crack
    const kn = knife.current;
    if (kn) {
      kn.visible = t > CRACK[0] - 0.1 && t < CRACK[1] + 0.05;
      const p = crackAt(t);
      kn.position.set(p[0], 0.02 + Math.abs(Math.sin(e * 10)) * 0.01, p[2]);
      kn.rotation.set(0, 0.4, 0.5);
    }

    // 2 + 4 · long-pole rollers: primer (one half each), then the top coat
    rollers.current.forEach((r, who) => {
      if (!r) return;
      const priming = t > PRIME[0] - 0.15 && t < PRIME[1] + 0.15;
      const topping = t > TOP[0] - 0.15 && t < TOP[1] + 0.15;
      r.visible = priming || topping;
      const x = priming ? primeX(who, t) : topX(t) + (who === 1 ? 0.25 : 0);
      r.position.set(x, 0.035, HALF_Z[who] + sweep(t + who, 3.2, 0.3));
      r.rotation.set(0, 0, 0);
      const sleeve = r.children[0];
      if (sleeve) sleeve.rotation.x = -(HALF_Z[who] + sweep(t + who, 3.2, 0.3)) / 0.035;
    });

    // 3 · mix, pour, spread, pop the bubbles
    const bk = bucket.current;
    if (bk) {
      bk.visible = t > S[2] - 0.6 && t < SPIKE[0];
      const tip = span(t, POUR[0], POUR[0] + 0.2) * (1 - span(t, POUR[1], POUR[1] + 0.25));
      // lifted off the floor and tipped towards the floor at its edge
      bk.position.set(BUCKET[0] + 0.3 * tip, BUCKET[1] + 0.35 * tip, BUCKET[2]);
      bk.rotation.set(0, 0, -1.75 * tip);
    }
    const mx = mixer.current;
    if (mx) {
      mx.visible = t > MIX[0] - 0.1 && t < MIX[1] + 0.05;
      mx.position.set(BUCKET[0], 0.62 + Math.sin(e * 3) * 0.02, BUCKET[2]);
      if (paddle.current) paddle.current.rotation.y = e * 30;
    }
    if (stream.current) {
      const s = t > POUR[0] + 0.15 && t < POUR[1] + 0.05 ? 1 : 0;
      stream.current.visible = s > 0;
      stream.current.position.set(BUCKET[0] + 0.52, 0.2, BUCKET[2]);
    }
    if (puddle.current) {
      const k = span(t, POUR[0] + 0.15, POUR[1]) * (1 - span(t, SPREAD[0] + 0.3, SPREAD[0] + 0.9));
      puddle.current.visible = k > 0.01;
      puddle.current.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k));
    }
    const sq = squeegee.current;
    if (sq) {
      sq.visible = t > SPREAD[0] - 0.2 && t < SPREAD[1] + 0.2;
      sq.position.set(coatX(t) + 0.05, 0.02, sweep(t, 2, 0.5) * 0.6);
    }
    const sp = spiker.current;
    if (sp) {
      sp.visible = t > SPIKE[0] - 0.2 && t < SPIKE[1] + 0.15;
      const z = sweep(t + 0.4, 2, 0.5) * 0.6;
      sp.position.set(spikeX(t) - 0.05, 0.06, z);
      if (spikeSleeve.current) spikeSleeve.current.rotation.x = -z / 0.06;
    }
    const bm = bubbles.current;
    if (bm) {
      const cx = coatX(t);
      const px = t > SPIKE[0] ? spikeX(t) : -9;
      BUBBLES.forEach((p, i) => {
        const shown = t < S[3] && p[0] < cx - 0.05 && p[0] > px + 0.1 ? 1 : 0;
        o.position.set(...p);
        o.scale.setScalar(shown ? 0.004 + (i % 3) * 0.002 : 0.0001);
        o.updateMatrix();
        bm.setMatrixAt(i, o.matrix);
      });
      bm.instanceMatrix.needsUpdate = true;
    }

    // 4 · a light glint sweeps across the cured gloss
    if (glint.current && glintMat.current) {
      const k = span(t, GLINT[0], GLINT[1]);
      glint.current.visible = k > 0 && k < 1;
      glint.current.position.x = lerp(X0 - 0.4, -X0 + 0.4, k);
      glintMat.current.opacity = Math.sin(k * Math.PI) * 0.6;
    }

    if (shine.current) shine.current.opacity = span(t, TOP[1] - 0.2, GLINT[0] + 0.3) * 0.32;

    // blueprint lines draw in, then fade as the floor goes down
    const bp = span(t, 0.05, 0.6) * (1 - span(t, GRIND[0][0], GRIND[1][1]));
    bpMats.current.forEach((mt) => {
      if (mt) mt.opacity = bp * (mt.userData.base ?? 1);
    });
    if (blueprint.current) blueprint.current.visible = bp > 0.01;
  });

  const lines = useMemo(() => {
    const y = 0.03;
    const p = [X0, y, Z0, -X0, y, Z0, -X0, y, Z0, -X0, y, -Z0, -X0, y, -Z0, X0, y, -Z0, X0, y, -Z0, X0, y, Z0];
    const zD = -Z0 + 0.25;
    const xD = X0 - 0.25;
    const dims = [
      X0, y, zD, -X0, y, zD, X0, y, zD - 0.04, X0, y, zD + 0.04, -X0, y, zD - 0.04, -X0, y, zD + 0.04,
      xD, y, Z0, xD, y, -Z0, xD - 0.04, y, Z0, xD + 0.04, y, Z0, xD - 0.04, y, -Z0, xD + 0.04, y, -Z0,
    ];
    const mk = (a: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
      return g;
    };
    return { outline: mk(p), dims: mk(dims) };
  }, []);
  useEffect(
    () => () => {
      lines.outline.dispose();
      lines.dims.dispose();
    },
    [lines]
  );
  // ref callback for blueprint material i (its base opacity is kept in userData)
  const bpMat = useCallback(
    (i: number, base = 1) => (el: THREE.LineBasicMaterial | THREE.MeshBasicMaterial | null) => {
      bpMats.current[i] = el;
      if (el) el.userData.base = base;
    },
    [],
  );

  /** a pole with grips, rising from a floor tool's head towards the man */
  const pole = (
    <group>
      <mesh position={poleAt(0.5)} rotation-x={Math.PI / 2 - POLE.rise}>
        <cylinderGeometry args={[0.013, 0.013, POLE.len, 8]} />
        <meshStandardMaterial color="#c9c6bd" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={poleAt(0.97)} rotation-x={Math.PI / 2 - POLE.rise}>
        <cylinderGeometry args={[0.018, 0.018, 0.12, 10]} />
        <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
      </mesh>
    </group>
  );
  const poleGrips = (g: THREE.Object3D | null, a: THREE.Vector3, b: THREE.Vector3) => ({ r: gripOn(g, poleAt(0.96), a), l: gripOn(g, poleAt(0.68), b) });

  return (
    <group>
      {/* the old slab (blueprint → real), cracks, filled cracks */}
      <mesh position={[0, -0.12, 0]} material={mats.slab} receiveShadow castShadow>
        <boxGeometry args={[W + 0.3, 0.24, H + 0.3]} />
      </mesh>
      {CRACKS.map(([a, b], i) => {
        const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
        const ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
        return (
          <group key={i} position={[(a[0] + b[0]) / 2, 0.001, (a[2] + b[2]) / 2]} rotation-y={-ang}>
            <mesh rotation-x={-Math.PI / 2} material={mats.crack}>
              <planeGeometry args={[len, 0.012]} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.0005, 0]} material={mats.filled}>
              <planeGeometry args={[len + 0.04, 0.03]} />
            </mesh>
          </group>
        );
      })}
      {/* ground surface, one lane per grinder pass */}
      {mats.ground.map((m, i) => (
        <mesh key={i} position={[0, 0.0015, HALF_Z[i]]} rotation-x={-Math.PI / 2} material={m} receiveShadow>
          <planeGeometry args={[W, H / 2]} />
        </mesh>
      ))}
      {/* primer */}
      {mats.primer.map((m, i) => (
        <mesh key={i} position={[0, 0.0025, HALF_Z[i]]} rotation-x={-Math.PI / 2} material={m}>
          <planeGeometry args={[W, H / 2]} />
        </mesh>
      ))}
      {/* the epoxy coat, then the gloss top coat */}
      <mesh position={[0, COAT_Y, 0]} rotation-x={-Math.PI / 2} material={mats.coat} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[0, COAT_Y + 0.0015, 0]} rotation-x={-Math.PI / 2} material={mats.top} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>
      {/* a low plastered wall behind, with a skirting */}
      <mesh position={[0, 0.3, Z0 - 0.21]} receiveShadow castShadow>
        <boxGeometry args={[W + 0.3, 0.84, 0.12]} />
        <meshStandardMaterial map={tex.wall} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.04, Z0 - 0.145]}>
        <boxGeometry args={[W + 0.3, 0.08, 0.015]} />
        <meshStandardMaterial color="#7a5a3c" roughness={0.6} />
      </mesh>

      {/* the back wall mirrored in the gloss */}
      <mesh position={[0, COAT_Y + 0.0025, Z0 + 0.3]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[W - 0.04, 0.6]} />
        <meshBasicMaterial ref={shine} map={tex.shine} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* glint */}
      <mesh ref={glint} position={[0, COAT_Y + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0.5]} visible={false}>
        <planeGeometry args={[0.6, H * 1.4]} />
        <meshBasicMaterial ref={glintMat} color="#ffffff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      {/* floor grinder: heads under a shroud, motor, handle back to the man */}
      <group ref={grinder} visible={false}>
        <group ref={disc}>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[Math.cos((k * 2 * Math.PI) / 3) * 0.12, 0.012, Math.sin((k * 2 * Math.PI) / 3) * 0.12]}>
              <cylinderGeometry args={[0.07, 0.07, 0.02, 14]} />
              <meshStandardMaterial color="#5b5f60" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.27, 0.29, 0.1, 28]} />
          <meshStandardMaterial color="#f2c230" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.13, 0.2, 18]} />
          <meshStandardMaterial color="#2b2f30" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.07, -0.31]}>
          <cylinderGeometry args={[0.04, 0.04, 0.12, 12]} />
          <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.16, 0.48, 0.33]} rotation-x={-0.95}>
            <cylinderGeometry args={[0.014, 0.014, 0.78, 8]} />
            <meshStandardMaterial color="#2b2f30" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 0.8, GRINDER_BACK]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.018, 0.018, 0.52, 10]} />
          <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            ref={(m) => {
              dust.current[i] = m;
            }}
            visible={false}
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#d9d5cc" transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* putty knife for the cracks */}
      <group ref={knife} visible={false}>
        <mesh>
          <boxGeometry args={[0.07, 0.003, 0.06]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.08, 0.025, 0]} rotation-z={-0.5}>
          <cylinderGeometry args={[0.011, 0.011, 0.09, 10]} />
          <meshStandardMaterial color="#c94c3c" roughness={0.6} />
        </mesh>
      </group>

      {/* long-pole rollers (primer, then top coat) */}
      {[0, 1].map((who) => (
        <group
          key={who}
          ref={(g) => {
            rollers.current[who] = g;
          }}
          visible={false}
        >
          <group>
            <mesh rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.035, 0.035, 0.45, 14]} />
              <meshStandardMaterial color="#e9e2cf" roughness={0.9} />
            </mesh>
          </group>
          <mesh position={[0, 0.04, 0.02]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.006, 0.006, 0.48, 6]} />
            <meshStandardMaterial color="#9aa6a2" metalness={0.7} roughness={0.3} />
          </mesh>
          {pole}
        </group>
      ))}

      {/* long notched squeegee */}
      <group ref={squeegee} visible={false}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.6, 0.05, 0.02]} />
          <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.005, 0]}>
          <boxGeometry args={[0.58, 0.02, 0.006]} />
          <meshStandardMaterial color="#c94c3c" roughness={0.7} />
        </mesh>
        {pole}
      </group>

      {/* spiked roller */}
      <group ref={spiker} visible={false}>
        <group ref={spikeSleeve}>
          <mesh rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.035, 0.035, 0.45, 14]} />
            <meshStandardMaterial color="#e2a03f" roughness={0.6} />
          </mesh>
          {Array.from({ length: 40 }, (_, i) => {
            const a = (i % 8) * (Math.PI / 4);
            const x = -0.2 + Math.floor(i / 8) * 0.1;
            return (
              <mesh key={i} position={[x, Math.sin(a) * 0.05, Math.cos(a) * 0.05]} rotation-x={-a}>
                <coneGeometry args={[0.006, 0.03, 4]} />
                <meshStandardMaterial color="#e2a03f" roughness={0.6} />
              </mesh>
            );
          })}
        </group>
        {pole}
      </group>

      {/* bucket of mixed epoxy, the paddle mixer, the pour */}
      <group ref={bucket} visible={false}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.13, 0.3, 20, 1, true]} />
          <meshStandardMaterial color="#e9eef0" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.01, 20]} />
          <meshStandardMaterial color="#e9eef0" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.145, 0.145, 0.01, 20]} />
          <meshStandardMaterial color="#2f5d4e" roughness={0.2} />
        </mesh>
      </group>
      <group ref={mixer} visible={false}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.1, 0.16, 0.24]} />
          <meshStandardMaterial color="#2f7fd8" roughness={0.45} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.14, 0.12, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.016, 0.016, 0.12, 10]} />
            <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
          </mesh>
        ))}
        <group ref={paddle}>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.007, 0.007, 0.42, 6]} />
            <meshStandardMaterial color="#c9ccce" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.4, 0]}>
            <torusGeometry args={[0.05, 0.008, 6, 14]} />
            <meshStandardMaterial color="#c9ccce" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>
      <mesh ref={stream} visible={false}>
        <cylinderGeometry args={[0.018, 0.03, 0.4, 10]} />
        <meshStandardMaterial color="#2f5d4e" roughness={0.15} />
      </mesh>
      <mesh ref={puddle} position={[BUCKET[0] + 0.7, COAT_Y + 0.003, BUCKET[2]]} visible={false}>
        <cylinderGeometry args={[0.32, 0.32, 0.006, 28]} />
        <meshPhysicalMaterial color="#2f5d4e" roughness={0.12} clearcoat={1} />
      </mesh>
      <instancedMesh ref={bubbles} args={[undefined, undefined, BUBBLES.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#dff0e8" transparent opacity={0.7} />
      </instancedMesh>

      {/* the crew */}
      <Worker
        clockRef={clockRef}
        body={bodyA}
        grips={(t) => {
          const [a, b] = [grip[0], grip[1]];
          const gr = grinder.current;
          if (gr?.visible && t > GRIND[0][0] - 0.1) return { r: gripOn(gr, [-0.22, 0.8, GRINDER_BACK], a), l: gripOn(gr, [0.22, 0.8, GRINDER_BACK], b) };
          const ro = rollers.current[0];
          if (ro?.visible) return poleGrips(ro, a, b);
          const sq = squeegee.current;
          if (sq?.visible) return poleGrips(sq, a, b);
          return {};
        }}
      />
      <Worker
        clockRef={clockRef}
        body={bodyB}
        grips={(t) => {
          const [a, b] = [grip[2], grip[3]];
          if (knife.current?.visible) return { r: gripOn(knife.current, [0.11, 0.045, 0], a) };
          const ro = rollers.current[1];
          if (ro?.visible) return poleGrips(ro, a, b);
          if (mixer.current?.visible) return { r: gripOn(mixer.current, [-0.19, 0.12, 0], a), l: gripOn(mixer.current, [0.19, 0.12, 0], b) };
          const bk = bucket.current;
          if (bk?.visible && t > POUR[0] - 0.3 && t < POUR[1] + 0.3) return { r: gripOn(bk, [-0.15, 0.28, 0], a), l: gripOn(bk, [0, 0.02, 0.13], b) };
          const sp = spiker.current;
          if (sp?.visible) return poleGrips(sp, a, b);
          return {};
        }}
      />

      {/* blueprint */}
      <group ref={blueprint}>
        <lineSegments geometry={lines.outline}>
          <lineBasicMaterial ref={bpMat(0)} color="#7fe3ff" transparent depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={lines.dims}>
          <lineBasicMaterial ref={bpMat(1, 0.9)} color="#a9ecff" transparent depthWrite={false} />
        </lineSegments>
        <mesh position={[0, 0.031, -Z0 + 0.36]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial ref={bpMat(2)} map={tex.w} transparent depthWrite={false} />
        </mesh>
        <mesh position={[X0 - 0.36, 0.031, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshBasicMaterial ref={bpMat(3)} map={tex.h} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

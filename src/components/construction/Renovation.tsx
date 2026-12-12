"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { lerp, span, timeline, type Clock, type V3 } from "./config";
import { cementTexture, dissolveMaterial, type Dissolve } from "./materials";
import { marbleTexture, oldWallTexture } from "./tools";

/*
 * Renovation — the same room, before and after (a dollhouse cut-away: floor, back wall, left wall):
 *   1 Assess   the old room: cracked, damp walls, a worn red-oxide floor, a steel almirah, a tube light, a grilled window
 *   2 Strip    old finishes and furniture dissolve away to bare cement; the new layout is drawn in as a blueprint
 *   3 Rebuild  new tiled floor, fresh walls, a new window, then the furniture rises piece by piece
 *   4 Reveal   a glowing divider sweeps across: before on one side, after on the other
 * Before and after are both always built; clipping planes decide which side of the divider shows which.
 */

const { starts: S, durations: D } = timeline("renovation");
const STRIP = [S[1] + 0.1, S[1] + D[1] - 0.6] as const;
const REVEAL = [S[3] + 0.3, S[3] + D[3] - 0.3] as const;

const RX = 1.6; // room half width
const ZB = -1.6; // back wall
const ZF = 0.8; // open front
const RH = 2.4; // wall height
const WT = 0.12;

/** a box or cylinder part of a piece of furniture */
type Part = { box?: V3; cyl?: [number, number, number]; ico?: number; at: V3; rot?: V3; color: string; rough?: number; metal?: number; gloss?: boolean; map?: "marble" | "old" | "redoxide" };
type Piece = { parts: Part[]; top: number; t0: number; foot?: [number, number, number, number] };

/* ── the old room ── */
const OLD: Piece[] = [
  // steel almirah
  {
    top: 1.8,
    t0: 0,
    parts: [
      { box: [0.9, 1.8, 0.5], at: [0.55, 0.9, ZB + 0.31], color: "#7c8a86", rough: 0.55, metal: 0.4 },
      { box: [0.006, 1.7, 0.01], at: [0.55, 0.9, ZB + 0.565], color: "#4d5754" },
      { box: [0.03, 0.18, 0.03], at: [0.5, 1.0, ZB + 0.58], color: "#c9d2cf", metal: 0.8, rough: 0.3 },
    ],
  },
  // old wooden chair + small table
  {
    top: 0.95,
    t0: 0,
    parts: [
      { box: [0.45, 0.05, 0.45], at: [-0.5, 0.45, -0.4], color: "#5e3f28" },
      { box: [0.45, 0.5, 0.05], at: [-0.5, 0.72, -0.62], color: "#5e3f28" },
      ...[-0.2, 0.2].flatMap((x) => [-0.2, 0.2].map((z): Part => ({ box: [0.04, 0.45, 0.04], at: [-0.5 + x, 0.225, -0.4 + z], color: "#4a311f" }))),
    ],
  },
  // tube light on the back wall, and a bare conduit running down to a switch
  {
    top: 2.0,
    t0: 0,
    parts: [
      { box: [0.9, 0.05, 0.06], at: [-0.5, 1.95, ZB + 0.1], color: "#d9d4c8" },
      { cyl: [0.016, 0.016, 0.86], at: [-0.5, 1.93, ZB + 0.12], rot: [0, 0, Math.PI / 2], color: "#ffffff" },
      { box: [0.025, 1.0, 0.02], at: [-1.2, 1.45, ZB + 0.08], color: "#e8e2d4" },
      { box: [0.12, 0.16, 0.03], at: [-1.2, 0.95, ZB + 0.08], color: "#e8e2d4" },
    ],
  },
  // old wooden window with an iron grill (left wall)
  {
    top: 2.0,
    t0: 0,
    parts: [
      { box: [0.08, 1.0, 1.0], at: [-RX + 0.02, 1.4, -0.55], color: "#4f3a28" },
      { box: [0.09, 0.86, 0.86], at: [-RX + 0.025, 1.4, -0.55], color: "#7d9aa3", rough: 0.3 },
      ...[-0.3, -0.1, 0.1, 0.3].map((dz): Part => ({ box: [0.03, 0.86, 0.015], at: [-RX + 0.08, 1.4, -0.55 + dz], color: "#2b2f30", metal: 0.6, rough: 0.5 })),
    ],
  },
];

/* ── the new room ── */
const NEW: Piece[] = [
  // new window: slim white frame, clear glass, same opening
  {
    top: 2.0,
    t0: S[2] + 0.9,
    parts: [
      { box: [0.07, 1.0, 1.0], at: [-RX + 0.02, 1.4, -0.55], color: "#f4f2ee", rough: 0.3 },
      { box: [0.075, 0.9, 0.9], at: [-RX + 0.025, 1.4, -0.55], color: "#bcd6e0", rough: 0.05, metal: 0.2, gloss: true },
      { box: [0.08, 0.9, 0.025], at: [-RX + 0.03, 1.4, -0.55], color: "#f4f2ee" },
    ],
  },
  // TV unit (walnut) + TV on the back wall
  {
    top: 1.5,
    t0: S[2] + 1.3,
    foot: [0.2, ZB + 0.25, 1.6, 0.4],
    parts: [
      { box: [1.6, 0.42, 0.4], at: [0.2, 0.25, ZB + 0.26], color: "#7a5236", rough: 0.5 },
      { box: [1.56, 0.02, 0.36], at: [0.2, 0.47, ZB + 0.26], color: "#5e3f28", rough: 0.4 },
      ...[-0.35, 0.2, 0.75].map((x): Part => ({ box: [0.5, 0.3, 0.01], at: [x, 0.25, ZB + 0.465], color: "#8a5f40", rough: 0.45 })),
      { box: [1.2, 0.68, 0.04], at: [0.2, 1.2, ZB + 0.09], color: "#141817", rough: 0.15, gloss: true },
    ],
  },
  // rug + round coffee table
  {
    top: 0.42,
    t0: S[2] + 1.75,
    foot: [0.2, -0.45, 1.6, 1.1],
    parts: [
      { box: [1.6, 0.012, 1.1], at: [0.2, 0.012, -0.45], color: "#efe8da", rough: 1 },
      { box: [1.5, 0.014, 1.0], at: [0.2, 0.013, -0.45], color: "#c7d9cb", rough: 1 },
      { box: [1.4, 0.016, 0.9], at: [0.2, 0.014, -0.45], color: "#f4efe4", rough: 1 },
      { cyl: [0.35, 0.35, 0.04], at: [0.25, 0.4, -0.45], color: "#8a5f40", rough: 0.35, gloss: true },
      { cyl: [0.04, 0.06, 0.38], at: [0.25, 0.2, -0.45], color: "#2b2f30", metal: 0.6, rough: 0.4 },
    ],
  },
  // sofa along the left wall, facing the room
  {
    top: 0.85,
    t0: S[2] + 2.15,
    foot: [-1.15, -0.45, 0.8, 2.0],
    parts: [
      { box: [0.8, 0.38, 2.0], at: [-1.15, 0.25, -0.45], color: "#d8cfbf", rough: 0.95 },
      { box: [0.22, 0.45, 2.0], at: [-1.47, 0.6, -0.45], color: "#d0c6b4", rough: 0.95 },
      { box: [0.8, 0.5, 0.18], at: [-1.15, 0.45, -1.36], color: "#d0c6b4", rough: 0.95 },
      { box: [0.8, 0.5, 0.18], at: [-1.15, 0.45, 0.46], color: "#d0c6b4", rough: 0.95 },
      { box: [0.12, 0.32, 0.36], at: [-1.3, 0.62, -0.85], rot: [0, 0, 0.25], color: "#8dbf9f", rough: 0.9 },
      { box: [0.12, 0.32, 0.36], at: [-1.3, 0.62, -0.05], rot: [0, 0, 0.25], color: "#3e7a5c", rough: 0.9 },
    ],
  },
  // arc floor lamp + plant
  {
    top: 1.9,
    t0: S[2] + 2.55,
    foot: [1.25, -1.2, 0.5, 0.5],
    parts: [
      { cyl: [0.14, 0.14, 0.03], at: [1.3, 0.015, -0.2], color: "#2b2f30", metal: 0.6 },
      { cyl: [0.012, 0.012, 1.7], at: [1.3, 0.85, -0.2], color: "#c79a3a", metal: 0.8, rough: 0.25 },
      { cyl: [0.12, 0.2, 0.2], at: [1.3, 1.75, -0.2], color: "#f3e6c8", rough: 0.6 },
      { cyl: [0.2, 0.15, 0.42], at: [1.25, 0.21, -1.25], color: "#f4f2ee", rough: 0.5 },
      { cyl: [0.03, 0.03, 0.5], at: [1.25, 0.6, -1.25], color: "#4f7a3c" },
      { ico: 0.3, at: [1.25, 0.98, -1.25], color: "#4f8a68", rough: 0.8 },
      { ico: 0.22, at: [1.08, 1.22, -1.12], color: "#5f9a72", rough: 0.8 },
      { ico: 0.18, at: [1.38, 1.25, -1.35], color: "#3e7a5c", rough: 0.8 },
    ],
  },
  // wall art above the sofa
  {
    top: 1.95,
    t0: S[2] + 2.9,
    parts: [
      { box: [0.03, 0.6, 0.9], at: [-RX + 0.075, 1.65, 0.3], color: "#2b2f30" },
      { box: [0.035, 0.52, 0.82], at: [-RX + 0.08, 1.65, 0.3], color: "#e6dccb" },
      { box: [0.04, 0.3, 0.3], at: [-RX + 0.085, 1.62, 0.15], color: "#8dbf9f" },
      { box: [0.04, 0.22, 0.22], at: [-RX + 0.085, 1.72, 0.45], color: "#c97a52" },
    ],
  },
];

/** red-oxide cement floor (the classic old Tamil Nadu floor), worn and cracked */
function redOxideTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8c3a2a";
  g.fillRect(0, 0, 512, 512);
  let s = 61;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  for (let i = 0; i < 40; i++) {
    const r = 30 + rnd() * 100;
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grd.addColorStop(0, `rgba(190,150,120,${0.1 + rnd() * 0.15})`);
    grd.addColorStop(1, "rgba(190,150,120,0)");
    g.save();
    g.translate(rnd() * 512, rnd() * 512);
    g.fillStyle = grd;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  g.strokeStyle = "rgba(40,15,10,0.6)";
  for (let i = 0; i < 6; i++) {
    g.lineWidth = 1 + rnd();
    g.beginPath();
    let x = rnd() * 512;
    let y = rnd() * 512;
    g.moveTo(x, y);
    for (let k = 0; k < 10; k++) {
      x += (rnd() - 0.5) * 50;
      y += (rnd() - 0.3) * 40;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** the new floor: 600 mm marble-look tiles with fine grout lines */
function tileFloorTexture() {
  const marble = marbleTexture(5);
  const base = marble.image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) g.drawImage(base, x * 256, y * 256, 256, 256);
  g.strokeStyle = "rgba(120,112,100,0.8)";
  g.lineWidth = 3;
  for (let i = 0; i <= 512; i += 256) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 512);
    g.moveTo(0, i);
    g.lineTo(512, i);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set((2 * RX) / 1.2, (ZF - ZB) / 1.2);
  t.anisotropy = 4;
  marble.dispose();
  return t;
}

export const RENOVATION_SHOTS: { wide: [V3, V3][]; tall: [V3, V3][] } = {
  wide: [
    [[2.4, 2.4, 3.2], [-0.3, 0.9, -0.6]],
    [[2.0, 2.7, 3.0], [-0.3, 0.6, -0.6]],
    [[2.6, 2.2, 2.8], [-0.4, 0.8, -0.6]],
    [[0.4, 2.1, 3.9], [-0.2, 0.9, -0.6]],
  ],
  tall: [
    [[2.9, 3.0, 4.3], [-0.3, 0.9, -0.6]],
    [[2.5, 3.4, 4.0], [-0.3, 0.6, -0.6]],
    [[3.1, 2.8, 3.8], [-0.4, 0.8, -0.6]],
    [[0.4, 2.6, 5.2], [-0.2, 0.9, -0.6]],
  ],
};
/** "Before" / "After" tags either side of the divider */
export const RENOVATION_CHECKS: { at: V3; from: number; to: number; tag?: boolean }[] = [
  { at: [-0.85, 1.75, ZB + 0.4], from: REVEAL[0] + 0.6, to: S[3] + D[3] - 0.5, tag: true },
  { at: [0.75, 1.75, ZB + 0.4], from: REVEAL[0] + 0.6, to: S[3] + D[3] - 0.5, tag: true },
];

export default function Renovation({ clockRef }: { clockRef: Clock }) {
  const tex = useMemo(() => ({ old: oldWallTexture(), redoxide: redOxideTexture(), tiles: tileFloorTexture(), bare: cementTexture("#a7a49c", 71), marble: marbleTexture(9) }), []);
  // clipping: before keeps x ≤ split, after keeps x ≥ split
  const planes = useMemo(() => ({ old: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99), fresh: new THREE.Plane(new THREE.Vector3(1, 0, 0), 99) }), []);

  // materials: one dissolve material per part (old ones dissolve away top → down, new ones rise bottom → up)
  const built = useMemo(() => {
    const make = (p: Part, piece: Piece, plane: THREE.Plane) => {
      const map = p.map === "marble" ? tex.marble : p.map === "old" ? tex.old : p.map === "redoxide" ? tex.redoxide : null;
      const m = dissolveMaterial(
        {
          color: p.color,
          roughness: p.rough ?? 0.7,
          metalness: p.metal ?? 0,
          map,
          ...(p.gloss ? { clearcoat: 1, clearcoatRoughness: 0.1 } : {}),
        },
        new THREE.Vector3(0, 1, 0),
        -0.02,
        piece.top + 0.02,
        p.gloss
      );
      m.clippingPlanes = [plane];
      return m;
    };
    const old = OLD.map((pc) => pc.parts.map((p) => make(p, pc, planes.old)));
    const fresh = NEW.map((pc) => pc.parts.map((p) => make(p, pc, planes.fresh)));
    const wall = (map: THREE.Texture | null, color: string, plane: THREE.Plane) => {
      const m = dissolveMaterial({ map, color, roughness: 0.92 }, new THREE.Vector3(0, 1, 0), 0, RH);
      m.clippingPlanes = [plane];
      return m;
    };
    const floor = (map: THREE.Texture, plane: THREE.Plane, physical: boolean) => {
      const m = dissolveMaterial(
        { map, roughness: physical ? 0.2 : 0.8, ...(physical ? { clearcoat: 1, clearcoatRoughness: 0.08 } : {}) },
        new THREE.Vector3(1, 0, 0.5),
        -RX - 0.5,
        RX + 0.5,
        physical
      );
      m.clippingPlanes = [plane];
      return m;
    };
    return {
      old,
      fresh,
      oldWall: wall(tex.old, "#ffffff", planes.old),
      oldFloor: floor(tex.redoxide, planes.old, false),
      newBack: wall(null, "#8dbf9f", planes.fresh),
      newLeft: wall(null, "#f1ece1", planes.fresh),
      newFloor: floor(tex.tiles, planes.fresh, true),
      bare: new THREE.MeshStandardMaterial({ map: tex.bare, roughness: 0.95 }),
    };
  }, [tex, planes]);
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose());
      [...built.old.flat(), ...built.fresh.flat(), built.oldWall, built.oldFloor, built.newBack, built.newLeft, built.newFloor, built.bare].forEach((m) => m.dispose());
    },
    [tex, built]
  );

  const divider = useRef<THREE.Group>(null);
  const blueprint = useRef<THREE.LineBasicMaterial>(null);
  // everything the frame loop drives, gathered once on the first frame
  type Drive = { planes: { old: THREE.Plane; fresh: THREE.Plane }; old: Dissolve[][]; fresh: Dissolve[][]; oldWall: Dissolve; oldFloor: Dissolve; newBack: Dissolve; newLeft: Dissolve; newFloor: Dissolve };
  const drive = useRef<Drive | null>(null);

  useFrame(({ gl }) => {
    gl.localClippingEnabled = true;
    const t = clockRef.current?.t ?? 0;
    if (!drive.current) {
      const d = (m: THREE.Material) => m.userData.dissolve as Dissolve;
      drive.current = {
        planes,
        old: built.old.map((ps) => ps.map(d)),
        fresh: built.fresh.map((ps) => ps.map(d)),
        oldWall: d(built.oldWall),
        oldFloor: d(built.oldFloor),
        newBack: d(built.newBack),
        newLeft: d(built.newLeft),
        newFloor: d(built.newFloor),
      };
    }
    const dv = drive.current;

    // the divider: off to the right (all "before") until the reveal, then it sweeps left, settles in the middle
    const k1 = span(t, REVEAL[0], REVEAL[0] + 0.9);
    const k2 = span(t, REVEAL[1] - 0.7, REVEAL[1]);
    const inReveal = t >= REVEAL[0];
    const split = inReveal ? lerp(lerp(RX + 0.1, -0.15, k1), -RX - 0.1, k2) : 99;
    dv.planes.old.constant = inReveal ? split : 99;
    dv.planes.fresh.constant = inReveal ? -split : 99;
    if (divider.current) {
      divider.current.visible = inReveal && k2 < 0.999;
      divider.current.position.x = split;
    }

    // before: real at the start, stripped away in step 2, back (left of the divider) for the reveal
    dv.old.forEach((parts, i) => {
      const lag = i * 0.12;
      const p = inReveal ? 1 : 1 - span(t, STRIP[0] + lag, STRIP[0] + lag + 0.9);
      parts.forEach((m) => (m.uP.value = p));
    });
    dv.oldWall.uP.value = inReveal ? 1 : Math.min(span(t, 0.05, 0.8), 1 - span(t, STRIP[0] + 0.5, STRIP[1]));
    dv.oldFloor.uP.value = inReveal ? 1 : Math.min(span(t, 0.05, 0.7), 1 - span(t, STRIP[0] + 0.7, STRIP[1]));

    // after: floor, walls, then each piece rises
    dv.newFloor.uP.value = span(t, S[2] + 0.1, S[2] + 0.9);
    dv.newBack.uP.value = span(t, S[2] + 0.4, S[2] + 1.2);
    dv.newLeft.uP.value = span(t, S[2] + 0.5, S[2] + 1.3);
    dv.fresh.forEach((parts, i) => {
      const t0 = NEW[i].t0;
      parts.forEach((m) => (m.uP.value = span(t, t0, t0 + 0.6)));
    });

    // blueprint of the new layout: drawn during the strip, gone once the room is rebuilt
    if (blueprint.current) blueprint.current.opacity = span(t, STRIP[0] + 0.8, STRIP[1] + 0.3) * (1 - span(t, S[2] + 1.6, S[2] + 3.0));
  });

  // blueprint: furniture footprints + the 600 mm tile grid
  const bpGeo = useMemo(() => {
    const p: number[] = [];
    const y = 0.03;
    for (const pc of NEW) {
      if (!pc.foot) continue;
      const [x, z, w, d] = pc.foot;
      const x0 = x - w / 2;
      const x1 = x + w / 2;
      const z0 = z - d / 2;
      const z1 = z + d / 2;
      p.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
    }
    for (let x = -RX + 0.6; x < RX; x += 0.6) p.push(x, 0.02, ZB, x, 0.02, ZF);
    for (let z = ZB + 0.6; z < ZF; z += 0.6) p.push(-RX, 0.02, z, RX, 0.02, z);
    // window outline on the left wall
    const wx = -RX + 0.07;
    p.push(wx, 0.9, -1.05, wx, 1.9, -1.05, wx, 1.9, -1.05, wx, 1.9, -0.05, wx, 1.9, -0.05, wx, 0.9, -0.05, wx, 0.9, -0.05, wx, 0.9, -1.05);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(() => () => bpGeo.dispose(), [bpGeo]);

  const part = (p: Part, m: THREE.Material, key: string) => (
    <mesh key={key} position={p.at} rotation={p.rot ?? [0, 0, 0]} material={m} castShadow receiveShadow>
      {p.box ? <boxGeometry args={p.box} /> : p.ico ? <icosahedronGeometry args={[p.ico, 1]} /> : <cylinderGeometry args={[p.cyl![0], p.cyl![1], p.cyl![2], 24]} />}
    </mesh>
  );

  return (
    <group>
      {/* the bare structure: always there (it's what's left when the old finishes come off) */}
      <mesh position={[0, -0.12, (ZB + ZF) / 2]} material={built.bare} receiveShadow>
        <boxGeometry args={[2 * RX + 0.3, 0.24, ZF - ZB + 0.2]} />
      </mesh>
      <mesh position={[0, RH / 2, ZB - WT / 2]} material={built.bare} receiveShadow castShadow>
        <boxGeometry args={[2 * RX + 2 * WT, RH, WT]} />
      </mesh>
      <mesh position={[-RX - WT / 2, RH / 2, (ZB + ZF) / 2]} material={built.bare} receiveShadow castShadow>
        <boxGeometry args={[WT, RH, ZF - ZB]} />
      </mesh>

      {/* before: finishes */}
      <mesh position={[0, RH / 2, ZB + 0.004]} material={built.oldWall} receiveShadow>
        <planeGeometry args={[2 * RX, RH]} />
      </mesh>
      <mesh position={[-RX + 0.004, RH / 2, (ZB + ZF) / 2]} rotation-y={Math.PI / 2} material={built.oldWall} receiveShadow>
        <planeGeometry args={[ZF - ZB, RH]} />
      </mesh>
      <mesh position={[0, 0.004, (ZB + ZF) / 2]} rotation-x={-Math.PI / 2} material={built.oldFloor} receiveShadow>
        <planeGeometry args={[2 * RX, ZF - ZB]} />
      </mesh>
      {OLD.map((pc, i) => pc.parts.map((p, k) => part(p, built.old[i][k], `o${i}-${k}`)))}

      {/* after: finishes */}
      <mesh position={[0, RH / 2, ZB + 0.008]} material={built.newBack} receiveShadow>
        <planeGeometry args={[2 * RX, RH]} />
      </mesh>
      <mesh position={[-RX + 0.008, RH / 2, (ZB + ZF) / 2]} rotation-y={Math.PI / 2} material={built.newLeft} receiveShadow>
        <planeGeometry args={[ZF - ZB, RH]} />
      </mesh>
      <mesh position={[0, 0.008, (ZB + ZF) / 2]} rotation-x={-Math.PI / 2} material={built.newFloor} receiveShadow>
        <planeGeometry args={[2 * RX, ZF - ZB]} />
      </mesh>
      {NEW.map((pc, i) => pc.parts.map((p, k) => part(p, built.fresh[i][k], `n${i}-${k}`)))}

      {/* the before/after divider: a glowing sheet across the room */}
      <group ref={divider} visible={false}>
        <mesh position={[0, RH / 2 + 0.1, (ZB + ZF) / 2]}>
          <boxGeometry args={[0.006, RH + 0.2, ZF - ZB + 0.1]} />
          <meshBasicMaterial color="#ffe2b8" toneMapped={false} />
        </mesh>
        <mesh position={[0, RH / 2 + 0.1, (ZB + ZF) / 2]}>
          <boxGeometry args={[0.06, RH + 0.2, ZF - ZB + 0.1]} />
          <meshBasicMaterial color="#ffb36b" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>

      {/* blueprint of the new layout */}
      <lineSegments geometry={bpGeo}>
        <lineBasicMaterial ref={blueprint} color="#7fe3ff" transparent opacity={0} depthWrite={false} />
      </lineSegments>
    </group>
  );
}

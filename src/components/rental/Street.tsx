"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RentId } from "@/lib/site";
import { cementTexture } from "../construction/materials";
import { STARTS as S, span, type Clock, type V3 } from "./config";

/*
 * One evening street with three buildings for rent: a shop row, an office block and a house.
 * Each has the familiar red-and-white TO-LET board. The building being searched for plays the story:
 *   1 Your needs   its outline glows; the needs float beside it
 *   2 Shortlist    windows light up one by one; three matching units get a green pin
 *   3 Visit        the entrance opens (shutter rolls up · glass doors slide · front door swings) and the inside glows
 *   4 Move in      a key turns in the lock and the board flips from TO-LET to a green tick
 */

type Win = [number, number, number, number]; // x, y, w, h on the front face (local)
type Building = { x: number; w: number; h: number; d: number; windows: Win[]; picks: number[]; lock: V3; board: V3 };

const FRONT = 0.35;

export const BUILDINGS: Record<RentId, Building> = {
  commercial: {
    x: -2.75,
    w: 2.2,
    h: 2.5,
    d: 1.3,
    windows: [
      [-0.7, 1.75, 0.45, 0.55],
      [0, 1.75, 0.45, 0.55],
      [0.7, 1.75, 0.45, 0.55],
    ],
    picks: [0, 1, 2],
    lock: [0.22, 0.45, FRONT + 0.03],
    board: [0.95, 0, 0.85],
  },
  office: {
    x: 0,
    w: 1.9,
    h: 3.7,
    d: 1.4,
    windows: Array.from({ length: 16 }, (_, i): Win => {
      const c = i % 4;
      const r = Math.floor(i / 4);
      return [-0.66 + c * 0.44, 1.25 + r * 0.72, 0.36, 0.56];
    }),
    picks: [5, 10, 15],
    lock: [0.16, 0.5, FRONT + 0.03],
    board: [0.95, 0, 0.9],
  },
  residential: {
    x: 2.75,
    w: 2.1,
    h: 2.6,
    d: 1.5,
    windows: [
      [0.5, 0.75, 0.42, 0.5],
      [-0.55, 1.85, 0.42, 0.5],
      [0.45, 1.85, 0.42, 0.5],
    ],
    picks: [0, 1, 2],
    lock: [-0.12, 0.6, FRONT + 0.06],
    board: [-1.0, 0, 0.9],
  },
};

/** camera for each step, per building: [position, look at] — wide stages, then phones (pulled back) */
export function shotsFor(id: RentId): { wide: [V3, V3][]; tall: [V3, V3][] } {
  const b = BUILDINGS[id];
  const x = b.x;
  const mid = b.h * 0.5;
  const door = id === "residential" ? -0.15 : 0;
  const k = x + (door + b.board[0]) / 2; // move-in shot: the door and the board together
  return {
    wide: [
      [[x + 1.9, mid + 1.0, 5.0], [x, mid, 0]],
      [[x - 1.7, mid + 0.8, 4.6], [x, mid + 0.1, 0]],
      [[x + door + 1.0, 1.55, 3.9], [x + door, 1.0, 0.3]],
      [[k + 1.2, 1.7, 4.4], [k, 1.0, 0.4]],
    ],
    tall: [
      [[x + 2.3, mid + 1.4, 6.6], [x, mid, 0]],
      [[x - 2.1, mid + 1.2, 6.1], [x, mid + 0.1, 0]],
      [[x + door + 1.2, 1.8, 5.4], [x + door, 1.0, 0.3]],
      [[k + 1.4, 1.9, 6.0], [k, 1.0, 0.4]],
    ],
  };
}

/** where the "needs" tags float, and when */
export function needsFor(id: RentId): { at: V3; from: number; to: number; tag?: boolean }[] {
  const b = BUILDINGS[id];
  return [
    { at: [b.x - b.w / 2 - 0.05, b.h * 0.78, FRONT], from: 0.35, to: S[1] + 0.2, tag: true },
    { at: [b.x + b.w / 2 + 0.05, b.h * 0.55, FRONT], from: 0.55, to: S[1] + 0.2, tag: true },
    { at: [b.x, b.h + 0.25, 0], from: 0.75, to: S[1] + 0.2, tag: true },
  ];
}

/* ── textures ── */
function boardTexture(back: boolean) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 150;
  const g = c.getContext("2d")!;
  if (back) {
    g.fillStyle = "#173d32";
    g.fillRect(0, 0, 256, 150);
    g.strokeStyle = "#8dbf9f";
    g.lineWidth = 6;
    g.strokeRect(8, 8, 240, 134);
    g.strokeStyle = "#f5f2e9";
    g.lineWidth = 16;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(88, 78);
    g.lineTo(116, 104);
    g.lineTo(170, 46);
    g.stroke();
  } else {
    g.fillStyle = "#fbfaf6";
    g.fillRect(0, 0, 256, 150);
    g.strokeStyle = "#c8281e";
    g.lineWidth = 8;
    g.strokeRect(8, 8, 240, 134);
    g.fillStyle = "#c8281e";
    g.font = "900 62px Arial, Helvetica, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("TO-LET", 128, 78);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function shutterTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#9aa3a3";
  g.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 6) {
    const grd = g.createLinearGradient(0, y, 0, y + 6);
    grd.addColorStop(0, "#c3cacb");
    grd.addColorStop(0.6, "#8e9898");
    grd.addColorStop(1, "#6f7979");
    g.fillStyle = grd;
    g.fillRect(0, y, 64, 6);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.4, "rgba(255,255,255,0.35)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Box({ at, size, color, rough = 0.85, metal = 0, map }: { at: V3; size: V3; color: string; rough?: number; metal?: number; map?: THREE.Texture }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} map={map ?? null} />
    </mesh>
  );
}

/* ── the facades (static parts) ── */
function ShopRow({ shutter }: { shutter: THREE.Texture }) {
  const { w, h, d } = BUILDINGS.commercial;
  return (
    <group>
      <Box at={[0, h / 2, FRONT - d / 2]} size={[w, h, d]} color="#efe3c6" />
      {/* parapet + floor band */}
      <Box at={[0, h + 0.06, FRONT - d / 2]} size={[w + 0.06, 0.12, d + 0.06]} color="#e3d3ad" />
      <Box at={[0, 1.22, FRONT + 0.05]} size={[w + 0.04, 0.3, 0.1]} color="#3e7a5c" rough={0.6} />
      {/* pillars between the three bays */}
      {[-1.07, -0.36, 0.36, 1.07].map((x) => (
        <Box key={x} at={[x, 0.53, FRONT + 0.02]} size={[0.08, 1.06, 0.06]} color="#e3d3ad" />
      ))}
      {/* the two side shutters stay closed (the middle one is animated) */}
      {[-0.71, 0.71].map((x) => (
        <mesh key={x} position={[x, 0.52, FRONT + 0.005]} receiveShadow>
          <planeGeometry args={[0.62, 1.0]} />
          <meshStandardMaterial map={shutter} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function OfficeBlock() {
  const { w, h, d } = BUILDINGS.office;
  return (
    <group>
      <Box at={[0, h / 2, FRONT - d / 2]} size={[w, h, d]} color="#d7d9d4" rough={0.6} />
      <Box at={[0, h + 0.05, FRONT - d / 2]} size={[w + 0.06, 0.1, d + 0.06]} color="#c3c7c1" />
      {/* floor slabs showing on the facade */}
      {[1.0, 1.72, 2.44, 3.16].map((y) => (
        <Box key={y} at={[0, y - 0.1, FRONT + 0.02]} size={[w + 0.02, 0.06, 0.06]} color="#bfc3bd" />
      ))}
      {/* entrance canopy */}
      <Box at={[0, 1.0, FRONT + 0.25]} size={[1.0, 0.05, 0.5]} color="#173d32" rough={0.4} />
      <mesh position={[0, 0.48, FRONT + 0.004]}>
        <planeGeometry args={[0.9, 0.96]} />
        <meshStandardMaterial color="#20363b" roughness={0.1} metalness={0.3} />
      </mesh>
    </group>
  );
}

function House() {
  const { w, d } = BUILDINGS.residential;
  return (
    <group>
      {/* ground floor + first floor */}
      <Box at={[0, 0.7, FRONT - d / 2]} size={[w, 1.4, d]} color="#f2e9d6" />
      <Box at={[0.15, 1.95, FRONT - d / 2 - 0.1]} size={[w - 0.3, 1.1, d - 0.2]} color="#f2e9d6" />
      <Box at={[0, 1.42, FRONT - d / 2 + 0.1]} size={[w + 0.1, 0.08, d + 0.2]} color="#c97a52" rough={0.7} />
      {/* balcony + rail */}
      <Box at={[0.45, 1.5, FRONT + 0.12]} size={[0.9, 0.05, 0.25]} color="#e3d3ad" />
      <Box at={[0.45, 1.7, FRONT + 0.23]} size={[0.9, 0.03, 0.03]} color="#173d32" metal={0.4} />
      {/* parapet */}
      <Box at={[0.15, 2.56, FRONT - d / 2 - 0.1]} size={[w - 0.26, 0.12, d - 0.16]} color="#e3d3ad" />
      {/* step */}
      <Box at={[-0.12, 0.05, FRONT + 0.15]} size={[0.6, 0.1, 0.3]} color="#c9c2b3" />
      {/* plant */}
      <mesh position={[-0.75, 0.2, FRONT + 0.25]} castShadow>
        <cylinderGeometry args={[0.13, 0.1, 0.3, 14]} />
        <meshStandardMaterial color="#c97a52" />
      </mesh>
      <mesh position={[-0.75, 0.5, FRONT + 0.25]} castShadow>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#4f8a68" flatShading />
      </mesh>
    </group>
  );
}

/* ── one building with its story ── */
function Site({ id, active, clockRef, tex }: { id: RentId; active: boolean; clockRef: Clock; tex: { shutter: THREE.Texture; front: THREE.Texture; back: THREE.Texture; glow: THREE.Texture } }) {
  const b = BUILDINGS[id];
  const wins = useRef<THREE.InstancedMesh>(null);
  const pins = useRef<(THREE.Group | null)[]>([]);
  const board = useRef<THREE.Group>(null);
  const outline = useRef<THREE.LineBasicMaterial>(null);
  const inside = useRef<THREE.MeshBasicMaterial>(null);
  const key = useRef<THREE.Group>(null);
  const ent = useRef<(THREE.Object3D | null)[]>([]);
  const tmp = useRef<{ c: THREE.Color; dark: THREE.Color; warm: THREE.Color; pick: THREE.Color } | null>(null);

  // window quads (one instanced mesh)
  useLayoutEffect(() => {
    const m = wins.current;
    if (!m) return;
    const o = new THREE.Object3D();
    b.windows.forEach(([x, y, w, h], i) => {
      o.position.set(x, y, FRONT + 0.006);
      o.scale.set(w, h, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [b]);

  const edges = useMemo(() => {
    const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w + 0.04, b.h + 0.04, b.d + 0.04));
    g.translate(0, b.h / 2, FRONT - b.d / 2);
    return g;
  }, [b]);
  useEffect(() => () => edges.dispose(), [edges]);

  useFrame(({ clock }) => {
    const t = active ? (clockRef.current?.t ?? 0) : -1;
    const e = clock.elapsedTime;
    if (!tmp.current) tmp.current = { c: new THREE.Color(), dark: new THREE.Color("#1c2b2e"), warm: new THREE.Color("#ffc977"), pick: new THREE.Color("#c9ffd8") };
    const { c, dark, warm, pick } = tmp.current;

    // windows: idle buildings keep a lived-in pattern; the active one lights up window by window
    const m = wins.current;
    if (m) {
      b.windows.forEach((_, i) => {
        let k: number;
        if (!active) k = (i * 7 + b.windows.length) % 3 === 0 ? 0.55 : 0.08;
        else {
          const on = S[1] + 0.05 + (i / b.windows.length) * 0.9;
          k = t < S[1] ? 0.06 : span(t, on, on + 0.2);
        }
        c.copy(dark).lerp(warm, k);
        if (active && b.picks.includes(i) && t > S[1] + 1.1) c.lerp(pick, 0.35 + 0.15 * Math.sin(e * 4));
        m.setColorAt(i, c);
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }

    // pins over the three shortlisted units
    pins.current.forEach((p, i) => {
      if (!p) return;
      const k = active ? span(t, S[1] + 1.1 + i * 0.15, S[1] + 1.3 + i * 0.15) * (1 - span(t, S[2] + 0.15, S[2] + 0.45)) : 0;
      p.visible = k > 0.01;
      p.scale.setScalar(Math.max(0.0001, k * (1 + 0.08 * Math.sin(e * 5 + i))));
    });

    // the building outline glows while the needs are being taken
    if (outline.current) outline.current.opacity = active ? span(t, 0.1, 0.4) * (1 - span(t, S[1], S[1] + 0.4)) * (0.75 + 0.25 * Math.sin(e * 3)) : 0;

    // 3 · the entrance opens; the inside glows
    const open = active ? span(t, S[2] + 0.15, S[2] + 0.85) : 0;
    const [a, bb] = ent.current;
    if (id === "commercial" && a) {
      a.scale.y = Math.max(0.06, 1 - open * 0.94);
    } else if (id === "office" && a && bb) {
      a.position.x = -0.22 - open * 0.36;
      bb.position.x = 0.22 + open * 0.36;
    } else if (id === "residential" && a) {
      a.rotation.y = -open * 1.7;
    }
    if (inside.current) inside.current.color.setRGB(1, 0.8, 0.5).multiplyScalar(0.25 + open * 1.1);

    // 4 · the key: flies in, goes into the lock, turns
    const kg = key.current;
    if (kg) {
      const come = active ? span(t, S[3] + 0.05, S[3] + 0.4) : 0;
      const push = active ? span(t, S[3] + 0.4, S[3] + 0.6) : 0;
      const turn = active ? span(t, S[3] + 0.65, S[3] + 0.95) : 0;
      const gone = active ? span(t, S[3] + 1.2, S[3] + 1.5) : 1;
      kg.visible = come > 0.01 && gone < 0.99;
      kg.position.set(b.lock[0] + (1 - come) * 0.5, b.lock[1] + (1 - come) * 0.6, b.lock[2] + 0.18 - push * 0.12);
      kg.rotation.set(0, 0, turn * (Math.PI / 2) + (1 - come) * 1.2);
      kg.scale.setScalar(Math.max(0.0001, 1 - gone));
    }

    // the board flips from TO-LET to the green tick
    if (board.current) {
      const flip = active ? span(t, S[3] + 0.95, S[3] + 1.45) : 0;
      board.current.rotation.y = flip * Math.PI;
    }
  });

  return (
    <group position={[b.x, 0, 0]}>
      {id === "commercial" ? <ShopRow shutter={tex.shutter} /> : id === "office" ? <OfficeBlock /> : <House />}

      {/* windows */}
      <instancedMesh ref={wins} args={[undefined, undefined, b.windows.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* the entrance + its warm inside */}
      {id === "commercial" && (
        <>
          <mesh position={[0, 0.52, FRONT - 0.05]}>
            <planeGeometry args={[0.62, 1.0]} />
            <meshBasicMaterial ref={inside} toneMapped={false} />
          </mesh>
          <group
            ref={(el) => {
              ent.current[0] = el;
            }}
            position={[0, 1.02, FRONT + 0.01]}
          >
            <mesh position={[0, -0.5, 0]} receiveShadow>
              <planeGeometry args={[0.62, 1.0]} />
              <meshStandardMaterial map={tex.shutter} roughness={0.5} metalness={0.4} />
            </mesh>
          </group>
        </>
      )}
      {id === "office" && (
        <>
          <mesh position={[0, 0.48, FRONT - 0.04]}>
            <planeGeometry args={[0.86, 0.92]} />
            <meshBasicMaterial ref={inside} toneMapped={false} />
          </mesh>
          {[0, 1].map((k) => (
            <mesh
              key={k}
              ref={(el) => {
                ent.current[k] = el;
              }}
              position={[k ? 0.22 : -0.22, 0.48, FRONT + 0.012]}
            >
              <boxGeometry args={[0.43, 0.92, 0.02]} />
              <meshStandardMaterial color="#9fc4cc" transparent opacity={0.55} roughness={0.05} metalness={0.2} />
            </mesh>
          ))}
        </>
      )}
      {id === "residential" && (
        <>
          <mesh position={[-0.12, 0.55, FRONT - 0.03]}>
            <planeGeometry args={[0.46, 1.0]} />
            <meshBasicMaterial ref={inside} toneMapped={false} />
          </mesh>
          {/* door, hinged on its left edge */}
          <group
            ref={(el) => {
              ent.current[0] = el;
            }}
            position={[-0.35, 0, FRONT + 0.02]}
          >
            <mesh position={[0.23, 0.55, 0]} castShadow>
              <boxGeometry args={[0.46, 1.0, 0.04]} />
              <meshStandardMaterial color="#7a4e33" roughness={0.5} />
            </mesh>
            <mesh position={[0.4, 0.58, 0.03]}>
              <sphereGeometry args={[0.025, 10, 8]} />
              <meshStandardMaterial color="#d8c08a" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        </>
      )}

      {/* glowing outline (needs step) */}
      <lineSegments geometry={edges}>
        <lineBasicMaterial ref={outline} color="#7fe3ff" transparent opacity={0} depthWrite={false} />
      </lineSegments>

      {/* shortlist pins */}
      {b.picks.map((wi, i) => {
        const [x, y, , h] = b.windows[wi];
        return (
          <group
            key={i}
            ref={(el) => {
              pins.current[i] = el;
            }}
            position={[x, y + h / 2 + 0.2, FRONT + 0.15]}
            visible={false}
          >
            <mesh>
              <sphereGeometry args={[0.06, 16, 12]} />
              <meshBasicMaterial color="#8dffb0" toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.1, 0]} rotation-x={Math.PI}>
              <coneGeometry args={[0.035, 0.09, 12]} />
              <meshBasicMaterial color="#8dffb0" toneMapped={false} />
            </mesh>
            <sprite scale={0.45}>
              <spriteMaterial map={tex.glow} color="#5dff95" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          </group>
        );
      })}

      {/* the key */}
      <group ref={key} visible={false}>
        <mesh position={[0, 0, 0.11]}>
          <torusGeometry args={[0.045, 0.014, 10, 24]} />
          <meshStandardMaterial color="#e2b04a" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.03]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.009, 0.009, 0.12, 8]} />
          <meshStandardMaterial color="#e2b04a" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0.012, 0, -0.01]}>
          <boxGeometry args={[0.02, 0.008, 0.03]} />
          <meshStandardMaterial color="#e2b04a" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>

      {/* TO-LET board on a post (front: TO-LET · back: green tick) */}
      <group position={b.board}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 1.1, 8]} />
          <meshStandardMaterial color="#5a5f61" metalness={0.5} roughness={0.5} />
        </mesh>
        <group ref={board} position={[0, 1.1, 0.03]}>
          <mesh position={[0, 0, 0.006]}>
            <planeGeometry args={[0.62, 0.36]} />
            <meshStandardMaterial map={tex.front} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, -0.006]} rotation-y={Math.PI}>
            <planeGeometry args={[0.62, 0.36]} />
            <meshStandardMaterial map={tex.back} roughness={0.6} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.64, 0.38, 0.008]} />
            <meshStandardMaterial color="#d8dcda" metalness={0.4} roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** the whole street: road, footpath, lamps, and the three buildings */
export default function Street({ clockRef, focus }: { clockRef: Clock; focus: RentId }) {
  const tex = useMemo(
    () => ({ shutter: shutterTexture(), front: boardTexture(false), back: boardTexture(true), glow: glowTexture(), road: cementTexture("#3a3f3c", 81), path: cementTexture("#b9b2a3", 82) }),
    []
  );
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  const lamps: number[] = [-4.2, -1.4, 1.4, 4.2];

  return (
    <group>
      {/* footpath + kerb + road with a dashed centre line */}
      <mesh position={[0, 0.04, 0.75]} receiveShadow>
        <boxGeometry args={[12, 0.08, 0.8]} />
        <meshStandardMaterial map={tex.path} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.02, 2.1]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[12, 1.9]} />
        <meshStandardMaterial map={tex.road} roughness={0.9} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-5.5 + i, -0.015, 2.1]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.5, 0.05]} />
          <meshStandardMaterial color="#e8e2d4" roughness={0.6} />
        </mesh>
      ))}
      {/* street lamps */}
      {lamps.map((x) => (
        <group key={x} position={[x, 0.08, 1.05]}>
          <mesh position={[0, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.035, 2.0, 8]} />
            <meshStandardMaterial color="#2b2f30" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.0, -0.12]}>
            <boxGeometry args={[0.18, 0.05, 0.3]} />
            <meshStandardMaterial color="#2b2f30" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.97, -0.16]}>
            <boxGeometry args={[0.14, 0.02, 0.2]} />
            <meshBasicMaterial color="#ffe3a8" toneMapped={false} />
          </mesh>
          <sprite position={[0, 1.9, -0.16]} scale={0.9}>
            <spriteMaterial map={tex.glow} color="#ffcf86" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}

      {(["commercial", "office", "residential"] as RentId[]).map((id) => (
        <Site key={id} id={id} active={id === focus} clockRef={clockRef} tex={tex} />
      ))}
    </group>
  );
}


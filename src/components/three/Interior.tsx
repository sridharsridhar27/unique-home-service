"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ServiceId } from "@/lib/site";
import { C } from "./palette";
import { Particles, hash, useLevel } from "./Fx";

/*
 * Rooms + appliances inside the house (house-local coordinates).
 * The house group sits at (-0.25, 0.05, -0.15) in the island.
 *
 *   Main pavilion  x -0.96 → 0.40   Right wing  x 0.26 → 1.02
 *   ┌──────────────────────────┬──────────────┐  back (z ≈ -0.75)
 *   │ fridge  stove+chimney    │ AC over RO   │
 *   │ basin (plumbing)         │ washing m/c  │
 *   │                          │              │
 *   │ study desk + laptop sofa │ bathroom     │
 *   └──────────────────────────┴──────────────┘  front (z ≈ +0.75)
 */

const APPLIANCE = "#f2f4f0";
const STEEL = "#c3cec7";
const DARK_GLASS = "#1c2a25";
const INNER_WALL = "#f1ede3";
const FLOOR = "#e6dccb";
const FLAME = "#79b8ff";
const COOL = "#d8f2e8";

type On = { on: boolean };

/* ───────────── Rooms ───────────── */

function Rooms() {
  return (
    <group>
      {/* floors */}
      <mesh position={[-0.28, 0.13, 0]}>
        <boxGeometry args={[1.3, 0.02, 1.5]} />
        <meshStandardMaterial color={FLOOR} roughness={0.7} />
      </mesh>
      <mesh position={[0.64, 0.13, -0.04]}>
        <boxGeometry args={[0.72, 0.02, 1.38]} />
        <meshStandardMaterial color={FLOOR} roughness={0.7} />
      </mesh>
      {/* inner back + left walls (stay solid when the outer shell turns to glass) */}
      <mesh position={[-0.28, 0.77, -0.75]}>
        <boxGeometry args={[1.3, 1.26, 0.025]} />
        <meshStandardMaterial color={INNER_WALL} roughness={0.8} />
      </mesh>
      <mesh position={[0.64, 0.87, -0.72]}>
        <boxGeometry args={[0.72, 1.46, 0.025]} />
        <meshStandardMaterial color={INNER_WALL} roughness={0.8} />
      </mesh>
      <mesh position={[-0.945, 0.77, 0]}>
        <boxGeometry args={[0.025, 1.26, 1.5]} />
        <meshStandardMaterial color={INNER_WALL} roughness={0.8} />
      </mesh>
      {/* partition between kitchen and the right wing */}
      <mesh position={[0.31, 0.72, -0.42]}>
        <boxGeometry args={[0.025, 1.16, 0.62]} />
        <meshStandardMaterial color={INNER_WALL} roughness={0.8} />
      </mesh>
      {/* rug + sofa in the living area */}
      <mesh position={[0.0, 0.142, 0.38]}>
        <boxGeometry args={[0.5, 0.006, 0.34]} />
        <meshStandardMaterial color={C.pale} roughness={0.95} />
      </mesh>
      <group position={[0.02, 0.14, 0.6]}>
        <RoundedBox args={[0.48, 0.1, 0.18]} radius={0.03} smoothness={3} position={[0, 0.07, 0]}>
          <meshStandardMaterial color={C.deepSage} roughness={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.48, 0.16, 0.06]} radius={0.03} smoothness={3} position={[0, 0.16, 0.07]}>
          <meshStandardMaterial color={C.deepSage} roughness={0.8} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** drips falling from the joint while `leak.current` is true */
function LeakDrips({ leak }: { leak: { current: boolean } }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useRef(new THREE.Object3D());
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = leak.current;
    if (!m.visible) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < 4; i++) {
      const k = (t * 2.2 + i / 4) % 1;
      dummy.current.position.set(-0.03 + 0.01, 0.22 - k * 0.09, 0.035);
      dummy.current.scale.set(0.007, 0.007 * (1 + k * 0.8), 0.007);
      dummy.current.updateMatrix();
      m.setMatrixAt(i, dummy.current.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 4]} visible={false} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color={COOL} toneMapped={false} />
    </instancedMesh>
  );
}

/* ───────────── 2. Plumbing — wash basin + exposed pipes on the left wall ───────────── */

function Basin({ plumbing }: { plumbing: boolean }) {
  const stream = useRef<THREE.Mesh>(null);
  const wrench = useRef<THREE.Group>(null);
  const level = useLevel(plumbing, 5);
  const t0 = useRef({ on: false, start: 0 });
  const leak = useRef(false);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (t0.current.on !== plumbing) t0.current = { on: plumbing, start: t };
    const s = plumbing ? t - t0.current.start : -1;
    // 0–0.9s: joint drips · wrench tightens it · then the tap runs clean
    leak.current = s >= 0 && s < 0.9;
    const w = wrench.current;
    if (w) {
      w.visible = s >= 0;
      w.rotation.x = s < 0.9 ? Math.sin(t * 10) * 0.5 : 0.5;
    }
    const st = stream.current;
    if (!st) return;
    const flow = s < 0.9 ? 0 : Math.min(1, (level.current ?? 0) * ((s - 0.9) / 0.3));
    st.visible = flow > 0.02;
    st.scale.set(1, Math.max(0.001, flow), 1);
  });

  return (
    <group position={[-0.86, 0.14, -0.12]}>
      {/* mirror */}
      <mesh position={[-0.075, 0.66, 0]}>
        <boxGeometry args={[0.012, 0.3, 0.26]} />
        <meshStandardMaterial color="#e5f2ee" metalness={0.6} roughness={0.08} />
      </mesh>
      {/* vanity slab + basin */}
      <RoundedBox args={[0.24, 0.04, 0.36]} radius={0.01} smoothness={2} position={[0.01, 0.42, 0]}>
        <meshStandardMaterial color={C.ivory} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0.03, 0.455, 0]}>
        <cylinderGeometry args={[0.095, 0.075, 0.05, 32, 1, true]} />
        <meshStandardMaterial color="#ffffff" roughness={0.15} side={THREE.DoubleSide} />
      </mesh>
      {/* tap */}
      <mesh position={[-0.07, 0.5, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.09, 10]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-0.04, 0.54, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.008, 0.008, 0.07, 10]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* running water */}
      <mesh ref={stream} position={[-0.006, 0.505, 0]} visible={false}>
        <cylinderGeometry args={[0.006, 0.009, 0.07, 10]} />
        <meshStandardMaterial color={COOL} transparent opacity={0.75} roughness={0.05} />
      </mesh>
      {/* exposed pipes under the basin (trap + wall elbow) */}
      <mesh position={[0.03, 0.31, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.2, 12]} />
        <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0.03, 0.2, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.035, 0.014, 10, 16, Math.PI]} />
        <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[-0.03, 0.235, 0.035]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.014, 0.014, 0.1, 12]} />
        <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.25} />
      </mesh>
      {/* cold/hot supply lines */}
      {[-0.08, 0.08].map((z) => (
        <mesh key={z} position={[-0.055, 0.3, z]}>
          <cylinderGeometry args={[0.008, 0.008, 0.22, 8]} />
          <meshStandardMaterial color={z < 0 ? C.deepSage : C.sage} metalness={0.4} roughness={0.3} />
        </mesh>
      ))}
      {/* the wrench on the leaking joint */}
      <group ref={wrench} position={[-0.03, 0.235, 0.035]} visible={false}>
        <mesh rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.022, 0.007, 8, 18, Math.PI * 1.5]} />
          <meshStandardMaterial color={C.deepSage} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.075, 0]}>
          <boxGeometry args={[0.012, 0.12, 0.022]} />
          <meshStandardMaterial color={C.deepSage} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.125, 0]}>
          <boxGeometry args={[0.016, 0.04, 0.026]} />
          <meshStandardMaterial color={C.glow} roughness={0.6} />
        </mesh>
      </group>
      {/* drips from the joint (stop once it's tightened) */}
      <LeakDrips leak={leak} />
      {/* plumbing: water moving through the pipes */}
      <Particles
        on={plumbing}
        count={7}
        life={1.2}
        size={0.012}
        color={COOL}
        glow
        path={(k) => (k < 0.5 ? [0.03, 0.41 - k * 0.4, 0] : [0.03 - (k - 0.5) * 0.18, 0.22, 0.035])}
      />
    </group>
  );
}

/* ───────────── Bathroom cleaning — "grimy → spotless" (right wing, front) ─────────────
 * Tiled wall + floor, toilet, shower with glass screen.
 * When featured: stains fade while a sponge scrubs the tiles in a zig-zag, a squeegee
 * wipes the fogged shower glass clear, foam rises and sparkles pop on the clean tiles.
 */
const BATH_WALL_X = 0.975; // inner face of the wing's right wall

function useTileTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f6f4ee";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "#cbd8cf";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 62, 62);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/** dirty patches: [y, z] on the tile wall */
const WALL_STAINS: [number, number, number][] = [
  [0.42, 0.06, 0.05],
  [0.7, 0.2, 0.065],
  [0.5, 0.34, 0.045],
  [0.86, 0.09, 0.04],
  [0.3, 0.26, 0.05],
];
/** dirty patches: [x, z] on the floor */
const FLOOR_STAINS: [number, number, number][] = [
  [0.62, 0.18, 0.07],
  [0.78, 0.42, 0.06],
  [0.5, 0.48, 0.05],
];

function Bathroom({ on }: On) {
  const tiles = useTileTexture();
  const floorTiles = useMemo(() => {
    const t = tiles.clone();
    t.repeat.set(7, 6);
    t.needsUpdate = true;
    return t;
  }, [tiles]);
  const wallTiles = useMemo(() => {
    const t = tiles.clone();
    t.repeat.set(6, 11);
    t.needsUpdate = true;
    return t;
  }, [tiles]);

  const level = useLevel(on, 2.6);
  const stains = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const sponge = useRef<THREE.Group>(null);
  const fog = useRef<THREE.Group>(null);
  const squeegee = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const lv = level.current ?? 0;
    const t = clock.elapsedTime;
    // stains fade away
    stains.current.forEach((m, i) => {
      if (m) m.opacity = 0.5 * (1 - THREE.MathUtils.clamp(lv * 1.4 - i * 0.05, 0, 1));
    });
    // sponge scrubs in a zig-zag across the tiles
    const sp = sponge.current;
    if (sp) {
      sp.visible = lv > 0.03 && lv < 0.995;
      const zig = Math.abs(((t * 1.6) % 2) - 1); // 0..1..0
      sp.position.set(BATH_WALL_X - 0.025, 0.32 + lv * 0.55, 0.04 + zig * 0.36);
      sp.rotation.x = Math.sin(t * 12) * 0.25;
    }
    // squeegee wipes the fogged glass clear (left → right)
    if (fog.current) fog.current.scale.x = Math.max(0.001, 1 - lv);
    if (squeegee.current) {
      squeegee.current.visible = lv > 0.03 && lv < 0.97;
      squeegee.current.position.x = 0.75 + lv * 0.22;
    }
  });

  const stainMat = (i: number) => {
    return (
      <meshBasicMaterial
        ref={(m) => {
          stains.current[i] = m;
        }}
        color="#7a7f64"
        transparent
        opacity={0.5}
        depthWrite={false}
      />
    );
  };

  return (
    <group>
      {/* tiled floor */}
      <mesh position={[0.64, 0.142, 0.31]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.68, 0.64]} />
        <meshStandardMaterial map={floorTiles} roughness={0.35} />
      </mesh>
      {/* tiled wall (inside the right wall) */}
      <mesh position={[BATH_WALL_X, 0.74, 0.31]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[0.66, 1.2]} />
        <meshStandardMaterial map={wallTiles} roughness={0.3} />
      </mesh>

      {/* stains on the wall + floor */}
      {WALL_STAINS.map(([y, z, r], i) => (
        <mesh key={`w${i}`} position={[BATH_WALL_X - 0.004, y, z]} rotation-y={-Math.PI / 2}>
          <circleGeometry args={[r, 20]} />
          {stainMat(i)}
        </mesh>
      ))}
      {FLOOR_STAINS.map(([x, z, r], i) => (
        <mesh key={`f${i}`} position={[x, 0.146, z]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[r, 20]} />
          {stainMat(WALL_STAINS.length + i)}
        </mesh>
      ))}

      {/* toilet against the tiled wall */}
      <group position={[0.86, 0.14, 0.48]}>
        <RoundedBox args={[0.08, 0.18, 0.2]} radius={0.015} smoothness={3} position={[0.075, 0.3, 0]}>
          <meshStandardMaterial color="#ffffff" roughness={0.15} />
        </RoundedBox>
        <mesh position={[-0.02, 0.1, 0]} scale={[1.25, 1, 0.95]}>
          <cylinderGeometry args={[0.08, 0.055, 0.2, 24]} />
          <meshStandardMaterial color="#ffffff" roughness={0.15} />
        </mesh>
        <mesh position={[-0.02, 0.205, 0]} rotation-x={Math.PI / 2} scale={[1.25, 0.95, 1]}>
          <torusGeometry args={[0.07, 0.014, 10, 28]} />
          <meshStandardMaterial color={C.pale} roughness={0.3} />
        </mesh>
        <mesh position={[-0.03, 0.18, 0]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.065, 24]} />
          {stainMat(WALL_STAINS.length + FLOOR_STAINS.length)}
        </mesh>
      </group>

      {/* shower: head + pipe on the tiled wall, glass screen */}
      <mesh position={[BATH_WALL_X - 0.01, 0.82, 0.1]}>
        <cylinderGeometry args={[0.008, 0.008, 0.5, 8]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[BATH_WALL_X - 0.05, 1.06, 0.1]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.007, 0.007, 0.08, 8]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[BATH_WALL_X - 0.1, 1.05, 0.1]}>
        <cylinderGeometry args={[0.045, 0.03, 0.02, 24]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* shower tray */}
      <mesh position={[0.86, 0.15, 0.1]}>
        <boxGeometry args={[0.23, 0.02, 0.17]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      {/* clear glass screen */}
      <mesh position={[0.86, 0.6, 0.195]}>
        <boxGeometry args={[0.23, 0.88, 0.006]} />
        <meshStandardMaterial color="#e7f5f1" transparent opacity={0.22} roughness={0.02} metalness={0.2} />
      </mesh>
      <mesh position={[0.86, 1.045, 0.195]}>
        <boxGeometry args={[0.23, 0.012, 0.012]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* fog on the glass — shrinks towards the wall as the squeegee wipes */}
      <group ref={fog} position={[0.975, 0.6, 0.2]}>
        <mesh position={[-0.115, 0, 0]}>
          <planeGeometry args={[0.23, 0.86]} />
          <meshBasicMaterial color="#dfe6dd" transparent opacity={0.6} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* squeegee */}
      <mesh ref={squeegee} position={[0.75, 0.6, 0.21]} visible={false}>
        <boxGeometry args={[0.012, 0.84, 0.02]} />
        <meshStandardMaterial color={C.forest} roughness={0.4} />
      </mesh>

      {/* scrubbing sponge */}
      <group ref={sponge} visible={false}>
        <RoundedBox args={[0.035, 0.06, 0.09]} radius={0.012} smoothness={2}>
          <meshStandardMaterial color={C.glow} roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.012, 0.06, 0.09]} radius={0.005} smoothness={2} position={[0.02, 0, 0]}>
          <meshStandardMaterial color={C.deepSage} roughness={0.9} />
        </RoundedBox>
      </group>

      {/* foam rising from the floor + toilet */}
      <Particles
        on={on}
        count={16}
        life={1.6}
        size={0.02}
        color="#ffffff"
        opacity={0.85}
        path={(k, i) => [0.5 + hash(i) * 0.42, 0.16 + k * 0.32, 0.05 + hash(i + 4) * 0.5]}
      />
      {/* sparkles popping on the clean tiles */}
      <Particles
        on={on}
        count={10}
        life={0.9}
        size={0.016}
        color="#ffffff"
        glow
        path={(k, i) => [BATH_WALL_X - 0.02, 0.3 + hash(i) * 0.8, 0.04 + hash(i + 2) * 0.55 + k * 0.01]}
      />
    </group>
  );
}

/* ───────────── 3. AC & RO — "Cool air + Pure water" wall (right wing, back wall) ─────────────
 * AC on top, RO purification line directly below → both always in one frame.
 * AC: flap opens, display turns cool, 3 swaying ribbons of cool air + frost sparkles + cool glow.
 * RO: water travels through sediment → carbon → membrane → UV (glows) → tank (fills) → tap → glass (fills).
 */
const WING_WALL_Z = -0.7; // inner face of the wing's back wall
const ICE = "#bfeaf0";
const UV = "#7ff3ff";
const RO_X = 0.82; // centre of the RO line
const DISPLAY_WARM = new THREE.Color(C.glow);
const DISPLAY_COOL = new THREE.Color(ICE);
const CART_Y = 0.98; // filter cartridges centre height
const TANK_Y = 0.7;
const SHELF_Y = 0.43;

/** water path through the RO: inlet → 3 cartridges → UV → down into the tank */
const roPath = (k: number): [number, number, number] => {
  const z = WING_WALL_Z + 0.06;
  const xs = [0.66, 0.73, 0.82, 0.91, 0.97];
  if (k < 0.8) {
    const seg = k / 0.8; // across the cartridges
    const x = xs[0] + seg * (xs[4] - xs[0]);
    const dip = Math.abs(Math.sin(seg * Math.PI * 3)) * 0.13; // down-and-up through each cartridge
    return [x, CART_Y + 0.08 - dip, z];
  }
  const seg = (k - 0.8) / 0.2; // drop from UV into the tank
  return [0.97 - seg * 0.12, CART_Y - 0.02 - seg * (CART_Y - TANK_Y - 0.06), z];
};

function Cartridge({ x, core, band }: { x: number; core: string; band?: string }) {
  return (
    <group position={[x, CART_Y, WING_WALL_Z + 0.06]}>
      {/* clear housing */}
      <mesh>
        <cylinderGeometry args={[0.03, 0.03, 0.2, 20]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.28} roughness={0.05} depthWrite={false} />
      </mesh>
      {/* filter media */}
      <mesh>
        <cylinderGeometry args={[0.019, 0.019, 0.17, 16]} />
        <meshStandardMaterial color={core} roughness={0.8} />
      </mesh>
      {band &&
        [-0.05, 0, 0.05].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.0205, 0.0205, 0.012, 16]} />
            <meshStandardMaterial color={band} roughness={0.6} />
          </mesh>
        ))}
      {/* cap */}
      <mesh position={[0, 0.105, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.02, 20]} />
        <meshStandardMaterial color={APPLIANCE} roughness={0.3} />
      </mesh>
    </group>
  );
}

function AcRo({ on }: On) {
  const level = useLevel(on, 3.4);
  const flap = useRef<THREE.Mesh>(null);
  const display = useRef<THREE.MeshStandardMaterial>(null);
  const coolGlow = useRef<THREE.MeshBasicMaterial>(null);
  const uv = useRef<THREE.MeshStandardMaterial>(null);
  const tankWater = useRef<THREE.Mesh>(null);
  const glassWater = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const pureLed = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const lv = level.current ?? 0;
    const t = clock.elapsedTime;
    // AC
    if (flap.current) flap.current.rotation.x = lv * 0.75;
    if (display.current) {
      display.current.emissive.copy(DISPLAY_WARM).lerp(DISPLAY_COOL, lv);
      display.current.emissiveIntensity = 0.6 + lv * 1.6;
    }
    if (coolGlow.current) coolGlow.current.opacity = 0.16 * lv;
    // RO
    if (uv.current) uv.current.emissiveIntensity = lv * (2.2 + Math.sin(t * 9) * 0.3);
    if (tankWater.current) {
      const fill = 0.35 + lv * 0.55;
      tankWater.current.scale.y = fill;
      tankWater.current.position.y = TANK_Y - 0.075 + (0.15 * fill) / 2;
    }
    const pour = THREE.MathUtils.clamp(lv * 1.6 - 0.4, 0, 1);
    if (stream.current) {
      stream.current.visible = pour > 0.02 && pour < 0.98;
      stream.current.scale.y = Math.max(0.001, pour);
    }
    if (glassWater.current) {
      const g = THREE.MathUtils.clamp(lv * 1.4 - 0.45, 0.02, 1);
      glassWater.current.scale.y = g;
      glassWater.current.position.y = SHELF_Y + 0.012 + (0.06 * g) / 2;
    }
    if (pureLed.current) pureLed.current.emissiveIntensity = 0.3 + lv * 2.2;
  });

  return (
    <group>
      {/* ═══════════ Split AC ═══════════ */}
      <group position={[0.7, 1.26, WING_WALL_Z + 0.06]}>
        <RoundedBox args={[0.5, 0.13, 0.11]} radius={0.04} smoothness={5}>
          <meshStandardMaterial color={APPLIANCE} roughness={0.22} />
        </RoundedBox>
        {/* sleek front panel line + intake grille */}
        <mesh position={[0, 0.035, 0.056]}>
          <boxGeometry args={[0.46, 0.003, 0.002]} />
          <meshStandardMaterial color={STEEL} />
        </mesh>
        {[-0.015, -0.005].map((y) => (
          <mesh key={y} position={[0, y + 0.06, 0]}>
            <boxGeometry args={[0.44, 0.002, 0.1]} />
            <meshStandardMaterial color={C.pale} />
          </mesh>
        ))}
        {/* temperature display (warm → cool) */}
        <mesh position={[0.17, 0.012, 0.057]}>
          <boxGeometry args={[0.06, 0.02, 0.002]} />
          <meshStandardMaterial ref={display} color="#0f1f1a" emissive={C.glow} emissiveIntensity={0.6} toneMapped={false} />
        </mesh>
        {/* swing flap */}
        <mesh ref={flap} position={[0, -0.058, 0.045]}>
          <boxGeometry args={[0.44, 0.008, 0.04]} />
          <meshStandardMaterial color={APPLIANCE} roughness={0.25} />
        </mesh>
        {/* cool-air glow spreading below */}
        <mesh position={[0, -0.32, 0.22]} rotation-x={-0.55}>
          <planeGeometry args={[0.55, 0.55]} />
          <meshBasicMaterial
            ref={coolGlow}
            color={ICE}
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        {/* 3 swaying ribbons of cool air */}
        {[-0.14, 0, 0.14].map((x0, r) => (
          <Particles
            key={x0}
            on={on}
            count={12}
            life={1.4}
            size={0.012}
            color={ICE}
            glow
            opacity={0.85}
            path={(k, i) => [
              x0 + Math.sin(k * 5 + r * 2 + i * 0.3) * 0.04,
              -0.07 - k * 0.38 - k * k * 0.12,
              0.06 + k * 0.42,
            ]}
          />
        ))}
        {/* frost sparkles */}
        <Particles
          on={on}
          count={8}
          life={1.1}
          size={0.008}
          color="#ffffff"
          glow
          path={(k, i) => [(hash(i) - 0.5) * 0.5, -0.12 - hash(i + 1) * 0.3 - k * 0.05, 0.12 + hash(i + 2) * 0.3]}
        />
      </group>
      {/* refrigerant pipes running down the wall from the AC */}
      <mesh position={[0.93, 1.12, WING_WALL_Z + 0.012]}>
        <boxGeometry args={[0.02, 0.2, 0.012]} />
        <meshStandardMaterial color={C.pale} roughness={0.5} />
      </mesh>

      {/* ═══════════ RO purification line ═══════════ */}
      {/* wall bracket */}
      <mesh position={[RO_X, CART_Y + 0.13, WING_WALL_Z + 0.02]}>
        <boxGeometry args={[0.38, 0.03, 0.04]} />
        <meshStandardMaterial color={C.forest} roughness={0.4} metalness={0.3} />
      </mesh>
      {/* inlet + connecting tube across the tops */}
      <mesh position={[RO_X, CART_Y + 0.1, WING_WALL_Z + 0.06]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.006, 0.006, 0.34, 8]} />
        <meshStandardMaterial color={C.pale} transparent opacity={0.7} />
      </mesh>
      {/* stage 1 sediment · stage 2 carbon · stage 3 membrane */}
      <Cartridge x={0.7} core="#e6d8b8" />
      <Cartridge x={0.79} core="#2a3833" />
      <Cartridge x={0.88} core="#ffffff" band={C.sage} />
      {/* stage 4 UV chamber */}
      <group position={[0.96, CART_Y, WING_WALL_Z + 0.06]}>
        <mesh>
          <cylinderGeometry args={[0.022, 0.022, 0.2, 16]} />
          <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[0.012, 0.15, 0.016]} />
          <meshStandardMaterial ref={uv} color="#0f2a2e" emissive={UV} emissiveIntensity={0} toneMapped={false} />
        </mesh>
      </group>
      {/* water travelling through every stage */}
      <Particles on={on} count={14} life={2} size={0.009} color={UV} glow path={roPath} />

      {/* storage tank (clear) with rising water */}
      <group>
        <RoundedBox args={[0.2, 0.17, 0.09]} radius={0.015} smoothness={3} position={[RO_X, TANK_Y, WING_WALL_Z + 0.06]}>
          <meshStandardMaterial color="#ffffff" transparent opacity={0.3} roughness={0.05} depthWrite={false} />
        </RoundedBox>
        <mesh ref={tankWater} position={[RO_X, TANK_Y - 0.05, WING_WALL_Z + 0.06]} scale={[1, 0.35, 1]}>
          <boxGeometry args={[0.18, 0.15, 0.075]} />
          <meshStandardMaterial color={C.water} transparent opacity={0.65} roughness={0.05} />
        </mesh>
        {/* "pure" LED + logo drop */}
        <mesh position={[RO_X + 0.07, TANK_Y + 0.07, WING_WALL_Z + 0.108]}>
          <sphereGeometry args={[0.007, 8, 8]} />
          <meshStandardMaterial ref={pureLed} color={C.sage} emissive="#7dffb0" emissiveIntensity={0.3} toneMapped={false} />
        </mesh>
        <mesh position={[RO_X, TANK_Y + 0.115, WING_WALL_Z + 0.06]}>
          <boxGeometry args={[0.22, 0.02, 0.1]} />
          <meshStandardMaterial color={APPLIANCE} roughness={0.3} />
        </mesh>
      </group>

      {/* tap → glass on a small shelf */}
      <mesh position={[RO_X, TANK_Y - 0.11, WING_WALL_Z + 0.09]}>
        <cylinderGeometry args={[0.008, 0.008, 0.05, 10]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh ref={stream} position={[RO_X, (TANK_Y - 0.135 + SHELF_Y + 0.07) / 2, WING_WALL_Z + 0.09]} visible={false}>
        <cylinderGeometry args={[0.004, 0.006, TANK_Y - 0.135 - SHELF_Y - 0.07, 8]} />
        <meshStandardMaterial color={ICE} transparent opacity={0.8} roughness={0.05} />
      </mesh>
      <mesh position={[RO_X, SHELF_Y, WING_WALL_Z + 0.07]}>
        <boxGeometry args={[0.24, 0.018, 0.12]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.45} />
      </mesh>
      <mesh position={[RO_X, SHELF_Y + 0.045, WING_WALL_Z + 0.09]}>
        <cylinderGeometry args={[0.028, 0.023, 0.075, 20, 1, true]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.4} roughness={0.02} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={glassWater} position={[RO_X, SHELF_Y + 0.02, WING_WALL_Z + 0.09]} scale={[1, 0.02, 1]}>
        <cylinderGeometry args={[0.024, 0.021, 0.06, 20]} />
        <meshStandardMaterial color={ICE} transparent opacity={0.75} roughness={0.02} />
      </mesh>
      {/* pure-water sparkle over the glass */}
      <Particles
        on={on}
        count={5}
        life={0.8}
        size={0.008}
        color="#ffffff"
        glow
        path={(k, i) => [RO_X + (hash(i) - 0.5) * 0.08, SHELF_Y + 0.1 + k * 0.06, WING_WALL_Z + 0.09 + (hash(i + 3) - 0.5) * 0.05]}
      />
    </group>
  );
}

/* ───────────── 4. Washing machine — drum spins with suds ───────────── */

function WashingMachine({ on }: On) {
  const drum = useRef<THREE.Group>(null);
  const level = useLevel(on, 2.5);
  useFrame((_, delta) => {
    if (drum.current) drum.current.rotation.z -= Math.min(delta, 0.05) * (0.6 + (level.current ?? 0) * 16);
  });

  return (
    <group position={[0.5, 0.14, -0.55]}>
      <RoundedBox args={[0.3, 0.34, 0.28]} radius={0.02} smoothness={3} position={[0, 0.17, 0]}>
        <meshStandardMaterial color={APPLIANCE} roughness={0.3} />
      </RoundedBox>
      {/* control strip */}
      <mesh position={[0, 0.305, 0.141]}>
        <boxGeometry args={[0.26, 0.04, 0.004]} />
        <meshStandardMaterial color={C.pale} roughness={0.4} />
      </mesh>
      <mesh position={[0.08, 0.305, 0.144]}>
        <cylinderGeometry args={[0.012, 0.012, 0.006, 16]} />
        <meshStandardMaterial color={C.forest} />
      </mesh>
      {/* door ring + glass */}
      <mesh position={[0, 0.15, 0.142]}>
        <torusGeometry args={[0.085, 0.014, 12, 40]} />
        <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.15, 0.14]}>
        <circleGeometry args={[0.08, 32]} />
        <meshStandardMaterial color={DARK_GLASS} roughness={0.1} />
      </mesh>
      {/* spinning drum contents */}
      <group ref={drum} position={[0, 0.15, 0.143]}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0]}>
              <sphereGeometry args={[0.022 + (i % 2) * 0.008, 12, 12]} />
              <meshStandardMaterial color={i % 2 ? "#ffffff" : C.pale} roughness={0.3} />
            </mesh>
          );
        })}
      </group>
      <mesh position={[0, 0.15, 0.146]}>
        <circleGeometry args={[0.08, 32]} />
        <meshStandardMaterial color="#e8f4f2" transparent opacity={0.25} roughness={0.05} />
      </mesh>
    </group>
  );
}

/* ───────────── 5. Fridge — door swings open, cool mist ───────────── */

function Fridge({ on }: On) {
  const door = useRef<THREE.Group>(null);
  const inner = useRef<THREE.MeshStandardMaterial>(null);
  const level = useLevel(on, 3);
  useFrame(() => {
    const lv = level.current ?? 0;
    if (door.current) door.current.rotation.y = -lv * 1.35;
    if (inner.current) inner.current.emissiveIntensity = lv * 1.4;
  });

  return (
    <group position={[-0.77, 0.14, -0.58]}>
      {/* body */}
      <RoundedBox args={[0.3, 0.76, 0.28]} radius={0.02} smoothness={3} position={[0, 0.38, 0]}>
        <meshStandardMaterial color={APPLIANCE} roughness={0.25} metalness={0.1} />
      </RoundedBox>
      {/* lit interior + shelves (seen when the door opens) */}
      <mesh position={[0, 0.38, 0.141]}>
        <boxGeometry args={[0.26, 0.7, 0.004]} />
        <meshStandardMaterial ref={inner} color="#f4fbf8" emissive={COOL} emissiveIntensity={0} toneMapped={false} />
      </mesh>
      {[0.22, 0.4, 0.58].map((y) => (
        <mesh key={y} position={[0, y, 0.145]}>
          <boxGeometry args={[0.24, 0.006, 0.006]} />
          <meshStandardMaterial color={C.pale} />
        </mesh>
      ))}
      {/* small items on the shelves */}
      <mesh position={[-0.06, 0.45, 0.15]}>
        <cylinderGeometry args={[0.018, 0.018, 0.08, 10]} />
        <meshStandardMaterial color={C.sage} />
      </mesh>
      <mesh position={[0.05, 0.26, 0.15]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshStandardMaterial color={C.glow} />
      </mesh>
      {/* door, hinged on the left */}
      <group ref={door} position={[-0.15, 0.38, 0.145]}>
        <RoundedBox args={[0.3, 0.76, 0.03]} radius={0.012} smoothness={3} position={[0.15, 0, 0.012]}>
          <meshStandardMaterial color={APPLIANCE} roughness={0.25} metalness={0.1} />
        </RoundedBox>
        <mesh position={[0.15, 0.14, 0.03]}>
          <boxGeometry args={[0.28, 0.004, 0.002]} />
          <meshStandardMaterial color={C.pale} />
        </mesh>
        <mesh position={[0.27, 0.02, 0.036]}>
          <boxGeometry args={[0.012, 0.22, 0.016]} />
          <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.2} />
        </mesh>
      </group>
      {/* cool mist rolling out */}
      <Particles
        on={on}
        count={16}
        life={1.8}
        size={0.028}
        color={COOL}
        opacity={0.45}
        path={(k, i) => [(hash(i) - 0.5) * 0.22 + k * 0.08, 0.5 - k * 0.3 + hash(i + 5) * 0.2, 0.16 + k * 0.3]}
      />
    </group>
  );
}

/* ───────────── 6 + 7. Gas stove (flames) + Chimney (smoke drawn up) ───────────── */

function Kitchen({ stoveOn, chimneyOn }: { stoveOn: boolean; chimneyOn: boolean }) {
  const flames = useRef<THREE.Group>(null);
  const hoodLight = useRef<THREE.MeshStandardMaterial>(null);
  const flameLevel = useLevel(stoveOn || chimneyOn, 5);
  const hoodLevel = useLevel(chimneyOn, 4);

  useFrame(({ clock }) => {
    const lv = flameLevel.current ?? 0;
    const g = flames.current;
    if (g) {
      g.visible = lv > 0.02;
      g.children.forEach((c, i) => {
        const f = 0.85 + Math.sin(clock.elapsedTime * 18 + i * 1.7) * 0.15;
        c.scale.set(lv, lv * f, lv);
      });
    }
    if (hoodLight.current) hoodLight.current.emissiveIntensity = 0.2 + (hoodLevel.current ?? 0) * 2;
  });

  const burners: [number, number][] = [
    [-0.08, 0],
    [0.08, 0],
  ];

  return (
    <group position={[-0.38, 0.14, -0.6]}>
      {/* cabinet + counter top */}
      <RoundedBox args={[0.48, 0.42, 0.26]} radius={0.012} smoothness={3} position={[0, 0.21, 0]}>
        <meshStandardMaterial color={C.forestSoft} roughness={0.5} />
      </RoundedBox>
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[x, 0.3, 0.132]}>
          <boxGeometry args={[0.08, 0.008, 0.006]} />
          <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, 0.435, 0.01]}>
        <boxGeometry args={[0.5, 0.03, 0.29]} />
        <meshStandardMaterial color={C.ivory} roughness={0.3} />
      </mesh>

      {/* gas stove */}
      <RoundedBox args={[0.3, 0.035, 0.18]} radius={0.008} smoothness={2} position={[0, 0.468, 0.01]}>
        <meshStandardMaterial color="#22302b" roughness={0.25} metalness={0.3} />
      </RoundedBox>
      {burners.map(([x, z]) => (
        <group key={x} position={[x, 0.49, z + 0.01]}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.035, 0.008, 8, 24]} />
            <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.02, 0.02, 0.01, 16]} />
            <meshStandardMaterial color="#111a17" />
          </mesh>
        </group>
      ))}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.468, 0.105]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.012, 0.012, 0.012, 12]} />
          <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.25} />
        </mesh>
      ))}
      {/* blue flames — a ring of small cones on each burner */}
      <group ref={flames} visible={false}>
        {burners.flatMap(([x, z], b) =>
          Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={`${b}-${i}`} position={[x + Math.cos(a) * 0.03, 0.515, z + 0.01 + Math.sin(a) * 0.03]}>
                <coneGeometry args={[0.009, 0.04, 8]} />
                <meshBasicMaterial color={FLAME} transparent opacity={0.85} toneMapped={false} />
              </mesh>
            );
          })
        )}
      </group>

      {/* chimney hood + duct */}
      <group position={[0, 0, -0.04]}>
        <mesh position={[0, 0.86, 0]}>
          <boxGeometry args={[0.36, 0.06, 0.2]} />
          <meshStandardMaterial color={STEEL} metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.93, -0.02]} scale={[1, 1, 0.75]}>
          <cylinderGeometry args={[0.08, 0.16, 0.1, 4, 1, false, Math.PI / 4]} />
          <meshStandardMaterial color={STEEL} metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, 1.15, -0.04]}>
          <boxGeometry args={[0.11, 0.36, 0.1]} />
          <meshStandardMaterial color={STEEL} metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.829, 0.02]}>
          <boxGeometry args={[0.24, 0.004, 0.08]} />
          <meshStandardMaterial ref={hoodLight} color="#ffffff" emissive={C.glow} emissiveIntensity={0.2} toneMapped={false} />
        </mesh>
      </group>
      {/* steam / smoke drawn up into the hood */}
      <Particles
        on={chimneyOn}
        count={18}
        life={1.5}
        size={0.026}
        color="#e3e9e5"
        opacity={0.55}
        path={(k, i) => {
          const x0 = (hash(i) - 0.5) * 0.24;
          return [x0 * (1 - k * 0.8), 0.52 + k * 0.34, 0.02 - k * 0.04 + Math.sin(k * 6 + i) * 0.015];
        }}
      />
    </group>
  );
}

/* ───────────── 9. Laptop — lid opens, screen glows (study desk) ───────────── */

function Study({ on }: On) {
  const lid = useRef<THREE.Group>(null);
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  const level = useLevel(on, 3);
  useFrame(({ clock }) => {
    const lv = level.current ?? 0;
    if (lid.current) lid.current.rotation.x = -0.35 - lv * 1.55;
    if (screen.current) screen.current.emissiveIntensity = 0.1 + lv * (1.3 + Math.sin(clock.elapsedTime * 3) * 0.1);
  });

  return (
    <group position={[-0.78, 0.14, 0.45]}>
      {/* desk against the left wall */}
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.3, 0.025, 0.5]} />
        <meshStandardMaterial color={C.ivory} roughness={0.45} />
      </mesh>
      {[
        [-0.13, -0.22],
        [0.13, -0.22],
        [-0.13, 0.22],
        [0.13, 0.22],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.175, z]}>
          <boxGeometry args={[0.018, 0.35, 0.018]} />
          <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.35} />
        </mesh>
      ))}
      {/* chair */}
      <group position={[0.26, 0, 0]}>
        <RoundedBox args={[0.16, 0.03, 0.16]} radius={0.01} smoothness={2} position={[0, 0.22, 0]}>
          <meshStandardMaterial color={C.deepSage} roughness={0.7} />
        </RoundedBox>
        <RoundedBox args={[0.03, 0.18, 0.16]} radius={0.01} smoothness={2} position={[0.075, 0.33, 0]}>
          <meshStandardMaterial color={C.deepSage} roughness={0.7} />
        </RoundedBox>
        <mesh position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.2, 8]} />
          <meshStandardMaterial color={C.forest} />
        </mesh>
      </group>
      {/* laptop (faces +x, towards the chair) */}
      <group position={[0, 0.374, 0]} rotation-y={Math.PI / 2}>
        <RoundedBox args={[0.17, 0.008, 0.12]} radius={0.003} smoothness={2} position={[0, 0.004, 0]}>
          <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
        </RoundedBox>
        <mesh position={[0, 0.0085, 0.005]}>
          <boxGeometry args={[0.15, 0.001, 0.07]} />
          <meshStandardMaterial color={DARK_GLASS} />
        </mesh>
        <group ref={lid} position={[0, 0.008, -0.06]} rotation-x={-0.35}>
          <RoundedBox args={[0.17, 0.006, 0.12]} radius={0.003} smoothness={2} position={[0, 0.003, 0.06]}>
            <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, -0.0005, 0.06]}>
            <boxGeometry args={[0.155, 0.001, 0.105]} />
            <meshStandardMaterial ref={screen} color="#0f1f1a" emissive={C.sage} emissiveIntensity={0.1} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* small plant + lamp on the desk */}
      <mesh position={[-0.06, 0.41, -0.19]}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshStandardMaterial color={C.sage} roughness={0.8} />
      </mesh>
      <mesh position={[-0.06, 0.385, -0.19]}>
        <cylinderGeometry args={[0.025, 0.02, 0.03, 12]} />
        <meshStandardMaterial color={C.ivory} />
      </mesh>
    </group>
  );
}

/* ───────────── 8. CCTV — exterior camera that pans with a scanning beam ───────────── */

export function Cctv({ on }: On) {
  const head = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const ledMat = useRef<THREE.MeshBasicMaterial>(null);
  const rim = useRef<THREE.MeshBasicMaterial>(null);
  const level = useLevel(on, 3);

  useFrame(({ clock }) => {
    const lv = level.current ?? 0;
    const t = clock.elapsedTime;
    if (head.current) head.current.rotation.y = Math.PI / 4 + Math.sin(t * 1.3) * 0.55 * lv;
    if (beam.current) beam.current.opacity = 0.28 * lv;
    if (rim.current) rim.current.opacity = 0.9 * lv;
    if (ledMat.current) ledMat.current.color.set(Math.sin(t * 6) > 0 ? "#ff5a4f" : "#5a1d1a");
  });

  return (
    <group position={[1.0, 1.5, 0.66]}>
      {/* wall bracket */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.05, 0.05, 0.05]} />
        <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.35} />
      </mesh>
      <group ref={head} rotation-y={Math.PI / 4}>
        <mesh position={[0, 0.02, 0.05]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.01, 0.01, 0.1, 8]} />
          <meshStandardMaterial color={C.forest} />
        </mesh>
        <group position={[0, 0.0, 0.12]} rotation-x={0.35}>
          <RoundedBox args={[0.075, 0.075, 0.17]} radius={0.015} smoothness={3}>
            <meshStandardMaterial color={APPLIANCE} roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, 0.045, 0.02]}>
            <boxGeometry args={[0.09, 0.01, 0.2]} />
            <meshStandardMaterial color={C.forest} />
          </mesh>
          <mesh position={[0, 0, 0.088]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.027, 0.027, 0.01, 20]} />
            <meshStandardMaterial color={DARK_GLASS} roughness={0.05} metalness={0.3} />
          </mesh>
          <mesh position={[0.026, -0.026, 0.087]}>
            <sphereGeometry args={[0.006, 8, 8]} />
            <meshBasicMaterial ref={ledMat} color="#ff5a4f" toneMapped={false} />
          </mesh>
          {/* bright rim where the beam ends */}
          <mesh position={[0, 0, 0.09 + 1.1]}>
            <torusGeometry args={[0.32, 0.006, 8, 48]} />
            <meshBasicMaterial ref={rim} color={C.sage} transparent opacity={0} toneMapped={false} depthWrite={false} />
          </mesh>
          {/* scanning beam */}
          <mesh position={[0, 0, 0.09 + 0.55]} rotation-x={-Math.PI / 2}>
            <coneGeometry args={[0.32, 1.1, 32, 1, true]} />
            <meshBasicMaterial
              ref={beam}
              color={C.sage}
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ───────────── All rooms ───────────── */

export default function Interior({ open, activeId }: { open: boolean; activeId: ServiceId | null }) {
  const group = useRef<THREE.Group>(null);
  const level = useLevel(open, 3.2);
  // only draw the rooms while the house is (partly) open — saves draw calls on phones
  useFrame(() => {
    if (group.current) group.current.visible = (level.current ?? 0) > 0.01;
  });

  const is = (id: ServiceId) => activeId === id;

  return (
    <>
      <group ref={group} visible={false}>
      <Rooms />
      <Basin plumbing={is("plumbing")} />
      <Bathroom on={is("bathroom")} />
      <AcRo on={is("acRo")} />
      <WashingMachine on={is("washingMachine")} />
      <Fridge on={is("fridge")} />
      <Kitchen stoveOn={is("gasStove")} chimneyOn={is("chimney")} />
      <Study on={is("laptop")} />
      </group>
    </>
  );
}

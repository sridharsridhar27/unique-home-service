"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ShiftId } from "@/lib/site";
import { HOME_SETS, Print, TRUCK_SETS } from "./cargo";
import { Items, LabelLayer, ScanSweep, type TagLabels } from "./pack";
import { DRIVE_FROM, DRIVE_TO, LOAD, UNLOAD, driveT, lerp, smooth, type Layout, type Progress } from "./config";

type Smoothed = { current: number };

/* ─────────────────────────── camera ─────────────────────────── */

const _pos = new THREE.Vector3();
const _tgt = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** Follows the scroll along CAMERA_KEYS; steps back on portrait screens so the scene still fits. */
function Rig({ progRef, easedRef, layout }: { progRef: Progress; easedRef: Smoothed; layout: Layout }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame(({ pointer }, dt) => {
    easedRef.current += ((progRef.current?.p ?? 0) - easedRef.current) * Math.min(1, dt * 5);
    const p = easedRef.current;
    const keys = layout.keys;
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].t) i++;
    const k0 = keys[i];
    const k1 = keys[i + 1];
    const k = smooth((p - k0.t) / (k1.t - k0.t));
    _pos.fromArray(k0.pos(p)).lerp(_a.fromArray(k1.pos(p)), k);
    _tgt.fromArray(k0.tgt(p)).lerp(_b.fromArray(k1.tgt(p)), k);
    // narrower stages (tablets): pull the camera back along its view line so the scene still fits
    const aspect = size.width / size.height;
    // phones (tall layout) sit ~15% closer than the keys for a bigger view
    const back = layout.tall ? Math.max(0.85, (0.78 / aspect) * 0.85) : Math.max(1, 2.05 / aspect);
    _pos.sub(_tgt).multiplyScalar(back).add(_tgt);
    // a little pointer parallax on desktop
    _pos.x += pointer.x * 0.25;
    _pos.y += pointer.y * 0.12;
    camera.position.lerp(_pos, Math.min(1, dt * 8));
    look.current.lerp(_tgt, Math.min(1, dt * 8));
    camera.lookAt(look.current);
  });
  return null;
}

/* ─────────────────────────── helpers ─────────────────────────── */

/** Turns on shadows for every mesh inside (re-applied whenever children change). */
function Shadowed({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    g.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        // printed graphics (decals) lie flat on a surface: they shouldn't cast shadows
        o.castShadow = !o.userData.decal;
        o.receiveShadow = true;
      }
    });
  });
  return <group ref={g}>{children}</group>;
}

/** Pops its children in/out (scale) while `when(progress)` is true. */
function Show({ easedRef, when, children }: { easedRef: Smoothed; when: (p: number) => boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const m = g.current;
    if (!m) return;
    const target = when(easedRef.current) ? 1 : 0;
    const s = m.scale.x + (target - m.scale.x) * Math.min(1, dt * 9);
    m.scale.setScalar(Math.max(0.0001, s));
    m.visible = s > 0.01;
  });
  return (
    <group ref={g} scale={0.0001}>
      {children}
    </group>
  );
}

/** New cargo rises into place when the House / Appliances / Goods switch changes. */
function Arrive({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const m = g.current;
    if (!m) return;
    const s = m.scale.x + (1 - m.scale.x) * Math.min(1, dt * 7);
    m.scale.setScalar(s);
    m.position.y = (1 - s) * 0.5;
  });
  return (
    <group ref={g} scale={0.4}>
      {children}
    </group>
  );
}

/* ─────────────────────────── world ─────────────────────────── */

/** The floating diorama slab: ivory top, forest edge, grass patches. */
function Base({ layout }: { layout: Layout }) {
  const [w, d] = layout.base;
  return (
    <group>
      <RoundedBox args={[w, 0.5, d]} radius={0.22} smoothness={3} position={[0, -0.3, 0.1]}>
        <meshStandardMaterial color="#173d32" roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[w - 0.2, 0.1, d - 0.2]} radius={0.05} smoothness={2} position={[0, -0.05, 0.1]} receiveShadow>
        <meshStandardMaterial color="#ece5d3" roughness={0.95} />
      </RoundedBox>
      {layout.grass.map(([x, z, w, d], i) => (
        <RoundedBox key={i} args={[w, 0.04, d]} radius={0.02} position={[x, 0.01, z]} receiveShadow>
          <meshStandardMaterial color="#c7d9cb" roughness={1} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** A cut-away room: floor, two walls (back + one side), a window and a rug. `side` = which side wall. */
function Home({
  at,
  side,
  wall,
  floor,
  path,
}: {
  at: [number, number, number];
  side: -1 | 1;
  wall: string;
  floor: string;
  path: Layout["path"];
}) {
  return (
    <group position={at}>
      <RoundedBox args={[3.6, 0.12, 3.2]} radius={0.04} position={[0, 0.04, 0]} receiveShadow>
        <meshStandardMaterial color={floor} roughness={0.8} />
      </RoundedBox>
      {/* back wall + window */}
      <RoundedBox args={[3.6, 2.3, 0.14]} radius={0.03} position={[0, 1.15, -1.53]} castShadow receiveShadow>
        <meshStandardMaterial color={wall} roughness={0.9} />
      </RoundedBox>
      <mesh position={[side * -0.75, 1.45, -1.45]}>
        <planeGeometry args={[0.9, 0.7]} />
        <meshStandardMaterial color="#a9cdb9" roughness={0.2} />
      </mesh>
      <mesh position={[side * -0.75, 1.45, -1.448]}>
        <planeGeometry args={[0.03, 0.7]} />
        <meshStandardMaterial color="#f5f2e9" />
      </mesh>
      {/* side wall */}
      <RoundedBox args={[0.14, 2.3, 3.2]} radius={0.03} position={[side * 1.73, 1.15, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={wall} roughness={0.9} />
      </RoundedBox>
      {/* forest trim along the wall tops */}
      <mesh position={[0, 2.31, -1.53]}>
        <boxGeometry args={[3.62, 0.04, 0.16]} />
        <meshStandardMaterial color="#173d32" />
      </mesh>
      <mesh position={[side * 1.73, 2.31, 0]}>
        <boxGeometry args={[0.16, 0.04, 3.22]} />
        <meshStandardMaterial color="#173d32" />
      </mesh>
      {/* rug */}
      <mesh rotation-x={-Math.PI / 2} position={[0.1, 0.105, 0.1]} receiveShadow>
        <planeGeometry args={[1.6, 1.1]} />
        <meshStandardMaterial color="#d9e6dc" roughness={1} />
      </mesh>
      {/* path to the road */}
      <mesh rotation-x={-Math.PI / 2} position={path.at[2] > 1 ? [side * -0.9, path.at[1], path.at[2]] : path.at} receiveShadow>
        <planeGeometry args={path.size} />
        <meshStandardMaterial color="#ddd3bd" roughness={1} />
      </mesh>
    </group>
  );
}

function Road({ layout }: { layout: Layout }) {
  const { at, length, alongZ } = layout.road;
  const dashes = Math.floor(length / 0.8);
  return (
    <group position={at} rotation-y={alongZ ? Math.PI / 2 : 0}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[length, 1.5]} />
        <meshStandardMaterial color="#2d3b36" roughness={0.95} />
      </mesh>
      {Array.from({ length: dashes }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-length / 2 + 0.4 + i * 0.8, 0.002, 0]}>
          <planeGeometry args={[0.38, 0.05]} />
          <meshBasicMaterial color="#f5f2e9" />
        </mesh>
      ))}
      {/* kerbs */}
      {[-0.78, 0.78].map((z) => (
        <mesh key={z} position={[0, 0.03, z]}>
          <boxGeometry args={[length, 0.06, 0.06]} />
          <meshStandardMaterial color="#c7d9cb" />
        </mesh>
      ))}
    </group>
  );
}

function Trees({ layout }: { layout: Layout }) {
  return (
    <group>
      {layout.trees.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.07, 0.6, 8]} />
            <meshStandardMaterial color="#8a6a4a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.85, 0]} castShadow>
            <icosahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#3e7a5c" : i % 3 === 1 ? "#5e9676" : "#8dbf9f"} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ─────────────────────────── truck ─────────────────────────── */

type V3 = [number, number, number];
/** centre of the cargo box (a little above its floor) for a truck at `pos` turned by `rot` */
const cargoAt = (pos: V3, rot: number): V3 => [pos[0] - 0.4 * Math.cos(rot), 0.95, pos[2] + 0.4 * Math.sin(rot)];
const toLocal = (world: V3, home: V3): V3 => [world[0] - home[0], world[1] - home[1] - 0.1, world[2] - home[2]];

/** Two straps that tighten over the load once it's in, and come off before unloading. */
function Straps({ easedRef }: { easedRef: Smoothed }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const p = easedRef.current;
    const [a, b] = LOAD.straps;
    const k = smooth((p - a) / (b - a)) * (1 - smooth((p - UNLOAD.from + 0.01) / 0.01));
    if (!g.current) return;
    g.current.visible = k > 0.002;
    g.current.children.forEach((c) => c.scale.set(1, Math.max(0.0001, k), 1));
  });
  return (
    <group ref={g} visible={false}>
      {[-0.72, 0.6].map((x) => (
        <group key={x} position={[x, 0.04, 0]}>
          {/* over the top and down the glass side */}
          <mesh position={[0, 1.42, 0]}>
            <boxGeometry args={[0.07, 0.02, 1.1]} />
            <meshStandardMaterial color="#e0894a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.72, 0.545]}>
            <boxGeometry args={[0.07, 1.42, 0.02]} />
            <meshStandardMaterial color="#e0894a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.72, 0.56]}>
            <boxGeometry args={[0.12, 0.1, 0.03]} />
            <meshStandardMaterial color="#3a3f3c" roughness={0.4} metalness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const PUFFS = 8;
/** Little dust clouds rolling off the rear wheels while the truck drives. */
function Dust({ easedRef }: { easedRef: Smoothed }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame(({ clock }) => {
    const p = easedRef.current;
    const speed = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (p - DRIVE_FROM) / (DRIVE_TO - DRIVE_FROM)))));
    const t = clock.elapsedTime;
    puffs.current.forEach((m, i) => {
      const mat = mats.current[i];
      if (!m || !mat) return;
      const life = (t * 1.6 + i / PUFFS) % 1;
      m.position.set(-1.25 - life * 1.1, 0.12 + life * 0.35, (i % 2 ? 0.45 : -0.45) + (life - 0.5) * 0.1);
      m.scale.setScalar(0.08 + life * 0.22);
      mat.opacity = speed * (1 - life) * 0.55;
      m.visible = mat.opacity > 0.01;
    });
  });
  return (
    <group>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            puffs.current[i] = m;
          }}
          visible={false}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color="#e9e2d0"
            transparent
            opacity={0}
            depthWrite={false}
            roughness={1}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

const WHEELS: [number, number][] = [
  [-0.8, 0.52],
  [-0.8, -0.52],
  [0.78, 0.52],
  [0.78, -0.52],
];

/** Box truck facing +x. The camera-side wall of the cargo box is tinted glass, so the load is visible. */
function Truck({ easedRef, cargo, layout }: { easedRef: Smoothed; cargo: ShiftId; layout: Layout }) {
  const g = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const last = useRef(0);
  const { truckFrom: a, truckTo: b } = layout;
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
  useFrame(({ clock }) => {
    const p = easedRef.current;
    const k = driveT(p);
    if (g.current) g.current.position.set(lerp(a[0], b[0], k), 0, lerp(a[2], b[2], k));
    const moved = (k - last.current) * length;
    last.current = k;
    wheels.current?.children.forEach((w) => {
      w.rotation.z -= moved / 0.24;
    });
    // engine idle bob, stronger while driving
    const driving = p > DRIVE_FROM - 0.02 && p < DRIVE_TO + 0.02 ? 1 : 0.25;
    if (body.current) body.current.position.y = Math.sin(clock.elapsedTime * 18) * 0.008 * driving;
  });
  return (
    <group ref={g} position={a} rotation-y={layout.truckRot}>
      <group ref={body}>
        {/* chassis */}
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[2.55, 0.16, 1.0]} />
          <meshStandardMaterial color="#1f2a26" roughness={0.7} />
        </mesh>
        {/* cab */}
        <RoundedBox args={[0.78, 0.9, 1.06]} radius={0.12} smoothness={3} position={[0.86, 0.92, 0]} castShadow>
          <meshStandardMaterial color="#173d32" roughness={0.45} />
        </RoundedBox>
        <mesh position={[1.255, 1.04, 0]}>
          <boxGeometry args={[0.02, 0.36, 0.88]} />
          <meshStandardMaterial color="#9fc4b0" roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[0.95, 1.04, 0.535]}>
          <boxGeometry args={[0.36, 0.3, 0.01]} />
          <meshStandardMaterial color="#9fc4b0" roughness={0.1} />
        </mesh>
        {/* name badge on both cab doors */}
        <Print tex="door" size={[0.34, 0.17]} at={[0.84, 0.67, 0.533]} />
        <Print tex="door" size={[0.34, 0.17]} at={[0.84, 0.67, -0.533]} rot={[0, Math.PI, 0]} />
        <mesh position={[1.27, 0.62, 0.36]}>
          <boxGeometry args={[0.02, 0.1, 0.16]} />
          <meshBasicMaterial color="#fff3c4" toneMapped={false} />
        </mesh>
        <mesh position={[1.27, 0.62, -0.36]}>
          <boxGeometry args={[0.02, 0.1, 0.16]} />
          <meshBasicMaterial color="#fff3c4" toneMapped={false} />
        </mesh>
        {/* cargo box: floor, back/top/end walls, glass front wall, sage stripe */}
        <group position={[-0.4, 0.47, 0]}>
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[1.72, 0.04, 1.06]} />
            <meshStandardMaterial color="#d8cdb6" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.74, -0.52]} castShadow receiveShadow>
            <boxGeometry args={[1.72, 1.46, 0.03]} />
            <meshStandardMaterial color="#f5f2e9" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.47, 0]}>
            <boxGeometry args={[1.74, 0.02, 1.08]} />
            <meshStandardMaterial color="#c7d9cb" transparent opacity={0.2} roughness={0.05} depthWrite={false} />
          </mesh>
          <mesh position={[0.85, 0.74, 0]}>
            <boxGeometry args={[0.03, 1.46, 1.06]} />
            <meshStandardMaterial color="#efe9da" roughness={0.6} />
          </mesh>
          <mesh position={[-0.86, 0.74, 0]}>
            <boxGeometry args={[0.02, 1.46, 1.06]} />
            <meshStandardMaterial color="#c7d9cb" transparent opacity={0.22} roughness={0.1} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.74, 0.53]}>
            <boxGeometry args={[1.72, 1.46, 0.01]} />
            <meshStandardMaterial color="#c7d9cb" transparent opacity={0.16} roughness={0.05} depthWrite={false} />
          </mesh>
          {/* frame edges */}
          {[
            [0, 1.47, 0.53, 1.76, 0.05, 0.05],
            [0, 0.04, 0.53, 1.76, 0.05, 0.05],
            [-0.86, 0.74, 0.53, 0.05, 1.5, 0.05],
            [0.86, 0.74, 0.53, 0.05, 1.5, 0.05],
          ].map(([x, y, z, w, h, d], i) => (
            <mesh key={i} position={[x, y, z]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color="#173d32" roughness={0.5} />
            </mesh>
          ))}
          {/* ── "Unique Home Service" livery ── */}
          {/* name band across the top of the glass side (faces the camera) */}
          <Print tex="band" size={[1.72, 0.376]} at={[0, 1.25, 0.538]} solid />
          {/* big name on the outside of the far wall (seen from the phone camera above) */}
          <Print tex="wall" size={[1.62, 0.506]} at={[0, 0.86, -0.537]} rot={[0, Math.PI, 0]} />
          {/* …and on its inside, seen through the glass above the load */}
          <Print tex="wall" size={[1.4, 0.44]} at={[0, 1.16, -0.503]} />
          {/* roof strip along the length of the box (seen from above on phones) */}
          <Print tex="roof" size={[1.6, 0.25]} at={[0, 1.484, 0]} rot={[-Math.PI / 2, 0, 0]} solid />
          <Straps easedRef={easedRef} />
          {/* the load */}
          <group position={[0, 0.04, 0]}>
            <Show easedRef={easedRef} when={(p) => p > 0.4 && p < 0.995}>
              <Arrive key={cargo}>
                <Items list={TRUCK_SETS[cargo]} mode="truck" easedRef={easedRef} />
              </Arrive>
            </Show>
          </group>
        </group>
      </group>
      <Dust easedRef={easedRef} />
      {/* wheels */}
      <group ref={wheels}>
        {WHEELS.map(([x, z], i) => (
          <group key={i} position={[x, 0.24, z]}>
            <mesh rotation-x={Math.PI / 2} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.16, 20]} />
              <meshStandardMaterial color="#1b2220" roughness={0.8} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position={[0, 0, z > 0 ? 0.081 : -0.081]}>
              <cylinderGeometry args={[0.11, 0.11, 0.01, 6]} />
              <meshStandardMaterial color="#c7d9cb" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ─────────────────────────── canvas ─────────────────────────── */

export default function MoveCanvas({
  progRef,
  cargo,
  active,
  layout,
  tags,
}: {
  progRef: Progress;
  cargo: ShiftId;
  active: boolean;
  layout: Layout;
  tags: TagLabels;
}) {
  // smoothed progress shared by everything in the scene
  const easedRef = useRef(0);
  const slotsRef = useRef(new Map<string, HTMLElement | null>());
  // where the truck's cargo box is, in each home's local coordinates (items fly to / from it)
  const homeFly = toLocal(cargoAt(layout.truckFrom, layout.truckRot), layout.oldHome);
  const newFly = toLocal(cargoAt(layout.truckTo, layout.truckRot), layout.newHome);
  const shadows = typeof window !== "undefined" && window.innerWidth >= 768;
  const reach = 11;
  return (
    <>
    <Canvas
      flat
      shadows={shadows ? "soft" : false}
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 34, near: 0.1, far: 90, position: layout.keys[0].pos(0) }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <Rig progRef={progRef} easedRef={easedRef} layout={layout} />
      <hemisphereLight args={["#fffaf0", "#c7d9cb", 1.15]} />
      <directionalLight
        position={[4, 9, 6]}
        intensity={1.9}
        color="#fff6e6"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={layout.tall ? 11 : 6}
        shadow-camera-bottom={layout.tall ? -11 : -6}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />
      <Shadowed>
        <Base layout={layout} />
        <Home at={layout.oldHome} side={layout.oldSide} wall="#faf7ef" floor="#e6d6bb" path={layout.path} />
        <Home at={layout.newHome} side={layout.newSide} wall="#e1ece4" floor="#e9dcc3" path={layout.path} />
        <Road layout={layout} />
        <Trees layout={layout} />

        {/* the old home's things until they're loaded … */}
        <group position={layout.oldHome}>
          <ScanSweep easedRef={easedRef} mirror={layout.oldSide === 1} />
          <group position={[0, 0.1, 0]}>
            <Show easedRef={easedRef} when={(p) => p < 0.6}>
              <Arrive key={cargo}>
                <Items
                  list={HOME_SETS[cargo]}
                  mirror={layout.oldSide === 1}
                  mode="home"
                  easedRef={easedRef}
                  slotsRef={slotsRef}
                  compact={layout.tall}
                  fly={homeFly}
                />
              </Arrive>
            </Show>
          </group>
        </group>

        <Truck easedRef={easedRef} cargo={cargo} layout={layout} />

        {/* … and placed again in the new home */}
        <group position={layout.newHome}>
          <group position={[0, 0.1, 0]}>
            <Show easedRef={easedRef} when={(p) => p > 0.88}>
              <Arrive key={cargo}>
                <Items list={HOME_SETS[cargo]} mirror={layout.newSide === 1} mode="plain" easedRef={easedRef} fly={newFly} />
              </Arrive>
            </Show>
          </group>
        </group>
      </Shadowed>
    </Canvas>
    <LabelLayer key={cargo} list={HOME_SETS[cargo]} tags={tags} slotsRef={slotsRef} compact={layout.tall} />
    </>
  );
}

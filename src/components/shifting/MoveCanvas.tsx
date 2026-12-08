"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ShiftId } from "@/lib/site";
import { HOME_SETS, TRUCK_SETS } from "./cargo";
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
    easedRef.current += ((progRef.current?.p ?? 0) - easedRef.current) * Math.min(1, dt * 5.5);
    const p = easedRef.current;
    const keys = layout.keys;

    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].t) i++;
    const k0 = keys[i];
    const k1 = keys[i + 1];
    const k = smooth((p - k0.t) / (k1.t - k0.t));

    _pos.fromArray(k0.pos(p)).lerp(_a.fromArray(k1.pos(p)), k);
    _tgt.fromArray(k0.tgt(p)).lerp(_b.fromArray(k1.tgt(p)), k);

    const aspect = size.width / Math.max(1, size.height);
    const back = layout.tall ? Math.max(0.85, (0.78 / aspect) * 0.85) : Math.max(1, 2.05 / aspect);
    _pos.sub(_tgt).multiplyScalar(back).add(_tgt);

    // Subtle pointer parallax
    _pos.x += pointer.x * 0.24;
    _pos.y += pointer.y * 0.12;

    camera.position.lerp(_pos, Math.min(1, dt * 8.5));
    look.current.lerp(_tgt, Math.min(1, dt * 8.5));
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
        o.castShadow = true;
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
    const s = m.scale.x + (target - m.scale.x) * Math.min(1, dt * 9.5);
    m.scale.setScalar(Math.max(0.0001, s));
    m.visible = s > 0.01;
  });
  return (
    <group ref={g} scale={0.0001}>
      {children}
    </group>
  );
}

/** New cargo rises smoothly into place when the House / Appliances / Goods switch changes. */
function Arrive({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const m = g.current;
    if (!m) return;
    const s = m.scale.x + (1 - m.scale.x) * Math.min(1, dt * 7.5);
    m.scale.setScalar(s);
    m.position.y = (1 - s) * 0.45;
  });
  return (
    <group ref={g} scale={0.45}>
      {children}
    </group>
  );
}

/* ─────────────────────────── world ─────────────────────────── */

/** The floating diorama slab: warm ivory top, deep forest plinth, subtle brass trim, grass patches. */
function Base({ layout }: { layout: Layout }) {
  const [w, d] = layout.base;
  return (
    <group>
      {/* Deep forest-green structural plinth */}
      <RoundedBox args={[w, 0.52, d]} radius={0.22} smoothness={4} position={[0, -0.31, 0.1]}>
        <meshStandardMaterial color="#14382d" roughness={0.72} metalness={0.08} />
      </RoundedBox>
      {/* Warm brass accent reveal band */}
      <RoundedBox args={[w - 0.06, 0.03, d - 0.06]} radius={0.015} smoothness={2} position={[0, -0.075, 0.1]}>
        <meshStandardMaterial color="#cfa963" roughness={0.32} metalness={0.82} />
      </RoundedBox>
      {/* Ivory diorama deck */}
      <RoundedBox args={[w - 0.2, 0.1, d - 0.2]} radius={0.05} smoothness={3} position={[0, -0.045, 0.1]} receiveShadow>
        <meshStandardMaterial color="#efe8d8" roughness={0.88} />
      </RoundedBox>
      {/* Landscaped sage grass patches */}
      {layout.grass.map(([x, z, gw, gd], i) => (
        <RoundedBox key={i} args={[gw, 0.045, gd]} radius={0.022} smoothness={2} position={[x, 0.012, z]} receiveShadow>
          <meshStandardMaterial color={i % 2 === 0 ? "#c2d6c7" : "#b8cfbe"} roughness={0.92} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** A cut-away room: floor, two walls (back + one side), framed window, rug, and garden path. */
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
      {/* Floor slab & baseboard trim */}
      <RoundedBox args={[3.6, 0.12, 3.2]} radius={0.04} smoothness={3} position={[0, 0.04, 0]} receiveShadow>
        <meshStandardMaterial color={floor} roughness={0.72} />
      </RoundedBox>
      <mesh position={[0, 0.12, -1.45]}>
        <boxGeometry args={[3.46, 0.05, 0.02]} />
        <meshStandardMaterial color="#c8b699" roughness={0.65} />
      </mesh>
      <mesh position={[side * 1.65, 0.12, 0]}>
        <boxGeometry args={[0.02, 0.05, 3.06]} />
        <meshStandardMaterial color="#c8b699" roughness={0.65} />
      </mesh>

      {/* Back wall + framed window */}
      <RoundedBox args={[3.6, 2.3, 0.14]} radius={0.03} smoothness={3} position={[0, 1.15, -1.53]} castShadow receiveShadow>
        <meshStandardMaterial color={wall} roughness={0.85} />
      </RoundedBox>
      {/* Window glass pane */}
      <mesh position={[side * -0.75, 1.45, -1.455]}>
        <planeGeometry args={[0.92, 0.72]} />
        <meshPhysicalMaterial
          color="#b7dcc9"
          roughness={0.12}
          metalness={0.05}
          clearcoat={0.8}
          emissive="#dff5eb"
          emissiveIntensity={0.18}
        />
      </mesh>
      {/* Window outer frame, sill & mullions */}
      <mesh position={[side * -0.75, 1.82, -1.45]}>
        <boxGeometry args={[0.98, 0.04, 0.04]} />
        <meshStandardMaterial color="#f7f4ec" roughness={0.5} />
      </mesh>
      <mesh position={[side * -0.75, 1.08, -1.445]}>
        <boxGeometry args={[1.02, 0.045, 0.065]} />
        <meshStandardMaterial color="#f7f4ec" roughness={0.5} />
      </mesh>
      <mesh position={[side * -0.75, 1.45, -1.448]}>
        <boxGeometry args={[0.03, 0.72, 0.02]} />
        <meshStandardMaterial color="#f7f4ec" roughness={0.5} />
      </mesh>
      <mesh position={[side * -0.75, 1.45, -1.448]}>
        <boxGeometry args={[0.92, 0.025, 0.02]} />
        <meshStandardMaterial color="#f7f4ec" roughness={0.5} />
      </mesh>

      {/* Side wall */}
      <RoundedBox args={[0.14, 2.3, 3.2]} radius={0.03} smoothness={3} position={[side * 1.73, 1.15, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={wall} roughness={0.85} />
      </RoundedBox>

      {/* Forest crown molding along the wall tops */}
      <mesh position={[0, 2.31, -1.53]} castShadow>
        <boxGeometry args={[3.63, 0.045, 0.165]} />
        <meshStandardMaterial color="#14382d" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[side * 1.73, 2.31, 0]} castShadow>
        <boxGeometry args={[0.165, 0.045, 3.23]} />
        <meshStandardMaterial color="#14382d" roughness={0.55} metalness={0.08} />
      </mesh>

      {/* Woven area rug with subtle border */}
      <mesh rotation-x={-Math.PI / 2} position={[0.1, 0.104, 0.1]} receiveShadow>
        <planeGeometry args={[1.68, 1.18]} />
        <meshStandardMaterial color="#bfd1c4" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.1, 0.106, 0.1]} receiveShadow>
        <planeGeometry args={[1.56, 1.06]} />
        <meshStandardMaterial color="#e3ede6" roughness={0.95} />
      </mesh>

      {/* Garden path to the road */}
      <mesh rotation-x={-Math.PI / 2} position={path.at[2] > 1 ? [side * -0.9, path.at[1], path.at[2]] : path.at} receiveShadow>
        <planeGeometry args={path.size} />
        <meshStandardMaterial color="#dfd4bc" roughness={0.92} />
      </mesh>
    </group>
  );
}

function Road({ layout }: { layout: Layout }) {
  const { at, length, alongZ } = layout.road;
  const dashes = Math.floor(length / 0.8);

  return (
    <group position={at} rotation-y={alongZ ? Math.PI / 2 : 0}>
      {/* Smooth asphalt roadbed */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[length, 1.5]} />
        <meshStandardMaterial color="#27342f" roughness={0.88} metalness={0.05} />
      </mesh>
      {/* Center lane markings */}
      {Array.from({ length: dashes }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-length / 2 + 0.4 + i * 0.8, 0.003, 0]}>
          <planeGeometry args={[0.38, 0.055]} />
          <meshBasicMaterial color="#f7f4ec" />
        </mesh>
      ))}
      {/* Raised concrete/stone kerbs */}
      {[-0.78, 0.78].map((z) => (
        <mesh key={z} position={[0, 0.032, z]} castShadow receiveShadow>
          <boxGeometry args={[length, 0.064, 0.065]} />
          <meshStandardMaterial color="#cfdcd2" roughness={0.78} />
        </mesh>
      ))}
    </group>
  );
}

function Trees({ layout }: { layout: Layout }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      child.rotation.z = Math.sin(t * 1.1 + i * 1.3) * 0.022;
    });
  });

  return (
    <group ref={groupRef}>
      {layout.trees.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          {/* Tapered trunk */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.045, 0.072, 0.62, 10]} />
            <meshStandardMaterial color="#7d5c3e" roughness={0.85} />
          </mesh>
          {/* Layered botanical foliage */}
          <mesh position={[0, 0.82, 0]} castShadow>
            <dodecahedronGeometry args={[0.38, 1]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? "#387356" : i % 3 === 1 ? "#548f6e" : "#7eb595"}
              roughness={0.78}
            />
          </mesh>
          <mesh position={[0.14, 0.94, 0.08]} castShadow>
            <dodecahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? "#4a8768" : i % 3 === 1 ? "#6ba684" : "#8fc4a5"}
              roughness={0.75}
            />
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
      {[-0.65, 0.05].map((x) => (
        <group key={x} position={[x, 0.04, 0]}>
          {/* Top tie-down strap */}
          <mesh position={[0, 1.42, 0]} castShadow>
            <boxGeometry args={[0.072, 0.022, 1.1]} />
            <meshStandardMaterial color="#e08242" roughness={0.45} />
          </mesh>
          {/* Side tie-down strap */}
          <mesh position={[0, 0.72, 0.545]} castShadow>
            <boxGeometry args={[0.072, 1.42, 0.022]} />
            <meshStandardMaterial color="#e08242" roughness={0.45} />
          </mesh>
          {/* Metallic ratchet buckle */}
          <mesh position={[0, 0.72, 0.562]} castShadow>
            <boxGeometry args={[0.125, 0.105, 0.035]} />
            <meshStandardMaterial color="#cfd8d5" roughness={0.28} metalness={0.85} />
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
      const life = (t * 1.7 + i / PUFFS) % 1;
      m.position.set(
        -1.25 - life * 1.15,
        0.12 + life * 0.38,
        (i % 2 ? 0.45 : -0.45) + Math.sin(life * Math.PI * 2) * 0.08
      );
      m.scale.setScalar(0.08 + life * 0.24);
      mat.opacity = speed * (1 - life) * 0.52;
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
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color="#ede6d6"
            transparent
            opacity={0}
            depthWrite={false}
            roughness={0.95}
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

    // Subtle suspension breathing & engine vibration
    const driving = p > DRIVE_FROM - 0.02 && p < DRIVE_TO + 0.02 ? 1 : 0.25;
    if (body.current) {
      body.current.position.y = Math.sin(clock.elapsedTime * 18) * 0.008 * driving;
      body.current.rotation.z = Math.cos(clock.elapsedTime * 7) * 0.005 * driving;
    }
  });

  return (
    <group ref={g} position={a} rotation-y={layout.truckRot}>
      <group ref={body}>
        {/* Heavy-duty chassis */}
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.56, 0.16, 1.0]} />
          <meshStandardMaterial color="#1a2420" roughness={0.55} metalness={0.35} />
        </mesh>

        {/* Sculpted cab with clearcoat emerald finish */}
        <RoundedBox args={[0.78, 0.9, 1.06]} radius={0.12} smoothness={4} position={[0.86, 0.92, 0]} castShadow>
          <meshPhysicalMaterial
            color="#14382d"
            roughness={0.32}
            metalness={0.15}
            clearcoat={0.75}
            clearcoatRoughness={0.16}
          />
        </RoundedBox>
        {/* Front grille & chrome bumper accent */}
        <mesh position={[1.254, 0.74, 0]}>
          <boxGeometry args={[0.015, 0.2, 0.66]} />
          <meshStandardMaterial color="#27332e" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[1.26, 0.44, 0]} castShadow>
          <boxGeometry args={[0.06, 0.08, 1.08]} />
          <meshStandardMaterial color="#cfd8d5" roughness={0.25} metalness={0.85} />
        </mesh>

        {/* Windshield & side window glass */}
        <mesh position={[1.255, 1.04, 0]}>
          <boxGeometry args={[0.02, 0.36, 0.88]} />
          <meshPhysicalMaterial
            color="#9bc7b3"
            roughness={0.08}
            metalness={0.1}
            clearcoat={1}
            transparent
            opacity={0.88}
          />
        </mesh>
        <mesh position={[0.95, 1.04, 0.535]}>
          <boxGeometry args={[0.36, 0.3, 0.01]} />
          <meshPhysicalMaterial color="#9bc7b3" roughness={0.1} clearcoat={0.9} />
        </mesh>
        <mesh position={[0.95, 1.04, -0.535]}>
          <boxGeometry args={[0.36, 0.3, 0.01]} />
          <meshPhysicalMaterial color="#9bc7b3" roughness={0.1} clearcoat={0.9} />
        </mesh>

        {/* Side mirrors */}
        {[-0.56, 0.56].map((z, idx) => (
          <group key={idx} position={[1.12, 1.06, z]}>
            <mesh position={[0, 0, z > 0 ? 0.04 : -0.04]}>
              <boxGeometry args={[0.05, 0.16, 0.05]} />
              <meshStandardMaterial color="#1d2623" roughness={0.4} metalness={0.5} />
            </mesh>
          </group>
        ))}

        {/* Headlights */}
        <mesh position={[1.27, 0.62, 0.36]}>
          <boxGeometry args={[0.02, 0.1, 0.16]} />
          <meshBasicMaterial color="#fff4c9" toneMapped={false} />
        </mesh>
        <mesh position={[1.27, 0.62, -0.36]}>
          <boxGeometry args={[0.02, 0.1, 0.16]} />
          <meshBasicMaterial color="#fff4c9" toneMapped={false} />
        </mesh>

        {/* Cargo box: floor, back/top/end walls, glass front wall, sage & brass trim */}
        <group position={[-0.4, 0.47, 0]}>
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[1.72, 0.04, 1.06]} />
            <meshStandardMaterial color="#d8cdb6" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.74, -0.52]} castShadow receiveShadow>
            <boxGeometry args={[1.72, 1.46, 0.03]} />
            <meshStandardMaterial color="#f6f3eb" roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.47, 0]}>
            <boxGeometry args={[1.74, 0.02, 1.08]} />
            <meshPhysicalMaterial color="#c7d9cb" transparent opacity={0.22} roughness={0.08} clearcoat={0.8} depthWrite={false} />
          </mesh>
          <mesh position={[0.85, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.03, 1.46, 1.06]} />
            <meshStandardMaterial color="#efe9da" roughness={0.55} />
          </mesh>
          <mesh position={[-0.86, 0.74, 0]}>
            <boxGeometry args={[0.02, 1.46, 1.06]} />
            <meshPhysicalMaterial color="#c7d9cb" transparent opacity={0.24} roughness={0.1} clearcoat={0.7} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.74, 0.53]}>
            <boxGeometry args={[1.72, 1.46, 0.01]} />
            <meshPhysicalMaterial color="#c7d9cb" transparent opacity={0.16} roughness={0.06} clearcoat={0.9} depthWrite={false} />
          </mesh>

          {/* Frame edges */}
          {[
            [0, 1.47, 0.53, 1.76, 0.05, 0.05],
            [0, 0.04, 0.53, 1.76, 0.05, 0.05],
            [-0.86, 0.74, 0.53, 0.05, 1.5, 0.05],
            [0.86, 0.74, 0.53, 0.05, 1.5, 0.05],
          ].map(([x, y, z, w, h, d], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color="#14382d" roughness={0.45} metalness={0.15} />
            </mesh>
          ))}

          {/* Signature sage & brass livery stripe */}
          <mesh position={[0, 1.25, -0.54]}>
            <boxGeometry args={[1.72, 0.12, 0.012]} />
            <meshStandardMaterial color="#7cb594" roughness={0.45} />
          </mesh>
          <mesh position={[0, 1.18, -0.54]}>
            <boxGeometry args={[1.72, 0.018, 0.014]} />
            <meshStandardMaterial color="#cfa963" roughness={0.3} metalness={0.8} />
          </mesh>

          <Straps easedRef={easedRef} />

          {/* The load */}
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

      {/* Wheels with tire tread & alloy hub */}
      <group ref={wheels}>
        {WHEELS.map(([x, z], i) => (
          <group key={i} position={[x, 0.24, z]}>
            <mesh rotation-x={Math.PI / 2} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.16, 24]} />
              <meshStandardMaterial color="#181f1d" roughness={0.78} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position={[0, 0, z > 0 ? 0.081 : -0.081]}>
              <cylinderGeometry args={[0.125, 0.125, 0.012, 16]} />
              <meshStandardMaterial color="#cfd8d5" roughness={0.28} metalness={0.85} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position={[0, 0, z > 0 ? 0.086 : -0.086]}>
              <cylinderGeometry args={[0.045, 0.045, 0.014, 8]} />
              <meshStandardMaterial color="#cfa963" roughness={0.3} metalness={0.85} />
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
  const easedRef = useRef(0);
  const slotsRef = useRef(new Map<string, HTMLElement | null>());
  const homeFly = toLocal(cargoAt(layout.truckFrom, layout.truckRot), layout.oldHome);
  const newFly = toLocal(cargoAt(layout.truckTo, layout.truckRot), layout.newHome);
  const shadows = typeof window !== "undefined" && window.innerWidth >= 768;
  const reach = 11;

  return (
    <>
      <Canvas
        shadows={shadows ? "soft" : false}
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 34, near: 0.1, far: 90, position: layout.keys[0].pos(0) }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        <Rig progRef={progRef} easedRef={easedRef} layout={layout} />
        <hemisphereLight args={["#fffbf2", "#c2d6c7", 1.15]} />
        <directionalLight
          position={[4, 9, 6]}
          intensity={1.95}
          color="#fff5e4"
          castShadow={shadows}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-reach}
          shadow-camera-right={reach}
          shadow-camera-top={layout.tall ? 11 : 6}
          shadow-camera-bottom={layout.tall ? -11 : -6}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />
        {/* Cool-tinted rim light for crisp edge definition */}
        <directionalLight position={[-6, 5, -5]} intensity={0.55} color="#d9efe4" />

        <Shadowed>
          <Base layout={layout} />
          <Home at={layout.oldHome} side={layout.oldSide} wall="#faf7ef" floor="#e3d2b4" path={layout.path} />
          <Home at={layout.newHome} side={layout.newSide} wall="#e1ece4" floor="#e6d7bc" path={layout.path} />
          <Road layout={layout} />
          <Trees layout={layout} />

          {/* Old home cargo until loaded */}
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

          {/* New home cargo */}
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
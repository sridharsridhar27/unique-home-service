"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { C, SEPTIC_POS, SEPTIC_THETA, SUMP_POS, polar, DEG } from "./palette";
import { Particles, hash, useLevel } from "./Fx";

/*
 * Outdoor cleaning stories for the tour — each plays a clear "dirty → clean" action:
 *   Garden      fallen leaves swirl up and gather into a pile by a leaf bag + rake; sprinkler arcs; fresh sparkle
 *   Water tank  algae stains fade while a pressure-wash jet sprays into the open hatch; rinse drips; glints
 *   Sump        murky water clears as a vacuum hose sucks sludge out to a cleaning cart on the lawn
 *   Septic      a second vacuum hose drains the sludge layer; it sinks and fades
 */

/** seconds since `on` last became true (or -1 while off) */
function useSince(on: boolean) {
  const state = useRef({ on: false, t0: 0 });
  const since = useRef(-1);
  useFrame(({ clock }) => {
    if (state.current.on !== on) {
      state.current.on = on;
      state.current.t0 = clock.elapsedTime;
    }
    since.current = on ? clock.elapsedTime - state.current.t0 : -1;
  });
  return since;
}

const ease = (x: number) => x * x * (3 - 2 * x);

/* ═════════════════════ Garden: leaves gathered into a pile ═════════════════════ */

const GARDEN = { x: -1.05, z: -1.3 };
const PILE: [number, number, number] = [-0.66, 0.06, -1.42];
const LEAF_COLORS = ["#c9a86a", "#b8894f", "#d9c07c", "#a7b46a"];
const LEAVES = Array.from({ length: 24 }, (_, i) => {
  const a = hash(i + 11) * Math.PI * 2;
  const r = Math.sqrt(hash(i + 31));
  return {
    from: [GARDEN.x + Math.cos(a) * r * 0.5, 0.058, GARDEN.z + Math.sin(a) * r * 0.32] as const,
    to: [PILE[0] + (hash(i + 5) - 0.5) * 0.12, PILE[1] + hash(i + 7) * 0.07, PILE[2] + (hash(i + 9) - 0.5) * 0.1] as const,
    spin: 2 + hash(i + 3) * 4,
    color: LEAF_COLORS[i % LEAF_COLORS.length],
    delay: hash(i + 13) * 0.35,
  };
});

export function GardenCleanup({ on }: { on: boolean }) {
  const level = useLevel(on, 1.6);
  const leaves = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const lv = level.current ?? 0;
    const t = clock.elapsedTime;
    LEAVES.forEach((leaf, i) => {
      const m = leaves.current[i];
      if (!m) return;
      const k = ease(THREE.MathUtils.clamp((lv - leaf.delay) / (1 - leaf.delay), 0, 1));
      const lift = Math.sin(k * Math.PI) * 0.28; // swirl up into the air on the way
      m.position.set(
        THREE.MathUtils.lerp(leaf.from[0], leaf.to[0], k) + Math.sin(k * 9 + i) * 0.06 * Math.sin(k * Math.PI),
        THREE.MathUtils.lerp(leaf.from[1], leaf.to[1], k) + lift,
        THREE.MathUtils.lerp(leaf.from[2], leaf.to[2], k) + Math.cos(k * 7 + i) * 0.05 * Math.sin(k * Math.PI)
      );
      m.rotation.set(-Math.PI / 2 + Math.sin(t * leaf.spin) * k * 1.2, 0, i + t * leaf.spin * Math.sin(k * Math.PI));
    });
  });

  return (
    <group>
      {LEAVES.map((leaf, i) => (
        <mesh
          key={i}
          ref={(m) => {
            leaves.current[i] = m;
          }}
          position={[...leaf.from]}
          rotation-x={-Math.PI / 2}
          scale={[1, 0.55, 1]}
        >
          <circleGeometry args={[0.032, 10]} />
          <meshStandardMaterial color={leaf.color} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* leaf bag */}
      <group position={[PILE[0] + 0.16, 0.05, PILE[2] - 0.06]}>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.18, 18, 1, true]} />
          <meshStandardMaterial color={C.deepSage} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.18, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.07, 0.008, 8, 20]} />
          <meshStandardMaterial color={C.forest} />
        </mesh>
        {/* rake leaning on the bag */}
        <group position={[-0.05, 0, 0.06]} rotation-z={0.35} rotation-y={0.4}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.007, 0.007, 0.6, 8]} />
            <meshStandardMaterial color="#b58a55" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.13, 0.012, 0.02]} />
            <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.4} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[-0.06 + i * 0.02, -0.018, 0]}>
              <boxGeometry args={[0.004, 0.04, 0.004]} />
              <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </group>
      {/* fresh-lawn sparkle once tidy */}
      <Particles
        on={on}
        count={14}
        life={1.1}
        size={0.014}
        color="#ffffff"
        glow
        path={(k, i) => [GARDEN.x + (hash(i) - 0.5) * 0.9, 0.08 + k * 0.12, GARDEN.z + (hash(i + 1) - 0.5) * 0.6]}
      />
    </group>
  );
}

/* ═════════════════════ Water tank: pressure-wash + algae fade ═════════════════════ */

const TANK = { x: SUMP_POS[0], z: SUMP_POS[2], baseY: 0.05 };
const ALGAE: [number, number, number][] = [
  // [angle around the tank (deg), height, radius]
  [40, 0.86, 0.06],
  [70, 1.08, 0.075],
  [95, 0.9, 0.05],
  [58, 1.2, 0.045],
  [115, 1.12, 0.06],
  [20, 1.02, 0.05],
];

export function TankCleaning({ on }: { on: boolean }) {
  const since = useSince(on);
  const stains = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const wand = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const s = since.current ?? -1;
    stains.current.forEach((m, i) => {
      if (!m) return;
      // appear dirty on arrival, then wash away
      m.opacity = s < 0 ? 0 : 0.6 * (1 - THREE.MathUtils.clamp((s - 0.25 - i * 0.06) / 0.9, 0, 1));
    });
    const w = wand.current;
    if (w) {
      w.visible = s >= 0;
      w.rotation.z = -0.5 + Math.sin(clock.elapsedTime * 3) * 0.12;
    }
  });

  const top = TANK.baseY + 1.36;
  const nozzle: [number, number, number] = [TANK.x - 0.2, top + 0.22, TANK.z + 0.12];

  return (
    <group>
      {ALGAE.map(([deg, y, r], i) => {
        const a = deg * DEG;
        return (
          <mesh
            key={i}
            position={[TANK.x + Math.sin(a) * 0.318, TANK.baseY + y, TANK.z + Math.cos(a) * 0.318]}
            rotation-y={a}
          >
            <circleGeometry args={[r, 18]} />
            <meshBasicMaterial
              ref={(m) => {
                stains.current[i] = m;
              }}
              color="#58693a"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        );
      })}
      {/* pressure-wash wand above the open hatch */}
      <group ref={wand} position={nozzle} visible={false}>
        <mesh position={[-0.12, 0.02, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.008, 0.008, 0.24, 8]} />
          <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[-0.25, -0.03, 0]}>
          <boxGeometry args={[0.03, 0.08, 0.025]} />
          <meshStandardMaterial color={C.glow} roughness={0.6} />
        </mesh>
      </group>
      {/* high-pressure jet into the hatch */}
      <Particles
        on={on}
        count={22}
        life={0.45}
        size={0.012}
        color={C.waterLight}
        glow
        path={(k, i) => [
          nozzle[0] + k * 0.2 + (hash(i) - 0.5) * 0.03 * k,
          nozzle[1] - k * 0.24,
          nozzle[2] - k * 0.12 + (hash(i + 2) - 0.5) * 0.03 * k,
        ]}
      />
      {/* rinse water running down the outside */}
      <Particles
        on={on}
        count={14}
        life={1}
        size={0.01}
        color={C.waterLight}
        glow
        path={(k, i) => {
          const a = (20 + hash(i) * 100) * DEG;
          return [TANK.x + Math.sin(a) * 0.322, TANK.baseY + 1.28 - k * 0.6, TANK.z + Math.cos(a) * 0.322];
        }}
      />
      {/* spotless glints */}
      <Particles
        on={on}
        count={8}
        life={0.9}
        size={0.016}
        color="#ffffff"
        glow
        path={(k, i) => {
          const a = (30 + hash(i + 4) * 90) * DEG;
          return [TANK.x + Math.sin(a) * 0.36, TANK.baseY + 0.8 + hash(i + 6) * 0.5, TANK.z + Math.cos(a) * 0.36 + k * 0.01];
        }}
      />
    </group>
  );
}

/* ═════════════════════ Vacuum cleaning cart + hoses (sump & septic) ═════════════════════ */

export const CART_POS = polar(1.92, 77 * DEG, 0.05);

function VacuumCart() {
  return (
    <group position={CART_POS} rotation-y={-0.6}>
      <RoundedBox args={[0.24, 0.16, 0.16]} radius={0.025} smoothness={3} position={[0, 0.13, 0]}>
        <meshStandardMaterial color={C.ivory} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.215, 0]}>
        <boxGeometry args={[0.2, 0.012, 0.12]} />
        <meshStandardMaterial color={C.forest} roughness={0.4} />
      </mesh>
      <mesh position={[0.06, 0.13, 0.081]}>
        <boxGeometry args={[0.06, 0.03, 0.002]} />
        <meshStandardMaterial color={C.sage} emissive={C.sage} emissiveIntensity={0.8} toneMapped={false} />
      </mesh>
      {/* tank drum */}
      <mesh position={[-0.05, 0.25, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.04, 0.04, 0.12, 16]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.4} />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.035, 0.085]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.035, 0.035, 0.02, 16]} />
          <meshStandardMaterial color={C.forest} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.13, 0.25, 0]} rotation-z={-0.3}>
        <cylinderGeometry args={[0.008, 0.008, 0.2, 8]} />
        <meshStandardMaterial color={C.forest} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Hose({ points, on, color }: { points: [number, number, number][]; on: boolean; color: string }) {
  const { curve, geo } = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return { curve: c, geo: new THREE.TubeGeometry(c, 48, 0.014, 8, false) };
  }, [points]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={C.forestSoft} roughness={0.5} transparent opacity={0.85} />
      </mesh>
      <Particles
        on={on}
        count={16}
        life={1}
        size={0.012}
        color={color}
        path={(k) => {
          curve.getPoint(k, tmp);
          return [tmp.x, tmp.y, tmp.z];
        }}
      />
    </group>
  );
}

/* ═════════════════════ Sump: murky → clear ═════════════════════ */

export function SumpCleaning({ on }: { on: boolean }) {
  const since = useSince(on);
  const murk = useRef<THREE.MeshStandardMaterial>(null);
  const sludge = useRef<THREE.MeshStandardMaterial>(null);
  const hoseGroup = useRef<THREE.Group>(null);
  const level = useLevel(on, 4);

  useFrame(() => {
    const s = since.current ?? -1;
    const clear = s < 0 ? 1 : THREE.MathUtils.clamp((s - 0.3) / 1.2, 0, 1);
    if (murk.current) murk.current.opacity = 0.62 * (1 - clear);
    if (sludge.current) sludge.current.opacity = 0.9 * (1 - clear);
    if (hoseGroup.current) hoseGroup.current.visible = (level.current ?? 0) > 0.02;
  });

  const [sx, , sz] = SUMP_POS;
  const points = useMemo<[number, number, number][]>(
    () => [
      [sx - 0.05, -0.7, sz + 0.05],
      [sx - 0.05, -0.2, sz + 0.05],
      [sx - 0.02, 0.18, sz + 0.12],
      [(sx + CART_POS[0]) / 2, 0.16, (sz + CART_POS[2]) / 2],
      [CART_POS[0] - 0.08, 0.26, CART_POS[2] - 0.05],
    ],
    [sx, sz]
  );

  return (
    <group>
      {/* murky tint inside the sump water */}
      <mesh position={[sx, -0.53, sz]}>
        <cylinderGeometry args={[0.37, 0.37, 0.56, 40]} />
        <meshStandardMaterial ref={murk} color="#7b6a48" transparent opacity={0} roughness={0.6} depthWrite={false} />
      </mesh>
      {/* sludge on the floor */}
      <mesh position={[sx, -0.79, sz]}>
        <cylinderGeometry args={[0.36, 0.36, 0.05, 40]} />
        <meshStandardMaterial ref={sludge} color="#4d4330" transparent opacity={0} roughness={0.8} depthWrite={false} />
      </mesh>
      <group ref={hoseGroup} visible={false}>
        <Hose points={points} on={on} color="#6e5f40" />
      </group>
    </group>
  );
}

/* ═════════════════════ Septic: sludge layer drained ═════════════════════ */

export function SepticCleaning({ on }: { on: boolean }) {
  const since = useSince(on);
  const layer = useRef<THREE.Mesh>(null);
  const layerMat = useRef<THREE.MeshStandardMaterial>(null);
  const hoseGroup = useRef<THREE.Group>(null);
  const level = useLevel(on, 4);

  useFrame(() => {
    const s = since.current ?? -1;
    const drain = s < 0 ? 0 : THREE.MathUtils.clamp((s - 0.3) / 1.3, 0, 1);
    if (layer.current) layer.current.position.y = -0.37 - drain * 0.3;
    if (layerMat.current) layerMat.current.opacity = 0.95 * (1 - drain * 0.85);
    if (hoseGroup.current) hoseGroup.current.visible = (level.current ?? 0) > 0.02;
  });

  // septic tank local frame (rotated by SEPTIC_THETA around y)
  const toWorld = (lx: number, y: number, lz: number): [number, number, number] => {
    const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), SEPTIC_THETA);
    return [SEPTIC_POS[0] + v.x, y, SEPTIC_POS[2] + v.z];
  };
  const points = useMemo<[number, number, number][]>(
    () => [
      toWorld(-0.2, -0.45, 0),
      toWorld(-0.2, -0.05, 0),
      toWorld(-0.2, 0.2, 0.05),
      toWorld(0.05, 0.22, 0.25),
      [CART_POS[0] - 0.1, 0.24, CART_POS[2] + 0.06],
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <group>
      {/* scum / sludge layer on top of the first chamber */}
      <group position={[SEPTIC_POS[0], 0, SEPTIC_POS[2]]} rotation-y={SEPTIC_THETA}>
        <mesh ref={layer} position={[-0.18, -0.37, 0]}>
          <boxGeometry args={[0.6, 0.05, 0.46]} />
          <meshStandardMaterial ref={layerMat} color="#4a4231" transparent opacity={0.95} roughness={0.8} />
        </mesh>
      </group>
      <group ref={hoseGroup} visible={false}>
        <Hose points={points} on={on} color="#5c5238" />
      </group>
    </group>
  );
}

/** Cart is shared by the sump + septic stops */
export function CleaningCart() {
  return <VacuumCart />;
}

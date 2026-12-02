"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import Underground from "./Underground";
import { C, DEG, ISLAND, SUMP_POS, polar } from "./palette";

export { C } from "./palette";

/* ───────────── Small building blocks ───────────── */

function Window({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh>
        <boxGeometry args={[0.46, 0.46, 0.04]} />
        <meshStandardMaterial color={C.forest} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <boxGeometry args={[0.37, 0.37, 0.03]} />
        <meshStandardMaterial color={C.glow} emissive={C.glow} emissiveIntensity={0.55} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <boxGeometry args={[0.03, 0.37, 0.015]} />
        <meshStandardMaterial color={C.forest} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <boxGeometry args={[0.37, 0.03, 0.015]} />
        <meshStandardMaterial color={C.forest} />
      </mesh>
    </group>
  );
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.045, 0.07, 0.5, 8]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <icosahedronGeometry args={[0.38, 1]} />
        <meshStandardMaterial color={C.sage} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0.14, 0.98, 0.06]}>
        <icosahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color={C.pale} roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

function Bush({ position, color = C.sage, r = 0.18 }: { position: [number, number, number]; color?: string; r?: number }) {
  return (
    <mesh position={position}>
      <icosahedronGeometry args={[r, 1]} />
      <meshStandardMaterial color={color} roughness={0.85} flatShading />
    </mesh>
  );
}

/** Overhead water tank on a stand — sits right above the sump */
function WaterTank({ position }: { position: [number, number, number] }) {
  const legs: [number, number][] = [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ];
  return (
    <group position={position}>
      {legs.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.3, z]}>
          <boxGeometry args={[0.05, 0.6, 0.05]} />
          <meshStandardMaterial color={C.forest} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[0.62, 0.06, 0.62]} />
        <meshStandardMaterial color={C.forest} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.97, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.64, 40]} />
        <meshStandardMaterial color={C.pale} roughness={0.35} />
      </mesh>
      {[0.82, 1.1].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.325, 0.016, 8, 40]} />
          <meshStandardMaterial color={C.sage} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.29, 0]} scale={[1, 0.28, 1]}>
        <sphereGeometry args={[0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={C.pale} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.37, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.06, 24]} />
        <meshStandardMaterial color={C.forest} roughness={0.5} />
      </mesh>
      {/* supply pipe across to the house */}
      <mesh position={[-0.585, 0.75, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.025, 0.025, 0.59, 10]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** House-cleaning kit by the front door: bucket of soapy water + mop */
function CleaningKit({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation-y={-0.4}>
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.105, 0.085, 0.15, 24, 1, true]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.003, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.085, 24]} />
        <meshStandardMaterial color={C.deepSage} />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.105, 0.012, 8, 28]} />
        <meshStandardMaterial color={C.ivory} roughness={0.4} />
      </mesh>
      {/* soapy water */}
      <mesh position={[0, 0.125, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.098, 24]} />
        <meshStandardMaterial color={C.waterLight} roughness={0.1} />
      </mesh>
      {[
        [0.03, 0.15, 0.02, 0.028],
        [-0.04, 0.155, -0.02, 0.022],
        [0.0, 0.16, -0.05, 0.018],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 12, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.05} transparent opacity={0.85} />
        </mesh>
      ))}
      {/* mop leaning in the bucket */}
      <group position={[0.02, 0.06, 0]} rotation-z={-0.32}>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.72, 8]} />
          <meshStandardMaterial color={C.forest} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.05, 0.065, 0.08, 12]} />
          <meshStandardMaterial color={C.ivory} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

/** Garden: picket fence curving around the back of the island */
function Fence() {
  const from = 148 * DEG;
  const to = 252 * DEG;
  const r = 2.1;
  const count = 14;
  const pickets = Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));
  const arc = to - from;

  return (
    <group>
      {pickets.map((theta, i) => (
        <group key={i} position={polar(r, theta, 0.05)} rotation-y={theta}>
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[0.055, 0.26, 0.025]} />
            <meshStandardMaterial color={C.ivory} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.27, 0]} rotation-z={Math.PI / 4}>
            <boxGeometry args={[0.039, 0.039, 0.025]} />
            <meshStandardMaterial color={C.ivory} roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* rails: torus arcs, rotated so the arc runs from `from` to `to` */}
      {[0.11, 0.2].map((y) => (
        <group key={y} position={[0, 0.05 + y, 0]} rotation-y={from - (Math.PI / 2 - arc)}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[r - 0.02, 0.012, 6, 48, arc]} />
            <meshStandardMaterial color={C.ivory} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Garden: small flower beds along the path and around the trees */
const FLOWERS: [number, number][] = [
  [-0.62, 1.15], [-0.7, 1.42], [-0.58, 1.72], [0.12, 1.42], [0.22, 1.7], [0.1, 1.98],
  [-1.92, 0.12], [-1.55, 0.95], [-1.95, 0.75], [-1.42, 0.2],
  [-0.9, -1.62], [-1.62, -0.95], [-0.55, -1.85],
];
const FLOWER_COLORS = [C.ivory, "#ffffff", C.pale, C.glow];

function Flowers() {
  return (
    <group>
      {FLOWERS.map(([x, z], i) => (
        <group key={i} position={[x, 0.05, z]}>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.08, 5]} />
            <meshStandardMaterial color={C.deepSage} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <icosahedronGeometry args={[0.042, 0]} />
            <meshStandardMaterial color={FLOWER_COLORS[i % FLOWER_COLORS.length]} roughness={0.6} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** House cleaning: 4-point sparkle glints that twinkle on clean surfaces */
function Glint({ position, phase, size = 0.13 }: { position: [number, number, number]; phase: number; size?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    const a = 1;
    const b = 0.16;
    s.moveTo(0, a);
    s.lineTo(b, b);
    s.lineTo(a, 0);
    s.lineTo(b, -b);
    s.lineTo(0, -a);
    s.lineTo(-b, -b);
    s.lineTo(-a, 0);
    s.lineTo(-b, b);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);

  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = clock.elapsedTime * 1.4 + phase;
    const pulse = Math.pow(Math.max(0, Math.sin(t)), 6);
    m.scale.setScalar(size * pulse + 0.0001);
    m.rotation.z = t * 0.5;
  });

  return (
    <Billboard position={position}>
      <mesh ref={ref} geometry={geometry}>
        <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={0.95} depthWrite={false} />
      </mesh>
    </Billboard>
  );
}

/* ───────────── The home ───────────── */

export default function CleanHome() {
  // Gable roof: extruded triangle with a soft bevel
  const roofGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.18, 0);
    shape.lineTo(1.18, 0);
    shape.lineTo(0, 0.86);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.78,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -0.89);
    return geo;
  }, []);

  const stones: [number, number][] = [
    [-0.2, 1.12],
    [-0.08, 1.5],
    [-0.24, 1.88],
  ];

  return (
    <group>
      {/* island body + underground sump / septic cut-away */}
      <Underground />

      {/* lawn (also the "roof" over the cut-away) */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[ISLAND.lawnRadius, ISLAND.lawnRadius, 0.06, 72]} />
        <meshStandardMaterial color={C.lawn} roughness={0.95} />
      </mesh>
      {/* ivory rim around the lawn */}
      <mesh position={[0, 0.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ISLAND.lawnRadius, 0.025, 8, 96]} />
        <meshStandardMaterial color={C.ivory} roughness={0.6} />
      </mesh>

      {/* stepping-stone path */}
      {stones.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.065, z]}>
          <cylinderGeometry args={[0.17, 0.17, 0.03, 24]} />
          <meshStandardMaterial color={C.ivory} roughness={0.8} />
        </mesh>
      ))}

      {/* house */}
      <group position={[-0.25, 0.05, -0.15]}>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[2.0, 0.12, 1.65]} />
          <meshStandardMaterial color={C.pale} roughness={0.7} />
        </mesh>
        <RoundedBox args={[1.9, 1.25, 1.55]} radius={0.05} smoothness={4} position={[0, 0.69, 0]}>
          <meshStandardMaterial color={C.wall} roughness={0.55} />
        </RoundedBox>
        <mesh geometry={roofGeometry} position={[0, 1.31, 0]}>
          <meshStandardMaterial color={C.forest} roughness={0.45} />
        </mesh>
        <mesh position={[0.55, 1.78, -0.35]}>
          <boxGeometry args={[0.24, 0.5, 0.24]} />
          <meshStandardMaterial color={C.pale} roughness={0.6} />
        </mesh>
        <mesh position={[0.55, 2.05, -0.35]}>
          <boxGeometry args={[0.3, 0.05, 0.3]} />
          <meshStandardMaterial color={C.forest} roughness={0.5} />
        </mesh>

        {/* door + frame + awning */}
        <mesh position={[0, 0.5, 0.785]}>
          <boxGeometry args={[0.54, 0.84, 0.04]} />
          <meshStandardMaterial color={C.deepSage} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.48, 0.8]}>
          <boxGeometry args={[0.44, 0.74, 0.04]} />
          <meshStandardMaterial color={C.forest} roughness={0.45} />
        </mesh>
        <mesh position={[0.13, 0.48, 0.83]}>
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshStandardMaterial color={C.sage} metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.97, 0.9]} rotation-x={0.18}>
          <boxGeometry args={[0.74, 0.05, 0.3]} />
          <meshStandardMaterial color={C.forest} roughness={0.5} />
        </mesh>
        {/* doormat */}
        <mesh position={[0, 0.005, 1.0]}>
          <boxGeometry args={[0.5, 0.012, 0.22]} />
          <meshStandardMaterial color={C.sage} roughness={0.95} />
        </mesh>

        {/* windows */}
        <Window position={[-0.6, 0.8, 0.79]} />
        <Window position={[0.6, 0.8, 0.79]} />
        <Window position={[0.965, 0.78, 0.05]} rotation={Math.PI / 2} />
        <Window position={[-0.965, 0.78, 0.05]} rotation={-Math.PI / 2} />
      </group>

      {/* overhead water tank — directly above the sump */}
      <WaterTank position={[SUMP_POS[0], 0.05, SUMP_POS[2]]} />

      {/* house cleaning kit by the door */}
      <CleaningKit position={[0.32, 0.05, 1.02]} />

      {/* garden */}
      <Fence />
      <Flowers />
      <Tree position={[-1.68, 0.05, 0.55]} />
      <Tree position={[-1.3, 0.05, -1.35]} scale={0.85} />
      <Tree position={polar(1.85, 140 * DEG, 0.05)} scale={0.7} />
      <Bush position={[-0.85, 0.17, 0.92]} />
      <Bush position={[0.72, 0.15, 0.86]} color={C.pale} r={0.15} />
      <Bush position={[0.95, 0.13, 0.62]} r={0.11} />
      <Bush position={[-1.25, 0.14, -0.55]} color={C.pale} r={0.13} />

      {/* sparkle glints — "spotless" */}
      <Glint position={[-0.85, 1.12, 0.72]} phase={0} />
      <Glint position={[0.35, 0.98, 0.72]} phase={1.6} size={0.1} />
      <Glint position={[-0.62, 1.95, 0.35]} phase={3.1} size={0.15} />
      <Glint position={[SUMP_POS[0] + 0.22, 1.25, SUMP_POS[2] + 0.2]} phase={4.4} size={0.11} />
      <Glint position={[0.32, 0.38, 1.12]} phase={2.3} size={0.08} />
    </group>
  );
}

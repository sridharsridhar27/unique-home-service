"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ServiceId } from "@/lib/site";
import Underground from "./Underground";
import Interior, { Cctv } from "./Interior";
import { Fade, Halo, Lift, Particles, hash } from "./Fx";
import { TOUR } from "./tour";
import PowerToHome, { PoweredGlow, usePoweredEmissive, type PowerState } from "./Power";
import { CleaningCart, GardenCleanup, SepticCleaning, SumpCleaning, TankCleaning } from "./CleaningFx";
import { C, DEG, ISLAND, SUMP_POS, polar } from "./palette";

export { C } from "./palette";

/* ───────────── Modern Architectural Blocks ───────────── */

function ModernWindow({
  position,
  rotation = 0,
  width = 0.56,
  height = 0.88,
  panes = 2,
  power,
  delay = 0,
}: {
  position: [number, number, number];
  rotation?: number;
  width?: number;
  height?: number;
  panes?: number;
  /** electrical tour: follows the house power-up sequence */
  power?: RefObject<PowerState>;
  delay?: number;
}) {
  const backing = useRef<THREE.MeshStandardMaterial>(null);
  usePoweredEmissive(backing, power, 0.65, delay);
  const frameThickness = 0.032;
  const glassW = width - frameThickness * 2;
  const glassH = height - frameThickness * 2;

  return (
    <group position={position} rotation-y={rotation}>
      {/* Outer matte charcoal aluminum frame */}
      <mesh>
        <boxGeometry args={[width, height, 0.055]} />
        <meshStandardMaterial color={C.forest} roughness={0.35} metalness={0.35} />
      </mesh>

      {/* Recessed warm interior backing */}
      <mesh position={[0, 0, 0.008]}>
        <boxGeometry args={[glassW, glassH, 0.02]} />
        <meshStandardMaterial
          ref={backing}
          color={C.glow}
          emissive={C.glow}
          emissiveIntensity={0.65}
          roughness={0.25}
        />
      </mesh>

      {/* Reflective architectural glass layer */}
      <mesh position={[0, 0, 0.024]}>
        <boxGeometry args={[glassW, glassH, 0.012]} />
        <meshStandardMaterial
          color="#e8f4f2"
          roughness={0.08}
          metalness={0.15}
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Vertical mullions */}
      {panes > 1 &&
        Array.from({ length: panes - 1 }, (_, i) => {
          const offset = -glassW / 2 + (glassW * (i + 1)) / panes;
          return (
            <mesh key={i} position={[offset, 0, 0.032]}>
              <boxGeometry args={[0.02, glassH, 0.018]} />
              <meshStandardMaterial color={C.forest} roughness={0.35} metalness={0.35} />
            </mesh>
          );
        })}

      {/* Sleek sill */}
      <mesh position={[0, -height / 2 - 0.01, 0.02]}>
        <boxGeometry args={[width + 0.04, 0.022, 0.08]} />
        <meshStandardMaterial color={C.pale} roughness={0.45} />
      </mesh>
    </group>
  );
}

/** Architectural wall sconce with warm up/down glow */
function WallSconce({
  position,
  power,
  delay = 0,
}: {
  position: [number, number, number];
  power?: RefObject<PowerState>;
  delay?: number;
}) {
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  usePoweredEmissive(glow, power, 1.2, delay);
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.045, 0.14, 0.045]} />
        <meshStandardMaterial color={C.forest} roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <boxGeometry args={[0.032, 0.15, 0.032]} />
        <meshStandardMaterial
          ref={glow}
          color={C.glow}
          emissive={C.glow}
          emissiveIntensity={1.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Sculpted modern ornamental tree */
function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {/* Clean tapered trunk */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.032, 0.055, 0.56, 12]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.8} />
      </mesh>
      {/* Secondary branch */}
      <mesh position={[0.08, 0.48, 0.03]} rotation-z={-0.38}>
        <cylinderGeometry args={[0.02, 0.032, 0.28, 10]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.8} />
      </mesh>
      {/* Layered organic canopy */}
      <mesh position={[-0.04, 0.72, 0]} scale={[1.15, 0.78, 1.15]}>
        <icosahedronGeometry args={[0.34, 2]} />
        <meshStandardMaterial color={C.sage} roughness={0.78} />
      </mesh>
      <mesh position={[0.16, 0.88, 0.06]} scale={[1.1, 0.72, 1.1]}>
        <icosahedronGeometry args={[0.24, 2]} />
        <meshStandardMaterial color={C.pale} roughness={0.75} />
      </mesh>
      <mesh position={[-0.14, 0.92, -0.06]} scale={[1.05, 0.7, 1.05]}>
        <icosahedronGeometry args={[0.21, 2]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.8} />
      </mesh>
    </group>
  );
}

function Bush({
  position,
  color = C.sage,
  r = 0.18,
}: {
  position: [number, number, number];
  color?: string;
  r?: number;
}) {
  return (
    <mesh position={position} scale={[1.15, 0.78, 1.15]}>
      <sphereGeometry args={[r, 18, 14]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

/** Modernized overhead water tank on an architectural steel frame — sits directly above the sump */
function WaterTank({ position }: { position: [number, number, number] }) {
  const legs: [number, number][] = [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ];
  return (
    <group position={position}>
      {/* Steel support columns */}
      {legs.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.3, z]}>
          <boxGeometry args={[0.04, 0.6, 0.04]} />
          <meshStandardMaterial color={C.forest} roughness={0.4} metalness={0.45} />
        </mesh>
      ))}
      {/* Mid cross-bracing */}
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.48, 0.025, 0.48]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.45} metalness={0.35} />
      </mesh>
      {/* Top platform */}
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[0.62, 0.055, 0.62]} />
        <meshStandardMaterial color={C.forest} roughness={0.4} metalness={0.45} />
      </mesh>
      {/* Sleek matte cylindrical tank */}
      <mesh position={[0, 0.97, 0]}>
        <cylinderGeometry args={[0.31, 0.31, 0.64, 48]} />
        <meshStandardMaterial color={C.ivory} roughness={0.28} metalness={0.08} />
      </mesh>
      {/* Structural compression bands */}
      {[0.78, 0.97, 1.16].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.314, 0.012, 10, 48]} />
          <meshStandardMaterial color={C.sage} roughness={0.35} metalness={0.2} />
        </mesh>
      ))}
      {/* Domed top cap */}
      <mesh position={[0, 1.29, 0]} scale={[1, 0.24, 1]}>
        <sphereGeometry args={[0.31, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={C.ivory} roughness={0.28} />
      </mesh>
      {/* Inspection hatch */}
      <mesh position={[0, 1.36, 0]}>
        <cylinderGeometry args={[0.105, 0.105, 0.05, 28]} />
        <meshStandardMaterial color={C.forest} roughness={0.4} metalness={0.3} />
      </mesh>
      {/* Supply pipe across to the house */}
      <mesh position={[-0.585, 0.75, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.022, 0.022, 0.59, 14]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.35} metalness={0.4} />
      </mesh>
    </group>
  );
}

/** Minimalist modern house-cleaning kit by the front porch */
function CleaningKit({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation-y={-0.4}>
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.105, 0.088, 0.15, 32, 1, true]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.38} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.003, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.088, 32]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.105, 0.01, 10, 32]} />
        <meshStandardMaterial color={C.ivory} roughness={0.3} />
      </mesh>
      {/* Soapy water */}
      <mesh position={[0, 0.125, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.098, 32]} />
        <meshStandardMaterial color={C.waterLight} roughness={0.08} />
      </mesh>
      {[
        [0.03, 0.15, 0.02, 0.026],
        [-0.04, 0.155, -0.02, 0.02],
        [0.0, 0.16, -0.05, 0.016],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 14, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.05} transparent opacity={0.85} />
        </mesh>
      ))}
      {/* Sleek modern mop leaning in the bucket */}
      <group position={[0.02, 0.06, 0]} rotation-z={-0.3}>
        <mesh position={[0, 0.37, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.74, 12]} />
          <meshStandardMaterial color={C.forest} roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.12, 0.035, 0.065]} />
          <meshStandardMaterial color={C.ivory} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

/** Contemporary horizontal slatted architectural screen around the back of the garden */
function ModernScreen() {
  const from = 148 * DEG;
  const to = 252 * DEG;
  const r = 2.1;
  const postCount = 7;
  const posts = Array.from({ length: postCount }, (_, i) => from + ((to - from) * i) / (postCount - 1));
  const arc = to - from;

  return (
    <group>
      {/* Matte charcoal vertical posts */}
      {posts.map((theta, i) => (
        <group key={i} position={polar(r, theta, 0.05)} rotation-y={theta}>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.036, 0.32, 0.036]} />
            <meshStandardMaterial color={C.forest} roughness={0.4} metalness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Sleek horizontal architectural slats */}
      {[0.08, 0.145, 0.21, 0.275].map((y) => (
        <group key={y} position={[0, 0.05 + y, 0]} rotation-y={from - (Math.PI / 2 - arc)}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[r - 0.015, 0.011, 6, 64, arc]} />
            <meshStandardMaterial color={C.ivory} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Low-voltage architectural path bollard light */
function PathBollard({
  position,
  power,
  delay = 0,
}: {
  position: [number, number, number];
  power?: RefObject<PowerState>;
  delay?: number;
}) {
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  usePoweredEmissive(glow, power, 1.1, delay);
  return (
    <group position={position}>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.02, 0.024, 0.18, 14]} />
        <meshStandardMaterial color={C.forest} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.025, 14]} />
        <meshStandardMaterial
          ref={glow}
          color={C.glow}
          emissive={C.glow}
          emissiveIntensity={1.1}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Curated ornamental garden beds */
const FLOWERS: [number, number][] = [
  [-0.64, 1.15],
  [-0.72, 1.44],
  [-0.6, 1.74],
  [0.14, 1.42],
  [0.24, 1.72],
  [0.12, 1.98],
  [-1.92, 0.12],
  [-1.55, 0.95],
  [-1.95, 0.75],
  [-1.42, 0.2],
  [-0.9, -1.62],
  [-1.62, -0.95],
  [-0.55, -1.85],
];
const FLOWER_COLORS = [C.ivory, "#ffffff", C.pale, C.glow];

function Flowers() {
  return (
    <group>
      {FLOWERS.map(([x, z], i) => (
        <group key={i} position={[x, 0.05, z]}>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.08, 6]} />
            <meshStandardMaterial color={C.deepSage} />
          </mesh>
          <mesh position={[0, 0.088, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color={FLOWER_COLORS[i % FLOWER_COLORS.length]} roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 4-point sparkle glints that twinkle on spotless modern surfaces */
function Glint({
  position,
  phase,
  size = 0.13,
}: {
  position: [number, number, number];
  phase: number;
  size?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    const a = 1;
    const b = 0.14;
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
        <meshBasicMaterial
          color="#ffffff"
          toneMapped={false}
          transparent
          opacity={0.95}
          depthWrite={false}
        />
      </mesh>
    </Billboard>
  );
}

/** Garden cleaning: a small sprinkler that sprays arcs of water */
function Sprinkler({ on }: { on: boolean }) {
  return (
    <group position={[-1.45, 0.05, -0.98]}>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.022, 0.03, 0.08, 12]} />
        <meshStandardMaterial color={C.forest} metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <sphereGeometry args={[0.02, 12, 12]} />
        <meshStandardMaterial color={C.pale} metalness={0.5} roughness={0.25} />
      </mesh>
      <Particles
        on={on}
        count={46}
        life={1.1}
        size={0.02}
        color={C.waterLight}
        glow
        path={(k, i) => {
          const a = hash(i) * Math.PI * 2;
          const reach = 0.35 + hash(i + 9) * 0.3;
          return [Math.cos(a) * k * reach, 0.09 + 4 * k * (1 - k) * 0.32, Math.sin(a) * k * reach];
        }}
      />
    </group>
  );
}

/* ───────────── Premium Modern Home ───────────── */

type HomeProps = {
  /** lift the roof + turn the outer walls to glass so the rooms show */
  open?: boolean;
  /** the service the tour is featuring right now */
  activeId?: ServiceId | null;
};

export default function CleanHome({ open = false, activeId = null }: HomeProps) {
  const stop = TOUR.find((s) => s.id === activeId);

  // Electrical tour: shared "power" state that every light in the scene follows
  const power = useRef<PowerState>({ on: false, t0: 0 });
  const electricalOn = activeId === "electrical";
  useFrame(({ clock }) => {
    if (power.current.on !== electricalOn) {
      power.current.on = electricalOn;
      power.current.t0 = clock.elapsedTime;
    }
  });
  // Architectural floating concrete pavers
  const pavers: [number, number, number][] = [
    [-0.22, 1.12, 0.04],
    [-0.14, 1.48, -0.03],
    [-0.24, 1.84, 0.05],
  ];

  return (
    <group>
      {/* Island body + underground sump / septic cut-away */}
      <Underground />

      {/* Manicured lawn */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[ISLAND.lawnRadius, ISLAND.lawnRadius, 0.06, 96]} />
        <meshStandardMaterial color={C.lawn} roughness={0.88} />
      </mesh>

      {/* Crisp architectural perimeter curbing */}
      <mesh position={[0, 0.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ISLAND.lawnRadius, 0.024, 12, 112]} />
        <meshStandardMaterial color={C.ivory} roughness={0.45} />
      </mesh>

      {/* Floating rectangular concrete pavers */}
      {pavers.map(([x, z, rot], i) => (
        <group key={i} position={[x, 0.065, z]} rotation-y={rot}>
          <RoundedBox args={[0.42, 0.032, 0.24]} radius={0.012} smoothness={3}>
            <meshStandardMaterial color={C.ivory} roughness={0.55} />
          </RoundedBox>
        </group>
      ))}

      {/* Path bollard lights */}
      <PathBollard position={[-0.5, 0.05, 1.28]} power={power} delay={0.12} />
      <PathBollard position={[0.06, 0.05, 1.66]} power={power} delay={0.2} />

      {/* ─── Contemporary Multi-Volume Residence ─── */}
      <group position={[-0.25, 0.05, -0.15]}>
        {/* Elevated architectural concrete plinth */}
        <RoundedBox args={[2.14, 0.12, 1.76]} radius={0.02} smoothness={3} position={[0, 0.06, 0]}>
          <meshStandardMaterial color={C.pale} roughness={0.5} />
        </RoundedBox>

        {/* Floating entry porch steps */}
        <RoundedBox args={[0.72, 0.06, 0.34]} radius={0.015} smoothness={3} position={[-0.18, 0.03, 0.98]}>
          <meshStandardMaterial color={C.ivory} roughness={0.5} />
        </RoundedBox>

        {/* ── Outer shell: turns to glass when the tour opens the house ── */}
        <Fade open={open} amount={0}>
        {/* Main living pavilion (Left/Center volume) */}
        <RoundedBox args={[1.36, 1.32, 1.54]} radius={0.025} smoothness={4} position={[-0.28, 0.76, 0]}>
          <meshStandardMaterial color={C.wall} roughness={0.45} />
        </RoundedBox>

        {/* Secondary higher architectural wing (Right volume with vertical warm accent cladding) */}
        <RoundedBox args={[0.76, 1.54, 1.42]} radius={0.025} smoothness={4} position={[0.64, 0.87, -0.04]}>
          <meshStandardMaterial color={C.ivory} roughness={0.48} />
        </RoundedBox>

        {/* Vertical architectural louvers/fins on right wing */}
        {[-0.22, -0.11, 0, 0.11, 0.22].map((xOffset, i) => (
          <mesh key={i} position={[0.64 + xOffset, 0.87, 0.685]}>
            <boxGeometry args={[0.024, 1.42, 0.035]} />
            <meshStandardMaterial color={C.deepSage} roughness={0.45} />
          </mesh>
        ))}

        </Fade>

        {/* ── Roofs: lift off and fade when the house opens ── */}
        <Lift open={open} height={1.1}>
        {/* Cantilevered flat roof slab — Main pavilion */}
        <RoundedBox args={[1.64, 0.11, 1.84]} radius={0.02} smoothness={3} position={[-0.32, 1.46, 0.06]}>
          <meshStandardMaterial color={C.forest} roughness={0.38} metalness={0.2} />
        </RoundedBox>
        {/* Warm soffit underside + recessed linear LED cove */}
        <mesh position={[-0.32, 1.402, 0.06]}>
          <boxGeometry args={[1.56, 0.012, 1.76]} />
          <meshStandardMaterial color={C.pale} roughness={0.5} />
        </mesh>
        <PoweredGlow power={power} delay={0.45} base={0.95} position={[-0.32, 1.4, 0.91]} size={[1.48, 0.014, 0.018]} />

        {/* Cantilevered upper roof slab — Right wing */}
        <RoundedBox args={[0.96, 0.1, 1.66]} radius={0.02} smoothness={3} position={[0.66, 1.68, -0.02]}>
          <meshStandardMaterial color={C.forest} roughness={0.38} metalness={0.2} />
        </RoundedBox>

        {/* Sleek architectural chimney flue */}
        <mesh position={[0.72, 1.9, -0.38]}>
          <boxGeometry args={[0.18, 0.36, 0.18]} />
          <meshStandardMaterial color={C.forestSoft} roughness={0.4} metalness={0.3} />
        </mesh>

        </Lift>

        {/* ── Front + right facades: fade with the shell ── */}
        <Fade open={open} amount={0}>
        {/* Modern Pivot Front Door + Vertical Pull Handle */}
        <group position={[-0.18, 0.56, 0.775]}>
          {/* Dark architectural door surround */}
          <mesh>
            <boxGeometry args={[0.56, 0.94, 0.04]} />
            <meshStandardMaterial color={C.forest} roughness={0.35} metalness={0.3} />
          </mesh>
          {/* Flush timber/sage pivot door leaf */}
          <mesh position={[0, -0.01, 0.015]}>
            <boxGeometry args={[0.46, 0.86, 0.035]} />
            <meshStandardMaterial color={C.deepSage} roughness={0.42} />
          </mesh>
          {/* Vertical architectural pull bar */}
          <mesh position={[0.14, 0, 0.048]}>
            <boxGeometry args={[0.016, 0.42, 0.024]} />
            <meshStandardMaterial color={C.ivory} metalness={0.5} roughness={0.25} />
          </mesh>
        </group>

        {/* Flanking architectural sconces */}
        <WallSconce position={[-0.54, 0.78, 0.79]} power={power} delay={0.3} />
        <WallSconce position={[0.18, 0.78, 0.79]} power={power} delay={0.36} />

        {/* Cantilevered entrance canopy */}
        <RoundedBox args={[0.88, 0.055, 0.38]} radius={0.015} smoothness={3} position={[-0.18, 1.09, 0.92]}>
          <meshStandardMaterial color={C.forest} roughness={0.38} metalness={0.25} />
        </RoundedBox>
        {/* Under-canopy downlight */}
        <PoweredGlow power={power} delay={0.4} base={0.85} position={[-0.18, 1.06, 0.92]} size={[0.46, 0.01, 0.06]} />

        {/* Minimalist entrance mat */}
        <mesh position={[-0.18, 0.065, 1.0]}>
          <boxGeometry args={[0.52, 0.012, 0.22]} />
          <meshStandardMaterial color={C.sage} roughness={0.9} />
        </mesh>

        {/* Floor-to-ceiling & panoramic modern windows */}
        <ModernWindow position={[-0.72, 0.72, 0.78]} width={0.44} height={0.96} panes={2} power={power} delay={0.6} />
        <ModernWindow position={[0.64, 0.98, 0.685]} width={0.48} height={0.78} panes={2} power={power} delay={0.72} />
        <ModernWindow
          position={[1.03, 0.86, -0.04]}
          rotation={Math.PI / 2}
          width={0.92}
          height={0.94}
          panes={3}
          power={power}
          delay={0.84}
        />
        </Fade>

        {/* Rooms + 9 technical appliances (shown when open) */}
        <Interior open={open} activeId={activeId} />
        {/* CCTV on the outside corner of the wing */}
        <Cctv on={activeId === "cctv"} />

        <ModernWindow
          position={[-0.97, 0.76, 0.02]}
          rotation={-Math.PI / 2}
          width={0.86}
          height={0.88}
          panes={3}
          power={power}
          delay={0.55}
        />
      </group>

      {/* Overhead water tank — directly above the sump */}
      <WaterTank position={[SUMP_POS[0], 0.05, SUMP_POS[2]]} />

      {/* House cleaning kit by the porch */}
      <CleaningKit position={[0.34, 0.05, 1.02]} />

      {/* Modern landscaping */}
      <ModernScreen />
      <Flowers />
      <Tree position={[-1.0, 0.05, 1.82]} scale={0.9} />
      <Tree position={[-1.3, 0.05, -1.35]} scale={0.85} />
      <Tree position={polar(1.85, 140 * DEG, 0.05)} scale={0.7} />
      <Bush position={[-0.88, 0.16, 0.94]} />
      <Bush position={[0.74, 0.14, 0.86]} color={C.pale} r={0.15} />
      <Bush position={[0.96, 0.12, 0.62]} r={0.11} />
      <Bush position={[-1.25, 0.13, -0.55]} color={C.pale} r={0.13} />

      {/* Electrical: pole + service wire + smart meter / DB on the left wall */}
      <PowerToHome on={electricalOn} power={power} />

      {/* Outdoor cleaning stories */}
      <Sprinkler on={activeId === "garden"} />
      <GardenCleanup on={activeId === "garden"} />
      <TankCleaning on={activeId === "waterTank"} />
      <SumpCleaning on={activeId === "sump"} />
      <SepticCleaning on={activeId === "septic"} />
      <CleaningCart />

      {/* Highlight around the service the tour is featuring */}
      {TOUR.filter((s) => s.id !== "house").map((s) => (
        <Halo key={s.id} position={s.target} radius={s.fit * 0.62} on={stop?.id === s.id} />
      ))}

      {/* Sparkle glints — "spotless" */}
      <Glint position={[-0.96, 1.18, 0.74]} phase={0} />
      <Glint position={[0.42, 1.12, 0.68]} phase={1.6} size={0.11} />
      <Glint position={[-0.58, 1.62, 0.68]} phase={3.1} size={0.15} />
      <Glint position={[SUMP_POS[0] + 0.22, 1.25, SUMP_POS[2] + 0.2]} phase={4.4} size={0.11} />
      <Glint position={[0.34, 0.38, 1.12]} phase={2.3} size={0.08} />
    </group>
  );
}
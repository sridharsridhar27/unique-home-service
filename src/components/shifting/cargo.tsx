"use client";

import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { ShiftId } from "@/lib/site";

/* ── tiny building blocks & material helpers ── */
type V3 = [number, number, number];
type Box = {
  size: V3;
  at: V3;
  color: string;
  r?: number;
  rough?: number;
  metal?: number;
  clearcoat?: number;
  emissive?: string;
  emissiveIntensity?: number;
  rot?: V3;
};

/** A rounded box with physical sheen and shadow support. */
function Block({
  size,
  at,
  color,
  r = 0.035,
  rough = 0.65,
  metal = 0.04,
  clearcoat = 0,
  emissive = "#000000",
  emissiveIntensity = 0,
  rot,
}: Box) {
  return (
    <RoundedBox
      args={size}
      radius={Math.min(r, ...size.map((s) => s / 2.2))}
      smoothness={3}
      position={at}
      rotation={rot}
      castShadow
      receiveShadow
    >
      {clearcoat > 0 ? (
        <meshPhysicalMaterial
          color={color}
          roughness={rough}
          metalness={metal}
          clearcoat={clearcoat}
          clearcoatRoughness={0.18}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      ) : (
        <meshStandardMaterial
          color={color}
          roughness={rough}
          metalness={metal}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      )}
    </RoundedBox>
  );
}

/** Tapered mid-century furniture leg with brass ferrule tip */
function TaperedLeg({ at, height = 0.1 }: { at: V3; height?: number }) {
  return (
    <group position={at}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.022, 0.014, height, 12]} />
        <meshStandardMaterial color={WALNUT_DARK} roughness={0.45} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.0155, 0.014, 0.024, 12]} />
        <meshStandardMaterial color={BRASS} roughness={0.28} metalness={0.85} />
      </mesh>
    </group>
  );
}

/* ── curated luxury palette ── */
const WALNUT = "#b88456";
const WALNUT_DARK = "#7d5332";
const OAK_WARM = "#cfa06e";
const BRASS = "#d8b46c";
const CHROME = "#cfd8d5";
const OBSIDIAN = "#18201e";
const CARTON = "#c89d68";
const CARTON_EDGE = "#b08450";
const TAPE = "#efe0be";

/* ── furniture & appliances (local origin = floor, centred) ── */
export function Sofa() {
  return (
    <group>
      {/* Mid-century tapered legs */}
      <TaperedLeg at={[-0.56, 0, -0.21]} height={0.09} />
      <TaperedLeg at={[0.56, 0, -0.21]} height={0.09} />
      <TaperedLeg at={[-0.56, 0, 0.21]} height={0.09} />
      <TaperedLeg at={[0.56, 0, 0.21]} height={0.09} />

      {/* Walnut plinth rail */}
      <Block size={[1.26, 0.045, 0.52]} at={[0, 0.1, 0]} color={WALNUT_DARK} r={0.015} rough={0.45} />

      {/* Main upholstered deck, backrest & sculpted armrests */}
      <Block size={[1.28, 0.16, 0.55]} at={[0, 0.19, 0]} color="#5b9173" r={0.045} rough={0.82} />
      <Block size={[1.28, 0.36, 0.15]} at={[0, 0.42, -0.21]} color="#4e8265" r={0.05} rough={0.85} />
      <Block size={[0.14, 0.29, 0.55]} at={[-0.61, 0.31, 0]} color="#4e8265" r={0.05} rough={0.85} />
      <Block size={[0.14, 0.29, 0.55]} at={[0.61, 0.31, 0]} color="#4e8265" r={0.05} rough={0.85} />

      {/* Plush seat & lumbar cushions */}
      <Block size={[0.54, 0.095, 0.41]} at={[-0.28, 0.31, 0.04]} color="#78af8f" r={0.04} rough={0.88} />
      <Block size={[0.54, 0.095, 0.41]} at={[0.28, 0.31, 0.04]} color="#78af8f" r={0.04} rough={0.88} />
      <Block size={[0.5, 0.2, 0.09]} at={[-0.28, 0.43, -0.11]} color="#84ba9b" r={0.04} rough={0.88} />
      <Block size={[0.5, 0.2, 0.09]} at={[0.28, 0.43, -0.11]} color="#84ba9b" r={0.04} rough={0.88} />

      {/* Accent bouclé & terracotta throw pillows */}
      <Block
        size={[0.18, 0.18, 0.07]}
        at={[-0.45, 0.43, -0.02]}
        rot={[0.12, 0.35, -0.18]}
        color="#f2eadb"
        r={0.03}
        rough={0.92}
      />
      <Block
        size={[0.17, 0.17, 0.07]}
        at={[0.45, 0.43, -0.02]}
        rot={[0.12, -0.38, 0.2]}
        color="#d4845a"
        r={0.03}
        rough={0.85}
      />
    </group>
  );
}

export function Bed() {
  return (
    <group>
      {/* Frame legs */}
      <TaperedLeg at={[-0.5, 0, -0.71]} height={0.09} />
      <TaperedLeg at={[0.5, 0, -0.71]} height={0.09} />
      <TaperedLeg at={[-0.5, 0, 0.71]} height={0.09} />
      <TaperedLeg at={[0.5, 0, 0.71]} height={0.09} />

      {/* Walnut bed base & paneled headboard */}
      <Block size={[1.14, 0.16, 1.56]} at={[0, 0.16, 0]} color={WALNUT} r={0.03} rough={0.5} />
      <Block size={[1.14, 0.56, 0.07]} at={[0, 0.36, -0.77]} color={WALNUT_DARK} r={0.03} rough={0.48} />
      {/* Upholstered headboard inset */}
      <Block size={[1.02, 0.36, 0.03]} at={[0, 0.42, -0.73]} color="#dfd7c8" r={0.025} rough={0.88} />
      {/* Subtle warm ambient headboard glow strip */}
      <Block
        size={[0.96, 0.015, 0.015]}
        at={[0, 0.61, -0.735]}
        color="#ffe6b8"
        emissive="#ffcf7d"
        emissiveIntensity={0.65}
      />

      {/* Deep luxury mattress & folded sheet */}
      <Block size={[1.04, 0.15, 1.44]} at={[0, 0.31, 0.03]} color="#f8f4ec" r={0.055} rough={0.82} />
      <Block size={[1.05, 0.055, 0.24]} at={[0, 0.395, -0.14]} color="#ffffff" r={0.025} rough={0.85} />

      {/* Sage quilted duvet & textured knit throw */}
      <Block size={[1.06, 0.065, 0.86]} at={[0, 0.39, 0.31]} color="#76ab8c" r={0.035} rough={0.88} />
      <Block size={[1.07, 0.035, 0.26]} at={[0, 0.42, 0.56]} color="#4e7d63" r={0.018} rough={0.92} />

      {/* Layered pillows */}
      <Block size={[0.42, 0.085, 0.25]} at={[-0.25, 0.42, -0.53]} rot={[0.16, 0, 0]} color="#ffffff" r={0.035} rough={0.85} />
      <Block size={[0.42, 0.085, 0.25]} at={[0.25, 0.42, -0.53]} rot={[0.16, 0, 0]} color="#ffffff" r={0.035} rough={0.85} />
      <Block size={[0.32, 0.075, 0.18]} at={[-0.22, 0.45, -0.42]} rot={[0.25, 0.08, 0]} color="#d7e4dc" r={0.03} rough={0.88} />
      <Block size={[0.32, 0.075, 0.18]} at={[0.22, 0.45, -0.42]} rot={[0.25, -0.08, 0]} color="#d7e4dc" r={0.03} rough={0.88} />
    </group>
  );
}

export function Wardrobe() {
  return (
    <group>
      {/* Recessed plinth base & crown trim */}
      <Block size={[0.78, 0.07, 0.42]} at={[0, 0.035, 0]} color={WALNUT_DARK} r={0.015} rough={0.5} />
      <Block size={[0.82, 1.46, 0.45]} at={[0, 0.79, 0]} color={OAK_WARM} r={0.025} rough={0.52} />
      <Block size={[0.85, 0.04, 0.48]} at={[0, 1.53, 0]} color={WALNUT} r={0.015} rough={0.48} />

      {/* Shaker door frames & center seam */}
      <Block size={[0.36, 1.34, 0.015]} at={[-0.2, 0.79, 0.225]} color={WALNUT} r={0.01} rough={0.55} />
      <Block size={[0.36, 1.34, 0.015]} at={[0.2, 0.79, 0.225]} color={WALNUT} r={0.01} rough={0.55} />
      <Block size={[0.01, 1.38, 0.018]} at={[0, 0.79, 0.228]} color={WALNUT_DARK} />

      {/* Brushed brass vertical pulls */}
      <Block size={[0.016, 0.22, 0.024]} at={[-0.045, 0.84, 0.24]} color={BRASS} r={0.006} rough={0.25} metal={0.88} />
      <Block size={[0.016, 0.22, 0.024]} at={[0.045, 0.84, 0.24]} color={BRASS} r={0.006} rough={0.25} metal={0.88} />
    </group>
  );
}

export function TvUnit() {
  const screenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (screenMatRef.current) {
      screenMatRef.current.emissiveIntensity = 0.42 + Math.sin(clock.elapsedTime * 1.8) * 0.08;
    }
  });

  return (
    <group>
      {/* Mid-century credenza legs */}
      <TaperedLeg at={[-0.43, 0, -0.14]} height={0.09} />
      <TaperedLeg at={[0.43, 0, -0.14]} height={0.09} />
      <TaperedLeg at={[-0.43, 0, 0.14]} height={0.09} />
      <TaperedLeg at={[0.43, 0, 0.14]} height={0.09} />

      {/* Walnut credenza cabinet */}
      <Block size={[1.0, 0.26, 0.36]} at={[0, 0.21, 0]} color={WALNUT} r={0.025} rough={0.48} />
      {/* Side cabinet doors with brass knobs */}
      <Block size={[0.3, 0.21, 0.015]} at={[-0.32, 0.21, 0.18]} color={OAK_WARM} r={0.01} rough={0.52} />
      <Block size={[0.3, 0.21, 0.015]} at={[0.32, 0.21, 0.18]} color={OAK_WARM} r={0.01} rough={0.52} />
      <Block size={[0.02, 0.02, 0.02]} at={[-0.21, 0.21, 0.195]} color={BRASS} rough={0.25} metal={0.88} />
      <Block size={[0.02, 0.02, 0.02]} at={[0.21, 0.21, 0.195]} color={BRASS} rough={0.25} metal={0.88} />
      {/* Center open media shelf */}
      <Block size={[0.28, 0.18, 0.33]} at={[0, 0.21, 0.02]} color={OBSIDIAN} r={0.01} rough={0.6} />

      {/* Slim soundbar */}
      <Block size={[0.56, 0.036, 0.055]} at={[0, 0.36, 0.09]} color="#252e2b" r={0.014} rough={0.35} metal={0.4} />

      {/* Brushed aluminum TV stand */}
      <Block size={[0.28, 0.016, 0.14]} at={[0, 0.35, -0.06]} color={CHROME} r={0.006} rough={0.25} metal={0.85} />
      <Block size={[0.07, 0.09, 0.03]} at={[0, 0.39, -0.07]} color="#2c3532" r={0.008} rough={0.3} metal={0.7} />

      {/* Ultra-thin OLED TV chassis & glowing ambient panel */}
      <Block size={[0.92, 0.53, 0.026]} at={[0, 0.67, -0.06]} color={OBSIDIAN} r={0.015} rough={0.25} metal={0.5} clearcoat={0.6} />
      <mesh position={[0, 0.67, -0.045]}>
        <planeGeometry args={[0.88, 0.49]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color="#1b3438"
          emissive="#3b8278"
          emissiveIntensity={0.45}
          roughness={0.12}
          metalness={0.2}
        />
      </mesh>
    </group>
  );
}

export function Fridge() {
  return (
    <group>
      {/* Brushed stainless / sage-pearl refrigerator body */}
      <Block
        size={[0.56, 1.32, 0.56]}
        at={[0, 0.66, 0]}
        color="#dde6e2"
        r={0.045}
        rough={0.26}
        metal={0.45}
        clearcoat={0.45}
      />
      {/* French-door horizontal & vertical seams */}
      <Block size={[0.55, 0.012, 0.015]} at={[0, 0.86, 0.28]} color="#9ba9a4" metal={0.5} />
      <Block size={[0.01, 0.44, 0.015]} at={[0, 1.09, 0.28]} color="#9ba9a4" metal={0.5} />

      {/* Brushed steel vertical handles */}
      <Block size={[0.02, 0.32, 0.028]} at={[-0.045, 1.08, 0.298]} color={CHROME} r={0.008} rough={0.22} metal={0.9} />
      <Block size={[0.02, 0.32, 0.028]} at={[0.045, 1.08, 0.298]} color={CHROME} r={0.008} rough={0.22} metal={0.9} />
      <Block size={[0.34, 0.02, 0.028]} at={[0, 0.81, 0.298]} color={CHROME} r={0.008} rough={0.22} metal={0.9} />

      {/* Water & ice dispenser niche with soft cyan LED */}
      <Block size={[0.13, 0.2, 0.016]} at={[-0.15, 1.08, 0.278]} color="#222b28" r={0.012} rough={0.3} />
      <Block
        size={[0.09, 0.025, 0.01]}
        at={[-0.15, 1.15, 0.284]}
        color="#8be9fd"
        emissive="#56d4e8"
        emissiveIntensity={0.85}
      />
    </group>
  );
}

export function Washer() {
  const drumRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (drumRef.current) {
      drumRef.current.rotation.z = Math.sin(clock.elapsedTime * 2.2) * 0.45;
    }
  });

  return (
    <group>
      {/* Porcelain-white cabinet & dark top control fascia */}
      <Block size={[0.52, 0.62, 0.5]} at={[0, 0.31, 0]} color="#f4f5f1" r={0.038} rough={0.32} metal={0.15} clearcoat={0.35} />
      <Block size={[0.5, 0.095, 0.02]} at={[0, 0.555, 0.245]} color="#242e2b" r={0.012} rough={0.3} />

      {/* Rotary cycle dial & glowing digital readout */}
      <mesh position={[0, 0.555, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.02, 20]} />
        <meshStandardMaterial color={CHROME} roughness={0.22} metalness={0.9} />
      </mesh>
      <Block
        size={[0.11, 0.036, 0.01]}
        at={[0.14, 0.555, 0.254]}
        color="#74e3b8"
        emissive="#45c997"
        emissiveIntensity={0.8}
      />

      {/* Chrome porthole bezel, inner stainless drum & tinted curved glass */}
      <mesh position={[0, 0.27, 0.252]} castShadow>
        <torusGeometry args={[0.155, 0.026, 14, 32]} />
        <meshStandardMaterial color={CHROME} roughness={0.2} metalness={0.92} />
      </mesh>
      <mesh ref={drumRef} position={[0, 0.27, 0.244]}>
        <ringGeometry args={[0.04, 0.138, 12]} />
        <meshStandardMaterial color="#7b8c87" roughness={0.35} metalness={0.8} />
      </mesh>
      <mesh position={[0, 0.27, 0.25]}>
        <circleGeometry args={[0.142, 32]} />
        <meshPhysicalMaterial
          color="#9fc4d4"
          roughness={0.1}
          metalness={0.1}
          clearcoat={1}
          transparent
          opacity={0.72}
        />
      </mesh>
    </group>
  );
}

export function AcOutdoor() {
  const fanRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (fanRef.current) {
      fanRef.current.rotation.z -= delta * 5.5;
    }
  });

  return (
    <group>
      {/* Powder-coated metal housing & mounting feet */}
      <Block size={[0.66, 0.03, 0.32]} at={[0, 0.015, 0]} color="#4a5450" r={0.008} rough={0.5} metal={0.6} />
      <Block size={[0.7, 0.48, 0.3]} at={[0, 0.26, 0]} color="#edf0ec" r={0.028} rough={0.38} metal={0.25} />
      {/* Top service lid */}
      <Block size={[0.72, 0.025, 0.32]} at={[0, 0.505, 0]} color="#dfe4df" r={0.01} rough={0.35} metal={0.35} />

      {/* Fan shroud & spinning blades */}
      <mesh position={[-0.11, 0.26, 0.151]}>
        <circleGeometry args={[0.175, 28]} />
        <meshStandardMaterial color="#2c3532" roughness={0.6} />
      </mesh>
      <group ref={fanRef} position={[-0.11, 0.26, 0.154]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <boxGeometry args={[0.045, 0.3, 0.006]} />
            <meshStandardMaterial color="#75847f" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
      </group>
      {/* Protective concentric grille rings */}
      <mesh position={[-0.11, 0.26, 0.158]}>
        <torusGeometry args={[0.175, 0.008, 10, 32]} />
        <meshStandardMaterial color="#cfd6d2" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[-0.11, 0.26, 0.158]}>
        <torusGeometry args={[0.11, 0.005, 8, 28]} />
        <meshStandardMaterial color="#cfd6d2" roughness={0.35} metalness={0.6} />
      </mesh>

      {/* Right service panel & brass refrigerant valves */}
      <Block size={[0.18, 0.36, 0.012]} at={[0.2, 0.26, 0.15]} color="#e1e6e2" r={0.01} rough={0.4} />
      <Block size={[0.03, 0.09, 0.04]} at={[0.36, 0.14, -0.04]} color={BRASS} r={0.008} rough={0.3} metal={0.85} />
    </group>
  );
}

export function Microwave() {
  return (
    <group>
      {/* Matte obsidian & brushed stainless chassis */}
      <Block size={[0.46, 0.27, 0.34]} at={[0, 0.135, 0]} color="#252e2b" r={0.026} rough={0.32} metal={0.45} />
      {/* Tinted glass viewing door with warm interior glow */}
      <Block
        size={[0.29, 0.19, 0.014]}
        at={[-0.055, 0.135, 0.168]}
        color="#2e423d"
        r={0.012}
        rough={0.12}
        clearcoat={0.9}
        emissive="#ffbe6b"
        emissiveIntensity={0.22}
      />
      {/* Brushed stainless vertical handle */}
      <Block size={[0.016, 0.16, 0.022]} at={[0.068, 0.135, 0.18]} color={CHROME} r={0.006} rough={0.22} metal={0.9} />
      {/* Digital display & rotary dial */}
      <Block
        size={[0.075, 0.032, 0.01]}
        at={[0.155, 0.19, 0.168]}
        color="#7de8c2"
        emissive="#47cf9f"
        emissiveIntensity={0.85}
      />
      <mesh position={[0.155, 0.11, 0.172]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.018, 18]} />
        <meshStandardMaterial color={CHROME} roughness={0.25} metalness={0.85} />
      </mesh>
    </group>
  );
}

export function Plant() {
  const foliageRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (foliageRef.current) {
      const t = clock.elapsedTime;
      foliageRef.current.rotation.z = Math.sin(t * 1.4) * 0.035;
      foliageRef.current.rotation.x = Math.cos(t * 1.1) * 0.025;
    }
  });

  return (
    <group>
      {/* Fluted ceramic planter with terracotta rim */}
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.135, 0.1, 0.26, 20]} />
        <meshStandardMaterial color="#e6dcc8" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.255, 0]} castShadow>
        <torusGeometry args={[0.135, 0.014, 10, 24]} />
        <meshStandardMaterial color="#d4c4a8" roughness={0.5} />
      </mesh>
      {/* Dark potting soil */}
      <mesh position={[0, 0.248, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.125, 20]} />
        <meshStandardMaterial color="#3d3026" roughness={0.95} />
      </mesh>

      {/* Gently swaying multi-cluster botanical canopy */}
      <group ref={foliageRef} position={[0, 0.25, 0]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.018, 0.22, 8]} />
          <meshStandardMaterial color="#594534" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow>
          <dodecahedronGeometry args={[0.18, 1]} />
          <meshStandardMaterial color="#4e8867" roughness={0.72} />
        </mesh>
        <mesh position={[0.09, 0.2, 0.07]} castShadow>
          <dodecahedronGeometry args={[0.12, 1]} />
          <meshStandardMaterial color="#67a380" roughness={0.7} />
        </mesh>
        <mesh position={[-0.08, 0.22, -0.06]} castShadow>
          <dodecahedronGeometry args={[0.13, 1]} />
          <meshStandardMaterial color="#3f7356" roughness={0.75} />
        </mesh>
        <mesh position={[0.02, 0.36, -0.03]} castShadow>
          <dodecahedronGeometry args={[0.11, 1]} />
          <meshStandardMaterial color="#74b08d" roughness={0.68} />
        </mesh>
      </group>
    </group>
  );
}

export function Suitcase() {
  return (
    <group>
      {/* 4 spinner caster wheels */}
      {(
        [
          [-0.14, 0.022, -0.065],
          [0.14, 0.022, -0.065],
          [-0.14, 0.022, 0.065],
          [0.14, 0.022, 0.065],
        ] as V3[]
      ).map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow>
          <sphereGeometry args={[0.022, 12, 12]} />
          <meshStandardMaterial color={OBSIDIAN} roughness={0.4} metalness={0.4} />
        </mesh>
      ))}

      {/* Ribbed polycarbonate hardshell */}
      <Block
        size={[0.4, 0.51, 0.2]}
        at={[0, 0.295, 0]}
        color="#366e52"
        r={0.048}
        rough={0.32}
        metal={0.2}
        clearcoat={0.55}
      />
      {/* Horizontal structural ribs */}
      {[-0.12, 0, 0.12].map((dy, idx) => (
        <Block key={idx} size={[0.408, 0.016, 0.208]} at={[0, 0.295 + dy, 0]} color="#2b5942" r={0.006} rough={0.35} />
      ))}

      {/* Tan leather corner guards & TSA latch */}
      <Block size={[0.07, 0.07, 0.212]} at={[-0.17, 0.515, 0]} color={WALNUT} r={0.015} rough={0.55} />
      <Block size={[0.07, 0.07, 0.212]} at={[0.17, 0.515, 0]} color={WALNUT} r={0.015} rough={0.55} />
      <Block size={[0.04, 0.055, 0.016]} at={[0, 0.34, 0.102]} color={BRASS} r={0.005} rough={0.25} metal={0.85} />

      {/* Telescoping aluminum trolley handle */}
      <Block size={[0.014, 0.11, 0.014]} at={[-0.06, 0.59, -0.02]} color={CHROME} metal={0.88} rough={0.22} />
      <Block size={[0.014, 0.11, 0.014]} at={[0.06, 0.59, -0.02]} color={CHROME} metal={0.88} rough={0.22} />
      <Block size={[0.15, 0.028, 0.032]} at={[0, 0.645, -0.02]} color={OBSIDIAN} r={0.012} rough={0.35} />
    </group>
  );
}

/** A reinforced corrugated carton with packing tape and shipping manifest label. */
export function Carton({ s = [0.42, 0.34, 0.36] }: { s?: V3 }) {
  return (
    <group>
      {/* Main kraft cardboard body */}
      <Block size={s} at={[0, s[1] / 2, 0]} color={CARTON} r={0.014} rough={0.88} />
      {/* Subtle top flap seam */}
      <Block size={[s[0] - 0.01, 0.004, 0.006]} at={[0, s[1] + 0.0005, 0]} color={CARTON_EDGE} />
      {/* Satin packing tape strip wrapping over top edges */}
      <Block size={[s[0] + 0.005, 0.005, 0.085]} at={[0, s[1] + 0.001, 0]} color={TAPE} r={0.002} rough={0.42} />
      <Block
        size={[0.005, Math.min(0.08, s[1] * 0.35), 0.085]}
        at={[s[0] / 2 + 0.001, s[1] - Math.min(0.04, s[1] * 0.175), 0]}
        color={TAPE}
        rough={0.42}
      />
      <Block
        size={[0.005, Math.min(0.08, s[1] * 0.35), 0.085]}
        at={[-s[0] / 2 - 0.001, s[1] - Math.min(0.04, s[1] * 0.175), 0]}
        color={TAPE}
        rough={0.42}
      />
      {/* Crisp white shipping label & red handling stamp on front */}
      <Block
        size={[Math.min(0.11, s[0] * 0.32), Math.min(0.075, s[1] * 0.28), 0.004]}
        at={[-s[0] * 0.22, s[1] * 0.62, s[2] / 2 + 0.001]}
        color="#faf8f3"
        r={0.002}
        rough={0.6}
      />
      <Block
        size={[Math.min(0.06, s[0] * 0.18), Math.min(0.032, s[1] * 0.14), 0.004]}
        at={[s[0] * 0.24, s[1] * 0.68, s[2] / 2 + 0.001]}
        color="#c85a48"
        r={0.002}
        rough={0.7}
      />
    </group>
  );
}

/* ── every kind of thing that can be moved ── */
export type Kind =
  | "sofa"
  | "bed"
  | "wardrobe"
  | "tv"
  | "fridge"
  | "washer"
  | "ac"
  | "microwave"
  | "plant"
  | "suitcase"
  | "carton";
/** what the surveyor tags on it */
export type Tag = "fragile" | "heavy" | "dismantle" | "box" | "personal";

const PIECES: Record<Exclude<Kind, "carton">, () => ReactNode> = {
  sofa: Sofa,
  bed: Bed,
  wardrobe: Wardrobe,
  tv: TvUnit,
  fridge: Fridge,
  washer: Washer,
  ac: AcOutdoor,
  microwave: Microwave,
  plant: Plant,
  suitcase: Suitcase,
};

/** outer size (w × h × d) of each piece — used for the bubble wrap and label height */
export const SIZE: Record<Exclude<Kind, "carton">, V3> = {
  sofa: [1.34, 0.62, 0.6],
  bed: [1.16, 0.64, 1.6],
  wardrobe: [0.86, 1.58, 0.5],
  tv: [1.04, 0.95, 0.4],
  fridge: [0.6, 1.35, 0.6],
  washer: [0.56, 0.65, 0.54],
  ac: [0.74, 0.53, 0.34],
  microwave: [0.5, 0.3, 0.38],
  plant: [0.36, 0.74, 0.36],
  suitcase: [0.44, 0.66, 0.24],
};

export type Placed = { kind: Kind; at: V3; rot?: number; s?: V3; tag?: Tag };

export const sizeOf = (it: Placed): V3 => (it.kind === "carton" ? (it.s ?? CARTON_SIZE) : SIZE[it.kind]);

export function Piece({ it }: { it: Placed }) {
  if (it.kind === "carton") return <Carton s={it.s} />;
  const El = PIECES[it.kind];
  return <El />;
}

const CARTON_SIZE: V3 = [0.42, 0.34, 0.36];
const box = (at: V3, s?: V3, rot?: number, tag?: Tag): Placed => ({ kind: "carton", at, s, rot, tag });

/* ── what sits in each home, per cargo type (home-local coordinates; floor ≈ 3.4 × 3.0) ── */
export const HOME_SETS: Record<ShiftId, Placed[]> = {
  home: [
    { kind: "bed", at: [-0.85, 0, -0.55], tag: "dismantle" },
    { kind: "wardrobe", at: [-1.42, 0, 0.75], rot: Math.PI / 2, tag: "dismantle" },
    { kind: "sofa", at: [0.62, 0, -1.12] },
    { kind: "tv", at: [0.62, 0, 0.55], rot: Math.PI, tag: "fragile" },
    { kind: "fridge", at: [1.42, 0, -1.15], tag: "heavy" },
    { kind: "plant", at: [1.45, 0, 1.0] },
    box([-0.1, 0, 1.15], undefined, 0, "box"),
    box([0.3, 0, 1.2], [0.34, 0.28, 0.3], 0.3),
  ],
  appliances: [
    { kind: "fridge", at: [-1.2, 0, -1.12], tag: "heavy" },
    { kind: "washer", at: [-0.5, 0, -1.15], tag: "heavy" },
    { kind: "tv", at: [0.5, 0, -1.2], tag: "fragile" },
    { kind: "ac", at: [1.32, 0, -1.25] },
    box([-1.05, 0, 0.55], [0.5, 0.36, 0.42]),
    { kind: "microwave", at: [-1.05, 0.36, 0.55], tag: "fragile" },
    { kind: "plant", at: [1.42, 0, 1.0] },
  ],
  goods: [
    box([-1.15, 0, -1.05], [0.5, 0.4, 0.45], 0, "box"),
    box([-0.6, 0, -1.08], [0.5, 0.4, 0.45], 0.1),
    box([-1.12, 0.4, -1.04], [0.42, 0.34, 0.36], -0.12),
    box([0.1, 0, -1.1], [0.36, 0.3, 0.32]),
    box([0.75, 0, -1.08], [0.6, 0.3, 0.4]),
    box([0.75, 0.3, -1.08], [0.38, 0.3, 0.34], 0.2),
    { kind: "suitcase", at: [1.35, 0, -0.6], rot: -0.4, tag: "personal" },
    { kind: "suitcase", at: [1.4, 0, -0.1], rot: -0.2 },
    box([-0.9, 0, 0.6], [0.44, 0.36, 0.4], 0.35),
    box([-0.3, 0, 0.9], undefined, -0.2),
    { kind: "plant", at: [1.42, 0, 1.0], tag: "fragile" },
  ],
};

/* ── what rides inside the truck (cargo-floor local coordinates: x −1.2…0.4, z −0.5…0.5) ── */
const TB: V3 = [0.36, 0.32, 0.4];
const row = (z: number, layers: number, xs: number[]): Placed[] =>
  xs.flatMap((x) => Array.from({ length: layers }, (_, l) => box([x, l * 0.32, z], TB)));

export const TRUCK_SETS: Record<ShiftId, Placed[]> = {
  home: [
    { kind: "sofa", at: [-0.5, 0, -0.2] },
    { kind: "fridge", at: [0.1, 0, -0.2] },
    ...row(0.28, 2, [-0.95, -0.55, -0.15]),
    { kind: "plant", at: [0.2, 0, 0.3] },
  ],
  appliances: [
    { kind: "fridge", at: [-0.9, 0, -0.2] },
    { kind: "washer", at: [-0.85, 0, 0.28] },
    { kind: "tv", at: [-0.15, 0, -0.22] },
    { kind: "ac", at: [-0.15, 0, 0.3] },
    box([0.2, 0, -0.22], TB),
    { kind: "microwave", at: [0.2, 0, 0.28] },
  ],
  goods: [
    ...row(-0.22, 3, [-0.95, -0.55, -0.15]),
    ...row(0.26, 2, [-0.95, -0.55]),
    { kind: "suitcase", at: [-0.12, 0, 0.27], rot: Math.PI / 2 },
    box([0.22, 0, 0.0], TB),
  ],
};
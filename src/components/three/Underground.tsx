"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { C, CUT_END, CUT_START, ISLAND, SEPTIC_THETA, SUMP_POS, polar } from "./palette";

const CUT_LEN = CUT_END - CUT_START;
const CUT_R = 2.3;

/* ── Animated water surface (sump) ── */
const waterVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const waterFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uLight;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - 0.5;
    float d = length(p) * 2.0;
    float ripple = 0.5 + 0.5 * sin(d * 22.0 - uTime * 2.5);
    float waveA = sin((vUv.x * 16.0 + vUv.y * 12.0) + uTime * 1.4);
    float waveB = cos((vUv.x * 11.0 - vUv.y * 17.0) - uTime * 1.15);
    float caustic = smoothstep(0.15, 0.95, 0.5 + 0.5 * waveA * waveB);
    float rimGlow = smoothstep(0.65, 1.0, d) * 0.14;
    vec3 col = mix(uDeep, uLight, clamp(ripple * 0.28 + caustic * 0.34 + rimGlow, 0.0, 1.0));
    gl_FragColor = vec4(col, 0.94);
  }
`;

function WaterSurface({ radius }: { radius: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(C.water) },
      uLight: { value: new THREE.Color(C.waterLight) },
    }),
    []
  );

  useFrame(({ clock }) => {
    if (mat.current) mat.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh rotation-x={-Math.PI / 2}>
      <circleGeometry args={[radius, 56]} />
      <shaderMaterial
        ref={mat}
        vertexShader={waterVertex}
        fragmentShader={waterFragment}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}

/* ── One cross-section face of the cut (multi-layer soil & strata) ── */
function CutFace({ theta }: { theta: number }) {
  const h = ISLAND.depth;
  const topSoilH = 0.13;
  const lowerBaseH = 0.18;
  const midSoilH = Math.max(0.1, h - topSoilH - lowerBaseH);

  return (
    <group rotation-y={theta}>
      {/* Topsoil & turf root layer */}
      <mesh position={[0, -topSoilH / 2, CUT_R / 2]}>
        <boxGeometry args={[0.022, topSoilH, CUT_R]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.85} />
      </mesh>

      {/* Primary earth / loam stratum */}
      <mesh position={[0, -topSoilH - midSoilH / 2, CUT_R / 2]}>
        <boxGeometry args={[0.02, midSoilH, CUT_R]} />
        <meshStandardMaterial color={C.soil} roughness={0.92} />
      </mesh>

      {/* Crisp geological boundary seam */}
      <mesh position={[0.003, -topSoilH - midSoilH * 0.48, CUT_R / 2]}>
        <boxGeometry args={[0.022, 0.018, CUT_R]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.85} />
      </mesh>

      {/* Deeper compacted subsoil / gravel base */}
      <mesh position={[0, -h + lowerBaseH / 2, CUT_R / 2]}>
        <boxGeometry args={[0.022, lowerBaseH, CUT_R]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.95} />
      </mesh>
    </group>
  );
}

/* ── Underground sump (round, cut open at the front) ── */
function Sump() {
  const r = 0.4;
  const top = -0.08;
  const bottom = -0.82;
  const h = top - bottom;
  const waterTop = -0.24;
  const theta = Math.atan2(SUMP_POS[0], SUMP_POS[2]);

  return (
    <group position={[SUMP_POS[0], 0, SUMP_POS[2]]} rotation-y={theta}>
      {/* Back half of the precast concrete ring (front cut away for inspection) */}
      <mesh position={[0, bottom + h / 2, 0]}>
        <cylinderGeometry args={[r, r, h, 48, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color={C.concrete} roughness={0.72} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>

      {/* Top concrete collar rim */}
      <mesh position={[0, top, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[r - 0.012, 0.016, 10, 48, Math.PI]} />
        <meshStandardMaterial color={C.pale} roughness={0.6} />
      </mesh>

      {/* Concrete sump floor */}
      <mesh position={[0, bottom, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[r, 48]} />
        <meshStandardMaterial color={C.concrete} roughness={0.78} side={THREE.DoubleSide} />
      </mesh>

      {/* Clean water volume */}
      <mesh position={[0, bottom + (waterTop - bottom) / 2, 0]}>
        <cylinderGeometry args={[r - 0.024, r - 0.024, waterTop - bottom, 48]} />
        <meshStandardMaterial color={C.water} roughness={0.12} transparent opacity={0.84} />
      </mesh>

      {/* Animated water surface */}
      <group position={[0, waterTop + 0.002, 0]}>
        <WaterSurface radius={r - 0.024} />
      </group>
    </group>
  );
}

/* ── Underground two-chamber septic tank (front wall cut away) ── */
function SepticTank() {
  const [x, , z] = polar(1.48, SEPTIC_THETA, 0);
  const L = 1.0; // along the arc
  const D = 0.52; // radial depth
  const H = 0.58;
  const bottom = -0.76;
  const cy = bottom + H / 2;
  const wall = <meshStandardMaterial color={C.concrete} roughness={0.75} metalness={0.05} />;

  return (
    <group position={[x, 0, z]} rotation-y={SEPTIC_THETA}>
      {/* Back wall, side walls, and slab floor */}
      <mesh position={[0, cy, -D / 2]}>
        <boxGeometry args={[L, H, 0.036]} />
        {wall}
      </mesh>
      <mesh position={[-L / 2, cy, 0]}>
        <boxGeometry args={[0.036, H, D]} />
        {wall}
      </mesh>
      <mesh position={[L / 2, cy, 0]}>
        <boxGeometry args={[0.036, H, D]} />
        {wall}
      </mesh>
      <mesh position={[0, bottom, 0]}>
        <boxGeometry args={[L, 0.036, D]} />
        {wall}
      </mesh>

      {/* Internal baffle wall separating settling and clarification chambers */}
      <mesh position={[0.14, bottom + 0.24, 0]}>
        <boxGeometry args={[0.032, 0.48, D]} />
        {wall}
      </mesh>

      {/* First chamber (primary settling zone) */}
      <mesh position={[(-L / 2 + 0.14) / 2, bottom + 0.19, 0]}>
        <boxGeometry args={[L / 2 + 0.14 - 0.05, 0.36, D - 0.04]} />
        <meshStandardMaterial color={C.sludge} roughness={0.38} />
      </mesh>

      {/* Second chamber (clarified effluent zone) */}
      <mesh position={[(0.14 + L / 2) / 2, bottom + 0.16, 0]}>
        <boxGeometry args={[L / 2 - 0.14 - 0.05, 0.3, D - 0.04]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.25} transparent opacity={0.9} />
      </mesh>

      {/* Inlet pipe from the residence */}
      <mesh position={[-L / 2 - 0.12, -0.2, -0.05]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.034, 0.034, 0.3, 16]} />
        <meshStandardMaterial color={C.pale} roughness={0.42} metalness={0.1} />
      </mesh>

      {/* Vent riser & cap protruding through the lawn */}
      <mesh position={[0.36, -0.02, -0.12]}>
        <cylinderGeometry args={[0.028, 0.028, 0.36, 16]} />
        <meshStandardMaterial color={C.pale} roughness={0.42} metalness={0.1} />
      </mesh>
      <mesh position={[0.36, 0.17, -0.12]}>
        <cylinderGeometry args={[0.056, 0.052, 0.042, 20]} />
        <meshStandardMaterial color={C.forest} roughness={0.4} metalness={0.3} />
      </mesh>

      {/* Flush inspection manhole cover on the lawn */}
      <mesh position={[-0.2, 0.058, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, 40]} />
        <meshStandardMaterial color={C.ivory} roughness={0.55} />
      </mesh>
      <mesh position={[-0.2, 0.07, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.12, 0.011, 10, 40]} />
        <meshStandardMaterial color={C.pale} roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ── Clear pipe: sump → overhead tank, with water droplets flowing up ── */
const FLOW_COUNT = 6;
const FLOW_FROM = -0.26;
const FLOW_TO = 0.68;
const flowDummy = new THREE.Object3D();

function SumpToTankPipe() {
  const droplets = useRef<THREE.InstancedMesh>(null);
  const len = FLOW_TO - FLOW_FROM;

  useFrame(({ clock }) => {
    const mesh = droplets.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < FLOW_COUNT; i++) {
      const k = (t * 0.32 + i / FLOW_COUNT) % 1;
      const fade = Math.min(1, k * 8, (1 - k) * 8);
      flowDummy.position.set(0, FLOW_FROM + k * len, 0);
      flowDummy.scale.setScalar(0.032 * fade);
      flowDummy.updateMatrix();
      mesh.setMatrixAt(i, flowDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={[SUMP_POS[0], 0, SUMP_POS[2]]}>
      {/* Transparent acrylic riser pipe */}
      <mesh position={[0, FLOW_FROM + len / 2, 0]}>
        <cylinderGeometry args={[0.048, 0.048, len, 24, 1, true]} />
        <meshStandardMaterial
          color="#e8f6f4"
          roughness={0.08}
          metalness={0.05}
          transparent
          opacity={0.38}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Lower & upper pipe coupling collars */}
      <mesh position={[0, FLOW_FROM + 0.02, 0]}>
        <cylinderGeometry args={[0.058, 0.058, 0.03, 24]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.4} metalness={0.35} />
      </mesh>
      <mesh position={[0, FLOW_TO - 0.02, 0]}>
        <cylinderGeometry args={[0.058, 0.058, 0.03, 24]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.4} metalness={0.35} />
      </mesh>

      {/* Rising water droplets */}
      <instancedMesh ref={droplets} args={[undefined, undefined, FLOW_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial color={C.waterLight} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/**
 * The island body with a pie-slice cut-away that shows what's under the lawn:
 * the sump (clean water, piped up to the overhead tank) and the septic tank.
 */
export default function Underground() {
  const h = ISLAND.depth;

  return (
    <group>
      {/* Island body with pie-slice cut-away removed */}
      <mesh position={[0, -h / 2, 0]}>
        <cylinderGeometry
          args={[ISLAND.topRadius, ISLAND.bottomRadius, h, 88, 1, false, CUT_END, Math.PI * 2 - CUT_LEN]}
        />
        <meshStandardMaterial color={C.forest} roughness={0.68} metalness={0.06} />
      </mesh>

      {/* Cross-section faces + cut-away floor */}
      <CutFace theta={CUT_START} />
      <CutFace theta={CUT_END} />
      <mesh position={[0, -h + 0.002, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[CUT_R, 56, Math.PI / 2 - CUT_END, CUT_LEN]} />
        <meshStandardMaterial color={C.soil} roughness={0.92} side={THREE.DoubleSide} />
      </mesh>

      <Sump />
      <SepticTank />
      <SumpToTankPipe />
    </group>
  );
}
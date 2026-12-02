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
    float d = length(p);
    float ripple = 0.5 + 0.5 * sin(d * 38.0 - uTime * 2.4);
    float caustic = 0.5 + 0.5 * sin((vUv.x + vUv.y) * 22.0 + uTime * 1.3) * sin((vUv.x - vUv.y) * 18.0 - uTime);
    vec3 col = mix(uDeep, uLight, ripple * 0.35 + caustic * 0.25);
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
      <circleGeometry args={[radius, 40]} />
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

/* ── One cross-section face of the cut (soil strata) ── */
function CutFace({ theta }: { theta: number }) {
  const h = ISLAND.depth;
  return (
    <group rotation-y={theta}>
      {/* topsoil band */}
      <mesh position={[0, -0.07, CUT_R / 2]}>
        <boxGeometry args={[0.02, 0.14, CUT_R]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.9} />
      </mesh>
      {/* soil */}
      <mesh position={[0, -0.14 - (h - 0.14) / 2, CUT_R / 2]}>
        <boxGeometry args={[0.018, h - 0.14, CUT_R]} />
        <meshStandardMaterial color={C.soil} roughness={0.95} />
      </mesh>
      {/* fine strata line */}
      <mesh position={[0.004, -0.5, CUT_R / 2]}>
        <boxGeometry args={[0.02, 0.02, CUT_R]} />
        <meshStandardMaterial color={C.forestSoft} roughness={0.9} />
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
      {/* back half of the concrete ring (front is cut away so we see inside) */}
      <mesh position={[0, bottom + h / 2, 0]}>
        <cylinderGeometry args={[r, r, h, 40, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color={C.concrete} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, bottom, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[r, 40]} />
        <meshStandardMaterial color={C.concrete} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      {/* clean water */}
      <mesh position={[0, bottom + (waterTop - bottom) / 2, 0]}>
        <cylinderGeometry args={[r - 0.025, r - 0.025, waterTop - bottom, 40]} />
        <meshStandardMaterial color={C.water} roughness={0.15} transparent opacity={0.82} />
      </mesh>
      <group position={[0, waterTop + 0.002, 0]}>
        <WaterSurface radius={r - 0.025} />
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
  const wall = <meshStandardMaterial color={C.concrete} roughness={0.85} />;

  return (
    <group position={[x, 0, z]} rotation-y={SEPTIC_THETA}>
      {/* back wall, side walls, floor */}
      <mesh position={[0, cy, -D / 2]}>
        <boxGeometry args={[L, H, 0.035]} />
        {wall}
      </mesh>
      <mesh position={[-L / 2, cy, 0]}>
        <boxGeometry args={[0.035, H, D]} />
        {wall}
      </mesh>
      <mesh position={[L / 2, cy, 0]}>
        <boxGeometry args={[0.035, H, D]} />
        {wall}
      </mesh>
      <mesh position={[0, bottom, 0]}>
        <boxGeometry args={[L, 0.035, D]} />
        {wall}
      </mesh>
      {/* baffle between the chambers */}
      <mesh position={[0.14, bottom + 0.24, 0]}>
        <boxGeometry args={[0.03, 0.48, D]} />
        {wall}
      </mesh>
      {/* first chamber (settling) — darker */}
      <mesh position={[(-L / 2 + 0.14) / 2, bottom + 0.19, 0]}>
        <boxGeometry args={[L / 2 + 0.14 - 0.05, 0.36, D - 0.04]} />
        <meshStandardMaterial color={C.sludge} roughness={0.4} />
      </mesh>
      {/* second chamber (clarified) — lighter */}
      <mesh position={[(0.14 + L / 2) / 2, bottom + 0.16, 0]}>
        <boxGeometry args={[L / 2 - 0.14 - 0.05, 0.3, D - 0.04]} />
        <meshStandardMaterial color={C.deepSage} roughness={0.3} transparent opacity={0.9} />
      </mesh>
      {/* inlet pipe from the house + vent to the lawn */}
      <mesh position={[-L / 2 - 0.12, -0.2, -0.05]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.035, 0.035, 0.3, 12]} />
        <meshStandardMaterial color={C.pale} roughness={0.5} />
      </mesh>
      <mesh position={[0.36, -0.02, -0.12]}>
        <cylinderGeometry args={[0.03, 0.03, 0.36, 12]} />
        <meshStandardMaterial color={C.pale} roughness={0.5} />
      </mesh>
      <mesh position={[0.36, 0.17, -0.12]}>
        <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
        <meshStandardMaterial color={C.forest} roughness={0.5} />
      </mesh>
      {/* manhole lid on the lawn */}
      <mesh position={[-0.2, 0.058, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, 32]} />
        <meshStandardMaterial color={C.ivory} roughness={0.7} />
      </mesh>
      <mesh position={[-0.2, 0.07, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.12, 0.012, 8, 32]} />
        <meshStandardMaterial color={C.pale} roughness={0.6} />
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
      flowDummy.scale.setScalar(0.03 * fade);
      flowDummy.updateMatrix();
      mesh.setMatrixAt(i, flowDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={[SUMP_POS[0], 0, SUMP_POS[2]]}>
      <mesh position={[0, FLOW_FROM + len / 2, 0]}>
        <cylinderGeometry args={[0.05, 0.05, len, 16, 1, true]} />
        <meshStandardMaterial color={C.pale} roughness={0.1} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={droplets} args={[undefined, undefined, FLOW_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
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
      {/* island body (soil) with the slice removed */}
      <mesh position={[0, -h / 2, 0]}>
        <cylinderGeometry
          args={[ISLAND.topRadius, ISLAND.bottomRadius, h, 72, 1, false, CUT_END, Math.PI * 2 - CUT_LEN]}
        />
        <meshStandardMaterial color={C.forest} roughness={0.75} />
      </mesh>

      {/* cross-section faces + floor of the cut */}
      <CutFace theta={CUT_START} />
      <CutFace theta={CUT_END} />
      <mesh position={[0, -h + 0.002, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[CUT_R, 48, Math.PI / 2 - CUT_END, CUT_LEN]} />
        <meshStandardMaterial color={C.soil} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>

      <Sump />
      <SepticTank />
      <SumpToTankPipe />
    </group>
  );
}

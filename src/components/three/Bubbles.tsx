"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Bubble = {
  x: number;
  z: number;
  y: number;
  speed: number;
  r: number;
  phase: number;
  driftRate: number;
};

/** Small seeded PRNG so the bubble layout is the same on every load (and render stays pure) */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeBubbles(count: number): Bubble[] {
  const rnd = mulberry32(11);
  return Array.from({ length: count }, () => {
    const angle = rnd() * Math.PI * 2;
    const radius = 1.15 + rnd() * 1.35;
    return {
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      y: rnd() * 3.4,
      speed: 0.16 + rnd() * 0.28,
      r: 0.08 + rnd() * 0.13,
      phase: rnd() * Math.PI * 2,
      driftRate: 0.75 + rnd() * 0.5,
    };
  });
}

/* ── Soap-film shader: clear centre, iridescent rim, soft highlight ── */
const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float fresnel = pow(1.0 - facing, 2.35);

    // Thin-film interference band gently drifting over time and harmonized with sage
    float filmPhase = fresnel * 1.55 + facing * 0.25 + uTime * 0.045;
    vec3 film = 0.5 + 0.5 * cos(6.2831853 * (vec3(0.04, 0.34, 0.64) + filmPhase));
    vec3 sageTint = vec3(0.56, 0.76, 0.64);
    vec3 iridescent = mix(film, sageTint, 0.34);
    vec3 col = mix(vec3(0.98, 1.0, 0.99), iridescent, clamp(fresnel * 1.15 + 0.18, 0.0, 0.85));

    // Primary studio softbox highlight + subtle secondary fill reflection
    vec3 keyLight = normalize(vec3(0.45, 0.82, 0.52));
    vec3 fillLight = normalize(vec3(-0.65, 0.35, -0.45));
    float keySpec = pow(max(dot(reflect(-keyLight, n), v), 0.0), 56.0);
    float fillSpec = pow(max(dot(reflect(-fillLight, n), v), 0.0), 24.0) * 0.22;
    float spec = keySpec + fillSpec;

    float alpha = clamp(fresnel * 0.88 + 0.045 + spec * 0.85, 0.0, 0.94);
    gl_FragColor = vec4(col + vec3(spec), alpha);
  }
`;

const TOP = 3.6;
const dummy = new THREE.Object3D();

/** Iridescent soap bubbles rising around the home — a single instanced draw call */
export default function Bubbles({ count, frozen = false }: { count: number; frozen?: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const data = useRef<Bubble[] | null>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (!data.current || data.current.length !== count) {
      data.current = makeBubbles(count);
    }
    const t = state.clock.elapsedTime;
    if (matRef.current) matRef.current.uniforms.uTime.value = t;

    const dt = Math.min(delta, 0.05);
    data.current.forEach((b, i) => {
      if (!frozen) {
        b.y += b.speed * dt;
        if (b.y > TOP) b.y = 0.15;
      }
      const life = b.y / TOP;
      const fade = Math.max(0.001, Math.min(1, life * 6, (1 - life) * 5));
      const swayX = Math.sin(t * 0.85 * b.driftRate + b.phase) * 0.12;
      const swayZ = Math.cos(t * 0.65 * b.driftRate + b.phase * 1.15) * 0.12;

      // Subtle buoyant stretch along Y with volume-preserving XZ
      const wobble = frozen ? 0 : Math.sin(t * 2.2 + b.phase) * 0.04;
      const scaleXZ = b.r * fade * (1 - wobble * 0.5);
      const scaleY = b.r * fade * (1 + wobble);

      dummy.position.set(b.x + swayX, b.y + 0.15, b.z + swayZ);
      dummy.scale.set(scaleXZ, scaleY, scaleXZ);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 36, 28]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </instancedMesh>
  );
}
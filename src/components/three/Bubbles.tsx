"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Bubble = { x: number; z: number; y: number; speed: number; r: number; phase: number };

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
    float rim = pow(1.0 - facing, 2.2);

    // thin-film rainbow, gently shifting over time, pulled towards the sage palette
    vec3 film = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + rim * 1.4 + uTime * 0.04));
    vec3 sage = vec3(0.55, 0.75, 0.62);
    vec3 col = mix(vec3(1.0), mix(film, sage, 0.35), 0.6);

    // studio highlight
    vec3 l = normalize(vec3(0.45, 0.8, 0.55));
    float spec = pow(max(dot(reflect(-l, n), v), 0.0), 48.0);

    float alpha = clamp(rim * 0.9 + 0.05 + spec, 0.0, 0.95);
    gl_FragColor = vec4(col + spec, alpha);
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
    if (!data.current) data.current = makeBubbles(count);
    const t = state.clock.elapsedTime;
    if (matRef.current) matRef.current.uniforms.uTime.value = t;

    data.current.forEach((b, i) => {
      if (!frozen) {
        b.y += b.speed * Math.min(delta, 0.05);
        if (b.y > TOP) b.y = 0.15;
      }
      const life = b.y / TOP;
      const fade = Math.max(0.001, Math.min(1, life * 6, (1 - life) * 5));
      dummy.position.set(
        b.x + Math.sin(t * 0.8 + b.phase) * 0.12,
        b.y + 0.15,
        b.z + Math.cos(t * 0.6 + b.phase) * 0.12
      );
      dummy.scale.setScalar(b.r * fade);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 32, 24]} />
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

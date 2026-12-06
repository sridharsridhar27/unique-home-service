"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed } from "../timeline";
import { Stream, Tube, XShell, rand, usePart, type ModelProps } from "../parts";

/*
 * Gas stove — close-up of a 3-burner glass-top stove on a kitchen platform, with the LPG cylinder,
 * regulator and hose beside it. The X-ray opens the stove body: brass gas pipe, valves behind
 * the knobs and the jets under each burner.
 *   fault → weak, uneven yellow flames + soot, gas leaking at the regulator
 *   fixed → tall, even blue flames, knobs turn, steady heat
 */
const STOVE_Y = 0.93; // top of the platform
const BURNERS = [-0.36, 0, 0.36];
const FLAMES = 16;
const YELLOW = new THREE.Color("#ffb03a");
const BLUE = new THREE.Color("#3f9dff");
const CORE_Y = new THREE.Color("#ffe08a");
const CORE_B = new THREE.Color("#b9e6ff");

// cylinder stands on the floor to the right of the platform
const CYL_X = 1.02;
const HOSE: [number, number, number][] = [
  [CYL_X - 0.02, 0.74, 0.06], [CYL_X - 0.08, 0.86, 0.12], [0.86, 0.98, 0.1], [0.66, 1.0, 0.02],
];
const MANIFOLD: [number, number, number][] = [
  [0.62, 0.99, 0.0], [0.4, 0.99, 0.1], [-0.42, 0.99, 0.1],
];

export default function GasStove({ clock, focus }: ModelProps) {
  const burner = usePart("burner", focus, clock, "#1f1b17", "#c49a52");
  const burner2 = usePart("burner", focus, clock, "#1f1b17", "#c49a52");
  const burner3 = usePart("burner", focus, clock, "#1f1b17", "#c49a52");
  const valve = usePart("valve", focus, clock, "#5a4630", "#d4a94e");
  const hose = usePart("hose", focus, clock, "#4a2a1a", "#e2702e");
  const regulator = usePart("hose", focus, clock, "#5a3a22", "#f08a2a");
  const flames = useRef<THREE.Group>(null);
  const cores = useRef<THREE.Group>(null);
  const knobs = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);

  useFrame(({ clock: three }) => {
    const c = clock.current;
    const f = fixed(c);
    const t = three.elapsedTime;
    flames.current?.children.forEach((m, i) => {
      const mesh = m as THREE.Mesh;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.copy(YELLOW).lerp(BLUE, f);
      // faulty: short, uneven, some jets dead · fixed: tall, even, gently breathing
      const dead = (i * 7) % 5 === 0 ? 0.15 : 1;
      const weak = (0.35 + Math.abs(Math.sin(t * 8 + i * 1.9)) * 0.55) * dead;
      const good = 1 + Math.sin(t * 10 + i) * 0.05;
      mesh.scale.set(1, Math.max(0.05, weak * (1 - f) + good * f), 1);
      mat.opacity = 0.6 + f * 0.35;
    });
    cores.current?.children.forEach((m, i) => {
      const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.color.copy(CORE_Y).lerp(CORE_B, f);
      mat.opacity = 0.35 + f * 0.45 + Math.sin(t * 6 + i) * 0.05;
    });
    // knobs turn to the "on" position while repairing
    knobs.current?.children.forEach((k) => {
      k.rotation.z = -f * 1.6;
    });
    if (glow.current) {
      glow.current.color.copy(YELLOW).lerp(BLUE, f);
      glow.current.intensity = 1.2 + f * 2.2;
    }
  });

  return (
    <group>
      {/* ── kitchen platform + tiled back wall ── */}
      <mesh position={[0, 0.44, 0]}>
        <boxGeometry args={[1.8, 0.88, 0.62]} />
        <meshStandardMaterial color="#2f5a4a" roughness={0.6} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, 0.44, 0.312]}>
          <boxGeometry args={[0.86, 0.8, 0.01]} />
          <meshStandardMaterial color="#336352" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, STOVE_Y - 0.03, 0]}>
        <boxGeometry args={[1.9, 0.06, 0.68]} />
        <meshStandardMaterial color="#2a2a28" roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.25, -0.31]}>
        <planeGeometry args={[1.9, 0.6]} />
        <meshStandardMaterial color="#e9ede8" roughness={0.4} />
      </mesh>

      {/* ── stove body (X-ray reveals the gas line inside) ── */}
      <XShell size={[1.24, 0.09, 0.56]} position={[0, STOVE_Y + 0.045, 0.02]} color="#141416" radius={0.025} clock={clock} />
      {/* internal brass manifold + valves + jets */}
      <Tube points={MANIFOLD} radius={0.014}>
        <meshStandardMaterial color="#c49a52" metalness={0.7} roughness={0.3} />
      </Tube>
      {BURNERS.map((x) => (
        <group key={x}>
          <mesh position={[x, 0.99, 0.18]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.03, 0.03, 0.09, 14]} />
            <meshStandardMaterial ref={x === 0 ? valve : undefined} color="#d4a94e" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[x, 0.97, 0.02]}>
            <coneGeometry args={[0.02, 0.05, 10]} />
            <meshStandardMaterial color="#c49a52" metalness={0.7} roughness={0.3} />
          </mesh>
          <Tube points={[[x, 0.99, 0.13], [x, 0.98, 0.06], [x, 0.98, 0.02]]} radius={0.01}>
            <meshStandardMaterial color="#c49a52" metalness={0.7} roughness={0.3} />
          </Tube>
        </group>
      ))}
      {/* glass top shine */}
      <mesh position={[0, STOVE_Y + 0.092, 0.02]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.2, 0.52]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.05} metalness={0.4} transparent opacity={0.4} />
      </mesh>

      {/* ── burners ── */}
      {BURNERS.map((x, i) => (
        <group key={x} position={[x, STOVE_Y + 0.105, 0.0]}>
          <mesh>
            <cylinderGeometry args={[0.11, 0.12, 0.03, 32]} />
            <meshStandardMaterial ref={[burner, burner2, burner3][i]} metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <cylinderGeometry args={[0.075, 0.08, 0.022, 28]} />
            <meshStandardMaterial color="#1c1c1c" metalness={0.4} roughness={0.5} />
          </mesh>
          {/* pan support */}
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} rotation-y={(k * Math.PI) / 2} position={[0, 0.03, 0]}>
              <boxGeometry args={[0.36, 0.018, 0.018]} />
              <meshStandardMaterial color="#202020" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* flame ring: outer flames + inner glow cores */}
      <group ref={flames}>
        {BURNERS.flatMap((bx) =>
          Array.from({ length: FLAMES }, (_, i) => {
            const a = (i / FLAMES) * Math.PI * 2;
            return (
              <mesh
                key={`${bx}-${i}`}
                position={[bx + Math.cos(a) * 0.1, STOVE_Y + 0.17, Math.sin(a) * 0.1]}
                rotation={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]}
              >
                <coneGeometry args={[0.02, 0.12, 8]} />
                <meshBasicMaterial transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
              </mesh>
            );
          })
        )}
      </group>
      <group ref={cores}>
        {BURNERS.map((bx) => (
          <mesh key={bx} position={[bx, STOVE_Y + 0.14, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.06, 0.13, 32]} />
            <meshBasicMaterial transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      </group>
      <pointLight ref={glow} position={[0, STOVE_Y + 0.35, 0.1]} distance={2.2} intensity={1} />

      {/* knobs on the front edge */}
      <group ref={knobs}>
        {BURNERS.map((x) => (
          <group key={x} position={[x, STOVE_Y + 0.045, 0.31]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.04, 0.04, 0.035, 20]} />
              <meshStandardMaterial color="#d9dfdb" metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.02, 0.02]}>
              <boxGeometry args={[0.012, 0.04, 0.01]} />
              <meshStandardMaterial color="#173d32" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── LPG cylinder + regulator + hose ── */}
      <group position={[CYL_X, 0, 0.05]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.17, 0.18, 0.06, 28]} />
          <meshStandardMaterial color="#8a2a20" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.54, 32]} />
          <meshStandardMaterial color="#c8342a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#c8342a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.74, 0]}>
          <torusGeometry args={[0.09, 0.02, 10, 28]} />
          <meshStandardMaterial color="#c8342a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.06, 18]} />
          <meshStandardMaterial ref={regulator} roughness={0.45} />
        </mesh>
      </group>
      <Tube points={HOSE} radius={0.02}>
        <meshStandardMaterial ref={hose} roughness={0.5} />
      </Tube>

      {/* gas leaking at the regulator / hose while faulty */}
      {focus.includes("hose") && (
        <Stream
          count={28}
          color="#d9f2b0"
          size={0.06}
          path={(k, i, o) => {
            const a = rand(i, 11) * Math.PI * 2;
            o.set(CYL_X - 0.05 + Math.cos(a) * k * 0.22, 0.78 + k * 0.4, 0.08 + Math.sin(a) * k * 0.18);
          }}
          visible={() => (clock.current.phase <= 2 ? 0.55 : 0)}
        />
      )}
      {/* black soot rising from a dirty yellow flame */}
      {focus.includes("burner") && (
        <Stream
          count={30}
          color="#3a3a3a"
          size={0.05}
          path={(k, i, o) => o.set(BURNERS[i % 3] + (rand(i, 21) - 0.5) * 0.12, STOVE_Y + 0.22 + k * 0.5, (rand(i, 22) - 0.5) * 0.12)}
          visible={() => (clock.current.phase <= 2 ? 0.7 : 0)}
        />
      )}
      {/* clean heat shimmer above perfect blue flames */}
      <Stream
        count={30}
        color="#bfe3ff"
        size={0.03}
        path={(k, i, o) => o.set(BURNERS[i % 3] + (rand(i, 12) - 0.5) * 0.12, STOVE_Y + 0.24 + k * 0.45, (rand(i, 13) - 0.5) * 0.12)}
        visible={() => (clock.current.phase === 4 ? 0.45 : 0)}
      />
    </group>
  );
}

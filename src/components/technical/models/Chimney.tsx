"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed, xray } from "../timeline";
import { Stream, XShell, getSoftSprite, rand, usePart, useStatusLed, type ModelProps } from "../parts";

/*
 * Chimney — a modern kitchen chimney (slanted black-glass hood + steel duct) over a gas hob
 * with a kadai cooking on it.
 *   fault → thick smoke billows out into the kitchen, oil drips from greasy filters,
 *           an oily stain spreads on the wall, the hood vibrates
 *   X-ray → baffle filters, blower wheel and duct inside
 *   fixed → smoke is pulled up into the hood in a swirl, clean air streams up the duct
 */
const HOB_Y = 0.93;
const HOOD_Y = 1.6; // underside of the hood
const KADAI: [number, number, number] = [-0.22, HOB_Y + 0.07, 0.04];

export default function Chimney({ clock, focus }: ModelProps) {
  const filter = usePart("filter", focus, clock, "#5a3c18", "#c9cfcc");
  const filter2 = usePart("filter", focus, clock, "#5a3c18", "#c9cfcc");
  const motor = usePart("motor", focus, clock, "#4a3a2a", "#2f6553");
  const duct = usePart("duct", focus, clock, "#5e4626", "#d3d8d6");
  const panelLed = useStatusLed(clock, "#ff5a3c", "#5fd38d", true);
  const wheel = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const glass = useRef<THREE.MeshStandardMaterial>(null);
  const stain = useRef<THREE.MeshBasicMaterial>(null);
  const lamp = useRef<THREE.PointLight>(null);

  useFrame(({ clock: three }, dt) => {
    const c = clock.current;
    const f = fixed(c);
    const x = xray(c);
    const t = three.elapsedTime;
    if (wheel.current) wheel.current.rotation.y += dt * (2 + f * 26);
    // a worn motor makes the whole hood buzz
    if (hood.current) {
      const buzz = focus.includes("motor") ? (1 - f) * 0.006 : 0;
      hood.current.position.x = Math.sin(t * 55) * buzz;
    }
    if (glass.current) glass.current.opacity = 0.92 - x * 0.75;
    if (stain.current) stain.current.opacity = (focus.includes("filter") || focus.includes("duct") ? 0.55 : 0.3) * (1 - f);
    if (lamp.current) lamp.current.intensity = 1.2 + f * 2.2;
  });

  // smoke from the kadai: billows out into the room while weak → swirls up into the hood once fixed
  const smoke = (k: number, i: number, o: THREE.Vector3) => {
    const f = fixed(clock.current);
    const a = rand(i, 14) * Math.PI * 2;
    const r0 = 0.05 + rand(i, 15) * 0.06;
    // weak: rises slowly, spreads wide and drifts forward into the kitchen
    const wx = KADAI[0] + Math.cos(a) * (r0 + k * 0.75);
    const wy = KADAI[1] + 0.05 + k * 0.62;
    const wz = KADAI[2] + Math.sin(a) * (r0 + k * 0.3) + k * 0.45;
    // strong: spirals in towards the hood intake and disappears inside
    const swirl = a + k * 5;
    const rr = (r0 + 0.12) * (1 - k * 0.85);
    const gx = KADAI[0] * (1 - k) + Math.cos(swirl) * rr;
    const gy = KADAI[1] + 0.05 + k * (HOOD_Y - KADAI[1] + 0.02);
    const gz = KADAI[2] * (1 - k) - 0.05 * k + Math.sin(swirl) * rr;
    o.set(wx + (gx - wx) * f, wy + (gy - wy) * f, wz + (gz - wz) * f);
  };

  return (
    <group>
      {/* ── kitchen: platform, tiled backsplash ── */}
      <mesh position={[0, 0.44, -0.02]}>
        <boxGeometry args={[1.9, 0.88, 0.62]} />
        <meshStandardMaterial color="#2f5a4a" roughness={0.6} />
      </mesh>
      {[-0.47, 0.47].map((x) => (
        <mesh key={x} position={[x, 0.44, 0.292]}>
          <boxGeometry args={[0.9, 0.8, 0.01]} />
          <meshStandardMaterial color="#336352" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, HOB_Y - 0.03, -0.02]}>
        <boxGeometry args={[2.0, 0.06, 0.68]} />
        <meshStandardMaterial color="#2a2a28" roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.55, -0.33]}>
        <planeGeometry args={[2.0, 1.3]} />
        <meshStandardMaterial color="#e6ebe6" roughness={0.45} />
      </mesh>
      {/* oily smoke stain on the wall around the hood */}
      <mesh position={[0, 1.72, -0.325]}>
        <planeGeometry args={[1.7, 1.1]} />
        <meshBasicMaterial ref={stain} color="#4a3518" transparent opacity={0.3} depthWrite={false} map={getSoftSprite()} />
      </mesh>

      {/* ── hob + kadai ── */}
      <mesh position={[0, HOB_Y + 0.02, 0.02]}>
        <boxGeometry args={[0.9, 0.04, 0.46]} />
        <meshStandardMaterial color="#0f0f10" roughness={0.1} metalness={0.3} />
      </mesh>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, HOB_Y + 0.045, 0.04]}>
          <cylinderGeometry args={[0.09, 0.1, 0.02, 28]} />
          <meshStandardMaterial color="#b48a4a" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {/* small blue flame under the kadai */}
      <mesh position={[KADAI[0], HOB_Y + 0.07, KADAI[2]]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.05, 0.1, 28]} />
        <meshBasicMaterial color="#4fa8ff" transparent opacity={0.8} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <group position={KADAI}>
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.17, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#3a3a3a" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.02, 28]} />
          <meshStandardMaterial color="#c9772e" roughness={0.8} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.19, 0.06, 0]}>
            <torusGeometry args={[0.03, 0.008, 8, 16]} />
            <meshStandardMaterial color="#2a2a2a" metalness={0.5} />
          </mesh>
        ))}
      </group>

      {/* ── chimney ── */}
      <group ref={hood}>
        {/* steel body (X-ray) */}
        <XShell size={[0.96, 0.12, 0.5]} position={[0, HOOD_Y + 0.06, -0.08]} color="#c2c9c6" radius={0.02} clock={clock} />
        {/* slanted black glass front */}
        <mesh position={[0, HOOD_Y + 0.27, 0.08]} rotation-x={-0.62}>
          <boxGeometry args={[0.96, 0.42, 0.02]} />
          <meshStandardMaterial ref={glass} color="#0d0f10" roughness={0.08} metalness={0.5} transparent opacity={0.92} />
        </mesh>
        <mesh position={[0.32, HOOD_Y + 0.15, 0.2]} rotation-x={-0.62}>
          <boxGeometry args={[0.18, 0.025, 0.005]} />
          <meshStandardMaterial ref={panelLed} color="#111" toneMapped={false} />
        </mesh>
        {/* duct cover column (X-ray) */}
        <XShell size={[0.32, 0.72, 0.26]} position={[0, HOOD_Y + 0.5, -0.2]} color="#c2c9c6" radius={0.02} clock={clock} />
        {/* LED lamps on the underside */}
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, HOOD_Y - 0.002, 0.08]} rotation-x={Math.PI / 2}>
            <circleGeometry args={[0.03, 20]} />
            <meshBasicMaterial color="#fff3d6" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <pointLight ref={lamp} position={[0, HOOD_Y - 0.1, 0.05]} distance={1.4} color="#ffe6b8" intensity={1.2} />

        {/* ── inside: baffle filters, blower, duct ── */}
        {[-0.24, 0.24].map((x, i) => (
          <group key={x} position={[x, HOOD_Y + 0.01, -0.08]}>
            <mesh>
              <boxGeometry args={[0.42, 0.02, 0.44]} />
              <meshStandardMaterial ref={i === 0 ? filter : filter2} metalness={0.6} roughness={0.4} />
            </mesh>
            {Array.from({ length: 7 }, (_, k) => (
              <mesh key={k} position={[-0.18 + k * 0.06, 0.015, 0]}>
                <boxGeometry args={[0.014, 0.02, 0.42]} />
                <meshStandardMaterial color="#8a948f" metalness={0.6} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        <group position={[0, HOOD_Y + 0.07, -0.16]}>
          <mesh>
            <cylinderGeometry args={[0.15, 0.15, 0.08, 28, 1, true]} />
            <meshStandardMaterial ref={motor} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <group ref={wheel}>
            {Array.from({ length: 14 }, (_, k) => (
              <mesh key={k} rotation-y={(k / 14) * Math.PI * 2} position={[0, 0, 0]}>
                <boxGeometry args={[0.24, 0.06, 0.012]} />
                <meshStandardMaterial color="#3e7a5c" roughness={0.5} />
              </mesh>
            ))}
          </group>
        </group>
        <mesh position={[0, HOOD_Y + 0.5, -0.2]}>
          <cylinderGeometry args={[0.1, 0.1, 0.7, 24, 1, true]} />
          <meshStandardMaterial ref={duct} metalness={0.5} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* smoke (soft) */}
      <Stream count={110} color="#a8a39a" size={0.2} soft speed={0.3} path={smoke} visible={() => 0.4} />
      {/* clean air streaming up the duct once fixed */}
      <Stream
        count={30}
        color="#b8f5cf"
        size={0.035}
        speed={1.1}
        path={(k, i, o) => {
          const a = rand(i, 23) * Math.PI * 2;
          o.set(Math.cos(a + k * 6) * 0.06, HOOD_Y + 0.1 + k * 0.75, -0.2 + Math.sin(a + k * 6) * 0.06);
        }}
        visible={() => {
          const c = clock.current;
          return c.phase === 3 ? c.p * 0.9 : c.phase === 4 ? 0.9 * (1 - Math.min(1, c.p * 2.2)) + 0.3 : 0;
        }}
      />
      {/* oil dripping from greasy filters */}
      {focus.includes("filter") && (
        <Stream
          count={8}
          color="#c98a2a"
          size={0.05}
          speed={0.5}
          path={(k, i, o) => o.set(-0.42 + rand(i, 16) * 0.84, HOOD_Y - 0.01 - k * 0.62, -0.1 + rand(i, 24) * 0.25)}
          visible={() => (clock.current.phase <= 2 ? 0.95 : 0)}
        />
      )}
    </group>
  );
}

"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed, xray } from "../timeline";
import { Stream, Tube, XShell, rand, usePart, type ModelProps } from "../parts";

/*
 * Laptop — a large open laptop on a desk.
 * The X-ray lifts the insides out of the base in an exploded view, so every part is easy to see:
 *   motherboard + CPU, heat pipe + fan, two RAM sticks, SSD, and a big battery.
 *   fault → "Not responding" screen, swollen battery, dusty fan blowing hot air
 *   fixed → boot bar fills, bright desktop, flat battery, cool air
 */
const BASE_Y = 0.8; // desk top
const KEYS_X = 13;
const KEYS_Z = 5;
const HEATPIPE: [number, number, number][] = [
  [-0.05, 0, -0.08], [0.15, 0, -0.12], [0.33, 0, -0.14],
];

function makeScreen(ok: boolean) {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 300;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 480, 300);
  if (ok) {
    grad.addColorStop(0, "#1d4a3c");
    grad.addColorStop(1, "#4d8a69");
    g.fillStyle = grad;
    g.fillRect(0, 0, 480, 300);
    // desktop icons + an open window + task bar
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 5; i++) g.fillRect(24, 24 + i * 46, 30, 30);
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.fillRect(120, 50, 300, 180);
    g.fillStyle = "#8dbf9f";
    g.fillRect(120, 50, 300, 24);
    g.fillStyle = "#173d32";
    for (let i = 0; i < 5; i++) g.fillRect(140, 92 + i * 24, 220 - i * 26, 10);
    g.fillStyle = "#5fd38d";
    g.beginPath();
    g.arc(392, 196, 18, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#fff";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(383, 196);
    g.lineTo(390, 203);
    g.lineTo(402, 189);
    g.stroke();
    g.fillStyle = "rgba(0,0,0,0.4)";
    g.fillRect(0, 276, 480, 24);
  } else {
    grad.addColorStop(0, "#202227");
    grad.addColorStop(1, "#2c2f36");
    g.fillStyle = grad;
    g.fillRect(0, 0, 480, 300);
    // a frozen window: "Not responding"
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.fillRect(110, 60, 260, 150);
    g.fillStyle = "rgba(255,255,255,0.25)";
    g.fillRect(110, 60, 260, 22);
    g.fillStyle = "#ff8a75";
    g.font = "bold 18px sans-serif";
    g.textAlign = "center";
    g.fillText("Not responding", 240, 150);
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.font = "14px sans-serif";
    g.fillText("Please wait…", 240, 178);
  }
  return new THREE.CanvasTexture(c);
}

export default function Laptop({ clock, focus }: ModelProps) {
  const ssd = usePart("ssd", focus, clock, "#7a2a1e", "#22343a");
  const ram = usePart("ram", focus, clock, "#6b4a2a", "#2f6553");
  const ram2 = usePart("ram", focus, clock, "#6b4a2a", "#2f6553");
  const battery = usePart("battery", focus, clock, "#8a6a3a", "#2b2f2d");
  const fanMat = usePart("fan", focus, clock, "#8a7a5a", "#30383a");
  const screenFrame = usePart("screen", focus, clock, "#3a2a24", "#1a1d1f");
  const slow = useMemo(() => makeScreen(false), []);
  const fast = useMemo(() => makeScreen(true), []);
  const goodMat = useRef<THREE.MeshBasicMaterial>(null);
  const badMat = useRef<THREE.MeshBasicMaterial>(null);
  const spinner = useRef<THREE.Mesh>(null);
  const bar = useRef<THREE.Mesh>(null);
  const barBg = useRef<THREE.Mesh>(null);
  const fan = useRef<THREE.Group>(null);
  const bat = useRef<THREE.Group>(null);
  const insides = useRef<THREE.Group>(null);
  const keys = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = keys.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let n = 0;
    for (let z = 0; z < KEYS_Z; z++)
      for (let x = 0; x < KEYS_X; x++) {
        o.position.set(-0.48 + x * 0.08, 0, -0.2 + z * 0.075);
        o.updateMatrix();
        m.setMatrixAt(n++, o.matrix);
      }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, dt) => {
    const c = clock.current;
    const f = fixed(c);
    const x = xray(c);
    // exploded view: parts float up out of the base during the X-ray
    const ins = insides.current;
    if (ins) {
      ins.visible = x > 0.02;
      ins.position.y = 0.02 + x * 0.16;
      ins.position.z = x * 0.42; // slide out toward the viewer, clear of the screen
      ins.rotation.x = x * 0.38; // and tilt up so every part is readable
    }
    if (goodMat.current) goodMat.current.opacity = c.phase === 4 ? Math.min(1, c.p * 3) : 0;
    if (badMat.current) badMat.current.opacity = c.phase === 4 ? 1 - Math.min(1, c.p * 3) : 1;
    if (spinner.current) {
      spinner.current.rotation.z -= dt * 4;
      spinner.current.visible = c.phase < 3;
    }
    // boot progress bar fills while repairing
    const boot = c.phase === 3 ? c.p : 0;
    if (bar.current) {
      bar.current.visible = c.phase === 3;
      bar.current.scale.x = Math.max(0.001, boot);
      bar.current.position.x = -0.25 + 0.25 * boot;
    }
    if (barBg.current) barBg.current.visible = c.phase === 3;
    if (fan.current) fan.current.rotation.y += dt * (1.2 + f * 22);
    // a swollen battery flattens back
    const swell = focus.includes("battery") ? 1 - f : 0.25 * (1 - f);
    if (bat.current) bat.current.scale.set(1, 1 + swell * 1.4, 1);
  });

  return (
    <group position={[0, 0, 0.32]}>
      {/* desk */}
      <mesh position={[0, BASE_Y / 2 - 0.02, -0.08]}>
        <boxGeometry args={[1.9, BASE_Y - 0.04, 0.9]} />
        <meshStandardMaterial color="#2f5a4a" roughness={0.6} />
      </mesh>
      <mesh position={[0, BASE_Y - 0.02, -0.08]}>
        <boxGeometry args={[2.0, 0.04, 1.0]} />
        <meshStandardMaterial color="#c9a06f" roughness={0.5} />
      </mesh>

      <group position={[0, BASE_Y, -0.02]}>
        {/* base shell (X-ray) + keyboard deck */}
        <XShell size={[1.16, 0.06, 0.74]} position={[0, 0.03, 0]} color="#59625f" radius={0.025} clock={clock} />
        <instancedMesh ref={keys} args={[undefined, undefined, KEYS_X * KEYS_Z]} position={[0, 0.064, -0.02]}>
          <boxGeometry args={[0.068, 0.01, 0.064]} />
          <meshStandardMaterial color="#1c2220" roughness={0.6} />
        </instancedMesh>
        <mesh position={[0, 0.062, 0.27]}>
          <boxGeometry args={[0.38, 0.004, 0.15]} />
          <meshStandardMaterial color="#47504d" roughness={0.3} />
        </mesh>

        {/* ── insides (lift up during the X-ray) ── */}
        <group ref={insides} position={[0, 0.025, 0]}>
          <mesh>
            <boxGeometry args={[1.04, 0.008, 0.62]} />
            <meshStandardMaterial color="#1f6a45" roughness={0.6} />
          </mesh>
          {/* CPU + heat pipe + fan */}
          <mesh position={[-0.05, 0.014, -0.08]}>
            <boxGeometry args={[0.12, 0.016, 0.12]} />
            <meshStandardMaterial color="#9aa5a0" metalness={0.7} roughness={0.3} />
          </mesh>
          <group position={[0, 0.026, 0]}>
            <Tube points={HEATPIPE} radius={0.012}>
              <meshStandardMaterial color="#c98a55" metalness={0.7} roughness={0.3} />
            </Tube>
          </group>
          <group position={[0.38, 0.022, -0.14]}>
            <mesh>
              <cylinderGeometry args={[0.1, 0.1, 0.02, 28]} />
              <meshStandardMaterial ref={fanMat} roughness={0.6} />
            </mesh>
            <group ref={fan} position={[0, 0.014, 0]}>
              {Array.from({ length: 9 }, (_, i) => (
                <mesh key={i} rotation-y={(i / 9) * Math.PI * 2}>
                  <boxGeometry args={[0.17, 0.006, 0.03]} />
                  <meshStandardMaterial color="#b8c2be" />
                </mesh>
              ))}
            </group>
          </group>
          {/* RAM */}
          {[-0.2, -0.12].map((z, i) => (
            <mesh key={z} position={[-0.3, 0.016, z]}>
              <boxGeometry args={[0.3, 0.016, 0.055]} />
              <meshStandardMaterial ref={i === 0 ? ram : ram2} roughness={0.5} />
            </mesh>
          ))}
          {/* SSD */}
          <mesh position={[0.2, 0.014, 0.02]}>
            <boxGeometry args={[0.24, 0.012, 0.07]} />
            <meshStandardMaterial ref={ssd} roughness={0.5} />
          </mesh>
          <mesh position={[0.16, 0.022, 0.02]}>
            <boxGeometry args={[0.08, 0.004, 0.05]} />
            <meshStandardMaterial color="#c7d9cb" />
          </mesh>
          {/* battery (swells when faulty) */}
          <group ref={bat} position={[0, 0.02, 0.2]}>
            <mesh>
              <boxGeometry args={[0.82, 0.024, 0.2]} />
              <meshStandardMaterial ref={battery} roughness={0.5} />
            </mesh>
          </group>
        </group>

        {/* ── screen lid (≈105° open) ── */}
        <group position={[0, 0.06, -0.36]} rotation-x={-0.14}>
          <mesh position={[0, 0.39, 0]}>
            <boxGeometry args={[1.16, 0.78, 0.03]} />
            <meshStandardMaterial ref={screenFrame} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.4, 0.016]}>
            <planeGeometry args={[1.08, 0.68]} />
            <meshBasicMaterial ref={badMat} map={slow} transparent toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.4, 0.017]}>
            <planeGeometry args={[1.08, 0.68]} />
            <meshBasicMaterial ref={goodMat} map={fast} transparent opacity={0} toneMapped={false} />
          </mesh>
          <mesh ref={spinner} position={[0, 0.25, 0.019]}>
            <torusGeometry args={[0.035, 0.007, 8, 24, Math.PI * 1.4]} />
            <meshBasicMaterial color="#c7d9cb" toneMapped={false} />
          </mesh>
          <mesh ref={barBg} position={[0, 0.25, 0.019]} visible={false}>
            <planeGeometry args={[0.5, 0.03]} />
            <meshBasicMaterial color="#3a3f46" toneMapped={false} />
          </mesh>
          <mesh ref={bar} position={[-0.25, 0.25, 0.02]} visible={false}>
            <planeGeometry args={[0.5, 0.03]} />
            <meshBasicMaterial color="#5fd38d" toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* hot air from the side vent while overheating · cool air once fixed */}
      <Stream
        count={26}
        color="#ff9a5c"
        size={0.045}
        path={(k, i, o) => o.set(0.6 + k * 0.35, BASE_Y + 0.05 + k * 0.35, -0.05 + (rand(i, 17) - 0.5) * 0.35)}
        visible={() => (focus.includes("fan") && clock.current.phase <= 2 ? 0.85 : 0)}
      />
      <Stream
        count={18}
        color="#bfe8ff"
        size={0.03}
        path={(k, i, o) => o.set(0.6 + k * 0.4, BASE_Y + 0.05 + k * 0.08, -0.05 + (rand(i, 18) - 0.5) * 0.35)}
        visible={() => (clock.current.phase === 4 ? 0.6 : 0)}
      />
    </group>
  );
}

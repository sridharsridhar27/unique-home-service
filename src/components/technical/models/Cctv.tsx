"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed } from "../timeline";
import { Tube, XShell, usePart, useStatusLed, type ModelProps } from "../parts";

/* CCTV & camera — bullet + dome cameras on the wall, cables to a DVR, monitor showing static → live feed */
const CABLE_A: [number, number, number][] = [
  [-1.0, 1.92, -0.26], [-1.0, 1.2, -0.3], [-0.2, 1.0, -0.3], [0.5, 0.96, -0.26], [0.62, 0.9, -0.12],
];
const CABLE_B: [number, number, number][] = [
  [0.05, 2.18, -0.26], [0.1, 1.6, -0.3], [0.5, 1.0, -0.3], [0.7, 0.92, -0.12],
];

function makeNoise() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128);
  let seed = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647; // deterministic static pattern
    const v = (seed / 2147483647) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1.2);
  return t;
}

function makeLive() {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 192;
  const g = c.getContext("2d")!;
  const tiles = [
    ["#9cc8e0", "#5f9c7a"],
    ["#b8d6e6", "#8dbf9f"],
    ["#a7c4d4", "#3e7a5c"],
    ["#c9dde8", "#c2a77a"],
  ];
  tiles.forEach(([sky, ground], i) => {
    const x = (i % 2) * 160;
    const y = Math.floor(i / 2) * 96;
    g.fillStyle = sky;
    g.fillRect(x + 2, y + 2, 156, 92);
    g.fillStyle = ground;
    g.fillRect(x + 2, y + 56, 156, 38);
    g.fillStyle = "#f2efe6";
    g.fillRect(x + 30 + i * 10, y + 30, 50, 30);
    g.fillStyle = "#173d32";
    g.fillRect(x + 48 + i * 10, y + 42, 12, 18);
    g.fillStyle = "#ff3b30";
    g.beginPath();
    g.arc(x + 14, y + 14, 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.font = "bold 11px sans-serif";
    g.fillText(`CAM ${i + 1}`, x + 24, y + 18);
  });
  return new THREE.CanvasTexture(c);
}

export default function Cctv({ clock, focus }: ModelProps) {
  const camera = usePart("camera", focus, clock, "#6b6450", "#1f2a33");
  const cable = usePart("cable", focus, clock, "#5a3a22", "#1d1d1d");
  const dvr = usePart("dvr", focus, clock, "#6b3a2a", "#2f6553");
  const power = usePart("power", focus, clock, "#6b4a2a", "#2b2b2b");
  const recLed = useStatusLed(clock, "#ff5a3c", "#5fd38d", true);
  const noise = useMemo(() => makeNoise(), []);
  const live = useMemo(() => makeLive(), []);
  const noiseMat = useRef<THREE.MeshBasicMaterial>(null);
  const liveMat = useRef<THREE.MeshBasicMaterial>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const ir = useRef<THREE.MeshBasicMaterial>(null);
  const dome = useRef<THREE.Group>(null);

  useFrame(({ clock: three }) => {
    const f = fixed(clock.current);
    const t = three.elapsedTime;
    if (noiseMat.current?.map) {
      noiseMat.current.map.offset.set(Math.random(), Math.random());
      noiseMat.current.opacity = 1 - f;
    }
    if (liveMat.current) liveMat.current.opacity = f;
    if (beam.current) beam.current.opacity = f * (0.12 + Math.sin(t * 2) * 0.03);
    if (ir.current) ir.current.opacity = f * 0.9;
    if (dome.current) dome.current.rotation.y = Math.sin(t * 0.6) * 0.6 * f;
  });

  return (
    <group>
      {/* ── bullet camera ── */}
      <group position={[-1.0, 2.0, -0.22]} rotation={[0.35, 0.4, 0]}>
        <mesh position={[0, 0.06, -0.05]}>
          <boxGeometry args={[0.06, 0.12, 0.06]} />
          <meshStandardMaterial color="#e9ecea" />
        </mesh>
        <mesh position={[0, 0, 0.12]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, 0.3, 20]} />
          <meshStandardMaterial color="#f4f6f5" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.275]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.05, 0.05, 0.01, 20]} />
          <meshStandardMaterial ref={camera} roughness={0.1} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.282]}>
          <ringGeometry args={[0.052, 0.068, 24]} />
          <meshBasicMaterial ref={ir} color="#ff4a4a" transparent opacity={0} toneMapped={false} />
        </mesh>
        {/* view cone once working */}
        <mesh position={[0, 0, 1.0]} rotation-x={-Math.PI / 2}>
          <coneGeometry args={[0.55, 1.4, 24, 1, true]} />
          <meshBasicMaterial ref={beam} color="#b8f5cf" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>

      {/* ── dome camera ── */}
      <group position={[0.05, 2.25, -0.18]}>
        <mesh>
          <cylinderGeometry args={[0.13, 0.13, 0.04, 28]} />
          <meshStandardMaterial color="#f4f6f5" />
        </mesh>
        <group ref={dome}>
          <mesh position={[0, -0.05, 0]}>
            <sphereGeometry args={[0.1, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#20282c" transparent opacity={0.85} roughness={0.1} />
          </mesh>
          <mesh position={[0, -0.09, 0.05]}>
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshStandardMaterial color="#5fe0ff" emissive="#5fe0ff" emissiveIntensity={0.6} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* cables */}
      <Tube points={CABLE_A} radius={0.012}>
        <meshStandardMaterial ref={cable} roughness={0.6} />
      </Tube>
      <Tube points={CABLE_B} radius={0.012}>
        <meshStandardMaterial color="#1d1d1d" roughness={0.6} />
      </Tube>

      {/* ── desk, DVR, monitor ── */}
      <mesh position={[0.65, 0.4, 0]}>
        <boxGeometry args={[1.1, 0.8, 0.55]} />
        <meshStandardMaterial color="#2f5a4a" roughness={0.6} />
      </mesh>
      <mesh position={[0.65, 0.82, 0]}>
        <boxGeometry args={[1.16, 0.04, 0.6]} />
        <meshStandardMaterial color="#c9a06f" roughness={0.5} />
      </mesh>
      <XShell size={[0.46, 0.08, 0.32]} position={[0.62, 0.88, 0.08]} color="#1f2522" radius={0.015} clock={clock} />
      <mesh position={[0.62, 0.88, 0.08]}>
        <boxGeometry args={[0.38, 0.02, 0.24]} />
        <meshStandardMaterial ref={dvr} roughness={0.5} />
      </mesh>
      <mesh position={[0.8, 0.926, 0.245]}>
        <boxGeometry args={[0.04, 0.012, 0.005]} />
        <meshStandardMaterial ref={recLed} color="#111" toneMapped={false} />
      </mesh>
      <mesh position={[0.95, 0.87, -0.15]}>
        <boxGeometry args={[0.1, 0.06, 0.07]} />
        <meshStandardMaterial ref={power} roughness={0.5} />
      </mesh>
      <group position={[0.65, 1.28, -0.12]}>
        <mesh position={[0, -0.3, -0.03]}>
          <boxGeometry args={[0.06, 0.22, 0.04]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh>
          <boxGeometry args={[0.8, 0.5, 0.04]} />
          <meshStandardMaterial color="#111" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[0.74, 0.44]} />
          <meshBasicMaterial ref={liveMat} map={live} transparent opacity={0} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.74, 0.44]} />
          <meshBasicMaterial ref={noiseMat} map={noise} color="#9aa29e" transparent toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

"use client";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fixed, type Clock } from "../timeline";
import { Stream, XShell, rand, usePart, type ModelProps, type PartKey } from "../parts";

/* AC & RO — split AC (wall) + RO purifier (floor) */
type ClockRef = RefObject<Clock>;
const WARM_LED = new THREE.Color("#ff5a3c");
const COOL_LED = new THREE.Color("#5fe0ff");

/* a canvas mesh texture for the AC filter */
function useMeshTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 2;
    for (let i = 0; i <= 64; i += 8) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 64);
      g.moveTo(0, i);
      g.lineTo(64, i);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(14, 3);
    return t;
  }, []);
}

/* ═════════════ Split AC (indoor unit) ═════════════ */
function SplitAC({ clock, focus }: { clock: ClockRef; focus: PartKey[] }) {
  const meshTex = useMeshTexture();
  const filter = usePart("filter", focus, clock, "#5e4b2c", "#eef5f1");
  const coil = usePart("coil", focus, clock, "#7d6a48", "#c7d2ce");
  const blower = usePart("blower", focus, clock, "#3b4a40", "#3e7a5c");
  const drain = usePart("drain", focus, clock, "#6b5a3a", "#cfd8d3");
  const gas = usePart("gas", focus, clock, "#8a5a36", "#c98a55");
  const finsRef = useRef<THREE.InstancedMesh>(null);
  const focusBoost = focus.includes("gas") ? 1 : 0.5;
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const louver = useRef<THREE.Mesh>(null);
  const fan = useRef<THREE.Group>(null);
  const pulses = useRef<THREE.Group>(null);

  // refrigerant line: AC left side → down the wall to the floor (outdoor unit)
  const gasCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.86, -0.1, -0.12),
        new THREE.Vector3(-1.02, -0.12, -0.12),
        new THREE.Vector3(-1.08, -0.3, -0.12),
        new THREE.Vector3(-1.08, -1.5, -0.12),
      ]),
    []
  );
  const gasTube = useMemo(() => new THREE.TubeGeometry(gasCurve, 40, 0.022, 8), [gasCurve]);
  const fins = useMemo(() => Array.from({ length: 34 }, (_, i) => -0.74 + (i * 1.48) / 33), []);

  useLayoutEffect(() => {
    const m = finsRef.current;
    if (!m) return;
    const o = new THREE.Object3D();
    fins.forEach((x, i) => {
      o.position.set(x, 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [fins]);

  useFrame(({ clock: three }, dt) => {
    const c = clock.current;
    const f = fixed(c);
    if (led.current) {
      led.current.emissive.copy(WARM_LED).lerp(COOL_LED, f);
      led.current.emissiveIntensity = 1.6 + f * 1.4;
    }
    if (louver.current) louver.current.rotation.x = 0.15 + f * 0.65;
    if (fan.current) fan.current.rotation.x += dt * (2 + f * 16);
    // refrigerant pulses travel down the line while it is recharged
    if (pulses.current) {
      const on = c.phase === 3 ? 1 : c.phase === 4 ? 1 - c.p : 0;
      pulses.current.children.forEach((m, i) => {
        const k = (three.elapsedTime * 0.7 + i / 5) % 1;
        m.position.copy(gasCurve.getPointAt(1 - k));
        ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = on * focusBoost;
      });
    }
  });

  return (
    <group position={[-0.42, 1.55, 0]}>
      <XShell size={[1.72, 0.52, 0.4]} position={[0, 0, 0]} color="#f6f3ea" radius={0.09} clock={clock} />
      {/* front grille line + louver + LED */}
      <mesh ref={louver} position={[0, -0.235, 0.19]}>
        <boxGeometry args={[1.48, 0.035, 0.11]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.5} />
      </mesh>
      <mesh position={[0.62, 0.02, 0.204]}>
        <boxGeometry args={[0.22, 0.03, 0.01]} />
        <meshStandardMaterial ref={led} color="#222" emissive="#ff5a3c" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>

      {/* ── internals (seen during the X-ray) ── */}
      <mesh position={[0, 0.05, 0.15]}>
        <boxGeometry args={[1.5, 0.32, 0.012]} />
        <meshStandardMaterial ref={filter} map={meshTex} roughness={0.8} />
      </mesh>
      <group position={[0, 0.03, 0.04]}>
        <instancedMesh ref={finsRef} args={[undefined, undefined, fins.length]}>
          <boxGeometry args={[0.012, 0.3, 0.1]} />
          <meshStandardMaterial ref={coil} metalness={0.6} roughness={0.35} />
        </instancedMesh>
        {[-0.1, 0.02, 0.13].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.012, 0.012, 1.52, 8]} />
            <meshStandardMaterial color="#c07a45" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <group ref={fan} position={[0, -0.11, -0.08]}>
        <mesh rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, 1.4, 16]} />
          <meshStandardMaterial ref={blower} roughness={0.5} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} rotation-x={(i / 10) * Math.PI * 2} position={[0, 0, 0]}>
            <boxGeometry args={[1.4, 0.006, 0.17]} />
            <meshStandardMaterial color="#2f6553" roughness={0.6} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, -0.2, 0.04]}>
        <boxGeometry args={[1.52, 0.03, 0.14]} />
        <meshStandardMaterial ref={drain} roughness={0.6} />
      </mesh>
      <mesh geometry={gasTube}>
        <meshStandardMaterial ref={gas} metalness={0.6} roughness={0.35} />
      </mesh>
      <group ref={pulses}>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshBasicMaterial color="#7ff0ff" transparent opacity={0} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* cold air once repaired */}
      <Stream
        count={70}
        color="#bff4ff"
        size={0.035}
        path={(k, i, o) => {
          const x = -0.7 + rand(i, 1) * 1.4;
          o.set(x + Math.sin(k * 6 + i) * 0.04, -0.27 - k * 0.9, 0.22 + k * 0.75);
        }}
        visible={() => {
          const c = clock.current;
          return c.phase === 3 ? c.p * 0.9 : c.phase === 4 ? 0.9 : 0;
        }}
      />
      {/* warm, weak air while faulty */}
      <Stream
        count={26}
        color="#ffb27a"
        size={0.03}
        path={(k, i, o) => o.set(-0.7 + rand(i, 2) * 1.4, -0.27 - k * 0.35, 0.22 + k * 0.25)}
        visible={() => (clock.current.phase === 0 ? 0.55 : clock.current.phase === 1 ? 0.55 * (1 - clock.current.p) : 0)}
      />
      {/* leaking drips (only when the drain is the problem) */}
      {focus.includes("drain") && (
        <Stream
          count={8}
          color="#9fdcff"
          size={0.045}
          path={(k, i, o) => o.set(0.55 + rand(i, 3) * 0.25, -0.27 - k * 1.25, 0.12)}
          visible={() => (clock.current.phase <= 2 ? 0.9 : 0)}
        />
      )}
    </group>
  );
}

/* ═════════════ RO water purifier ═════════════ */
function ROPurifier({ clock, focus }: { clock: ClockRef; focus: PartKey[] }) {
  const sediment = usePart("sediment", focus, clock, "#7d6a45", "#f1efe6");
  const carbon = usePart("carbon", focus, clock, "#2a241c", "#2f3b36");
  const membrane = usePart("membrane", focus, clock, "#6f7b52", "#bfe6f2");
  const uv = usePart("uv", focus, clock, "#3a3550", "#8f7dff");
  const uvGlow = useRef<THREE.MeshBasicMaterial>(null);
  const water = useRef<THREE.Mesh>(null);
  const waterMat = useRef<THREE.MeshStandardMaterial>(null);
  const tap = useRef<THREE.Mesh>(null);
  const murky = useMemo(() => new THREE.Color("#8f8555"), []);
  const clear = useMemo(() => new THREE.Color("#7fd3ec"), []);

  useFrame(() => {
    const c = clock.current;
    const f = fixed(c);
    if (water.current) {
      const lvl = 0.35 + f * 0.55;
      water.current.scale.y = lvl;
      water.current.position.y = -0.43 + (0.2 * lvl) / 2;
    }
    if (waterMat.current) waterMat.current.color.copy(murky).lerp(clear, f);
    if (tap.current) tap.current.visible = c.phase === 4 && c.p > 0.35;
    if (uvGlow.current) uvGlow.current.opacity = f * 0.55;
  });

  const cart = (x: number, mat: RefObject<THREE.MeshStandardMaterial | null>) => (
    <group position={[x, 0.12, 0.02]}>
      <mesh>
        <cylinderGeometry args={[0.065, 0.065, 0.46, 20]} />
        <meshStandardMaterial ref={mat} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.05, 20]} />
        <meshStandardMaterial color="#d9dfdb" roughness={0.4} />
      </mesh>
    </group>
  );

  return (
    <group position={[1.08, 0.52, 0.05]}>
      <XShell size={[0.62, 1.04, 0.4]} position={[0, 0, 0]} color="#f7f8f5" clock={clock} />
      <mesh position={[0, 0.53, 0]}>
        <boxGeometry args={[0.64, 0.05, 0.42]} />
        <meshStandardMaterial color="#173d32" roughness={0.5} />
      </mesh>
      {/* front: brand strip + tap */}
      <mesh position={[0, 0.36, 0.205]}>
        <boxGeometry args={[0.4, 0.06, 0.01]} />
        <meshStandardMaterial color="#173d32" emissive="#3e7a5c" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, -0.12, 0.25]}>
        <boxGeometry args={[0.06, 0.04, 0.12]} />
        <meshStandardMaterial color="#c9d1cc" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh ref={tap} position={[0, -0.36, 0.3]}>
        <cylinderGeometry args={[0.012, 0.012, 0.42, 8]} />
        <meshStandardMaterial color="#9fe4f5" transparent opacity={0.8} emissive="#5fe0ff" emissiveIntensity={0.5} />
      </mesh>

      {/* ── internals ── */}
      {cart(-0.18, sediment)}
      {cart(0, carbon)}
      {cart(0.18, membrane)}
      <mesh position={[0, -0.2, 0.02]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.04, 0.04, 0.4, 16]} />
        <meshStandardMaterial ref={uv} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.2, 0.02]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.07, 0.42, 16]} />
        <meshBasicMaterial ref={uvGlow} color="#9d8cff" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.33, 0]}>
        <boxGeometry args={[0.5, 0.22, 0.28]} />
        <meshStandardMaterial color="#dfeae6" transparent opacity={0.35} />
      </mesh>
      <mesh ref={water} position={[0, -0.39, 0]}>
        <boxGeometry args={[0.48, 0.2, 0.26]} />
        <meshStandardMaterial ref={waterMat} color="#7fd3ec" transparent opacity={0.75} roughness={0.1} />
      </mesh>
      {/* water travelling through the cartridges once repaired */}
      <Stream
        count={36}
        color="#9fe8ff"
        size={0.03}
        path={(k, i, o) => {
          const lane = i % 3;
          const x = -0.18 + lane * 0.18;
          o.set(x, 0.36 - k * 0.62, 0.09);
        }}
        visible={() => {
          const c = clock.current;
          return c.phase === 3 ? c.p : c.phase === 4 ? 1 - c.p * 0.3 : 0;
        }}
      />
    </group>
  );
}

export default function AcRoModel({ clock, focus }: ModelProps) {
  return (
    <group>
      <SplitAC clock={clock} focus={focus} />
      <ROPurifier clock={clock} focus={focus} />
    </group>
  );
}

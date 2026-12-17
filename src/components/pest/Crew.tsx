"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Worker, { type Body } from "../construction/Worker";
import { type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { radial } from "./parts";

/*
 * The pest-control crew. Each technician is the same realistic worker as on the construction page, at this scene's
 * scale. The tools are real objects in the room: each frame the tool is placed with its TIP exactly on the target —
 * the gel gun's nozzle on the gel drop that is appearing, the sprayer's nozzle on the barrier's leading edge, the
 * drill bit on the hole — and its handle pointing back towards the man. His hands then hold the handle (arm IK), so
 * the work on screen lines up with the treatment, frame by frame.
 */

/** metres → this scene's units (a kitchen counter here is 1.85 high ≈ 0.9 m) */
export const S = 2.05;

export type Tool = "torch" | "gel" | "sprayer" | "drill";
/** what a technician is doing at time t: which tool, where its tip (or, for the torch, its beam) goes, and how hard */
export type Job = { tool: Tool; at: V3; on: number } | null;
export type Member = { body: (t: number) => Body; job: (t: number) => Job; tank?: boolean };

/** grip → tip length of each tool, in scene units */
const LEN: Record<Tool, number> = { torch: 0.56, gel: 0.62, sprayer: 1.5, drill: 0.55 };

/** roughly where his chest is: the tools point back towards it */
function chest(b: Body, out: THREE.Vector3) {
  const c = b.crouch ?? 0;
  const lean = (b.lean ?? 0) + 0.42 * c;
  const hip = 0.05 + 0.45 * Math.cos(1.25 * c) + 0.43 * Math.cos(1.05 * c);
  const up = 0.08 + 0.3 * Math.cos(lean);
  const fwd = 0.08 + 0.3 * Math.sin(lean);
  return out.set(b.x + Math.sin(b.face) * fwd * S, (hip + up) * S, b.z + Math.cos(b.face) * fwd * S);
}

export default function Crew({ clockRef, members }: { clockRef: Clock; members: Member[] }) {
  return (
    <>
      {members.map((m, i) => (
        <Tech key={i} clockRef={clockRef} member={m} />
      ))}
    </>
  );
}

function Tech({ clockRef, member }: { clockRef: Clock; member: Member }) {
  const glow = useMemo(() => radial("rgba(255,255,255,1)"), []);
  const shadow = useMemo(() => radial("rgba(20,25,20,0.55)"), []);
  useEffect(
    () => () => {
      glow.dispose();
      shadow.dispose();
    },
    [glow, shadow]
  );

  const tools = useRef<Partial<Record<Tool, THREE.Group | null>>>({});
  const beam = useRef<THREE.Mesh>(null);
  const beamMat = useRef<THREE.MeshBasicMaterial>(null);
  const mist = useRef<THREE.Sprite>(null);
  const mistMat = useRef<THREE.SpriteMaterial>(null);
  const mistUv = useRef<THREE.SpriteMaterial>(null);
  const bit = useRef<THREE.Mesh>(null);
  const blob = useRef<THREE.Mesh>(null);
  const foot = useRef<THREE.Mesh>(null);
  const v = useRef<{ h: THREE.Vector3; d: THREE.Vector3; tip: THREE.Vector3; grip: THREE.Vector3; mid: THREE.Vector3; down: THREE.Vector3 } | null>(null);

  // the worker's body is in metres inside a group scaled up to the room
  const body = useMemo(() => (t: number): Body => {
    const b = member.body(t);
    return { ...b, x: b.x / S, z: b.z / S };
  }, [member]);

  // place the tool for this frame: tip on the target, handle back towards his chest
  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!v.current) v.current = { h: new THREE.Vector3(), d: new THREE.Vector3(), tip: new THREE.Vector3(), grip: new THREE.Vector3(), mid: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0) };
    const w = v.current;
    const job = member.job(t);
    const b = member.body(t);
    if (foot.current) foot.current.position.set(b.x, 0.006, b.z);
    (Object.keys(tools.current) as Tool[]).forEach((k) => {
      const g = tools.current[k];
      if (g) g.visible = !!job && job.tool === k;
    });
    if (beam.current) beam.current.visible = false;
    if (mist.current) mist.current.visible = false;
    if (mistUv.current) mistUv.current.opacity = 0;
    if (!job) return;
    const g = tools.current[job.tool];
    if (!g) return;

    chest(b, w.h);
    w.tip.set(...job.at);
    const L = LEN[job.tool];
    if (job.tool === "torch") {
      // held out in front at chest height, angled at the spot, shining on it
      const target = w.mid.copy(w.tip);
      w.d.set(target.x - w.h.x, 0, target.z - w.h.z);
      const flat = w.d.length();
      if (flat > 0.001) w.d.divideScalar(flat);
      // arm out in front at shoulder height; the torch then tilts down (or up) to the spot
      w.grip.copy(w.h).addScaledVector(w.d, Math.min(1.0, Math.max(0.35, flat - 0.55)));
      w.grip.y += 0.12;
      w.d.subVectors(target, w.grip);
      const dist = w.d.length();
      w.d.normalize();
      w.tip.copy(w.grip).addScaledVector(w.d, L);
      if (beam.current && beamMat.current) {
        const len = Math.max(0.05, dist - L);
        beam.current.visible = job.on > 0.02;
        beam.current.scale.set(1 + len * 0.15, len, 1 + len * 0.15);
        beam.current.position.set(0, -L - len / 2, 0);
        beamMat.current.opacity = 0.3 * job.on;
      }
    } else {
      w.d.subVectors(w.tip, w.h).normalize();
      w.grip.copy(w.tip).addScaledVector(w.d, -L);
    }
    g.position.copy(w.grip);
    g.quaternion.setFromUnitVectors(w.down, w.d);
    g.updateMatrixWorld(true);

    if (job.tool === "sprayer" && mist.current && mistMat.current && mistUv.current) {
      const s = 0.34 + 0.08 * Math.sin(e * 23);
      mist.current.visible = job.on > 0.02;
      mist.current.scale.set(s, s, s);
      mistMat.current.opacity = job.on * (0.55 + 0.15 * Math.sin(e * 31));
      mistUv.current.opacity = job.on * 0.8;
    }
    if (bit.current) bit.current.rotation.y = job.tool === "drill" ? e * 40 * job.on : 0;
    if (blob.current) blob.current.scale.setScalar(0.6 + (job.tool === "gel" ? job.on : 0) * (0.5 + 0.3 * Math.sin(e * 14)));
  });

  // hands: right on the handle; left steadies the tool further down (one-handed for the torch)
  const grips = useMemo(() => {
    const a = new THREE.Vector3();
    const c = new THREE.Vector3();
    return (t: number) => {
      const job = member.job(t);
      if (!job) return {};
      const g = tools.current[job.tool];
      if (!g || !g.visible) return {};
      g.updateMatrixWorld(true);
      const r = a.set(0, -0.06, 0).applyMatrix4(g.matrixWorld);
      if (job.tool === "torch") return { r };
      const l = c.set(0, -LEN[job.tool] * (job.tool === "sprayer" ? 0.32 : 0.45), 0).applyMatrix4(g.matrixWorld);
      return { r, l };
    };
  }, [member]);

  const tool = (k: Tool, children: ReactNode) => (
    <group
      ref={(gr) => {
        tools.current[k] = gr;
      }}
      visible={false}
    >
      {children}
    </group>
  );

  return (
    <>
      <OnLayer layer={NORMAL_ONLY}>
        <mesh ref={foot} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.1, 0.8]} />
          <meshBasicMaterial map={shadow} transparent depthWrite={false} opacity={0.6} />
        </mesh>
      </OnLayer>

      <group scale={S}>
        <Worker clockRef={clockRef} body={body} grips={grips} outfit="pest" tank={member.tank} />
      </group>

      {/* UV torch — shines from its lens onto the spot */}
      {tool(
        "torch",
        <>
          <mesh position={[0, -0.28, 0]}>
            <cylinderGeometry args={[0.05, 0.04, 0.56, 12]} />
            <meshStandardMaterial color="#1b1f1e" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, -0.56, 0]}>
            <cylinderGeometry args={[0.058, 0.058, 0.014, 14]} />
            <meshBasicMaterial color="#c9a8ff" toneMapped={false} />
          </mesh>
          <OnLayer layer={UV_LAYER}>
            <mesh position={[0, -0.57, 0]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <meshBasicMaterial map={glow} color="#c9a8ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </OnLayer>
          <OnLayer layer={NORMAL_ONLY}>
            <mesh ref={beam} visible={false}>
              <cylinderGeometry args={[0.05, 0.22, 1, 20, 1, true]} />
              <meshBasicMaterial ref={beamMat} color="#b996ff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
            </mesh>
          </OnLayer>
        </>
      )}

      {/* gel bait gun with a long nozzle — its tip is where the gel goes */}
      {tool(
        "gel",
        <>
          <mesh position={[0, -0.12, 0]}>
            <boxGeometry args={[0.08, 0.24, 0.1]} />
            <meshStandardMaterial color="#d9dedb" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.1, 0.07]} rotation-x={0.3}>
            <boxGeometry args={[0.035, 0.14, 0.04]} />
            <meshStandardMaterial color="#2d3436" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.43, 0]}>
            <cylinderGeometry args={[0.011, 0.02, 0.38, 8]} />
            <meshStandardMaterial color="#e8e2d0" roughness={0.4} />
          </mesh>
          <mesh ref={blob} position={[0, -0.62, 0]}>
            <sphereGeometry args={[0.022, 8, 6]} />
            <meshStandardMaterial color="#c88a2e" roughness={0.2} />
          </mesh>
        </>
      )}

      {/* sprayer wand — its nozzle lays the barrier */}
      {tool(
        "sprayer",
        <>
          <mesh position={[0, -0.07, 0]}>
            <boxGeometry args={[0.06, 0.14, 0.07]} />
            <meshStandardMaterial color="#1b1f1e" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.75, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 1.4, 8]} />
            <meshStandardMaterial color="#9aa6a2" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -1.47, 0]}>
            <coneGeometry args={[0.032, 0.07, 8]} />
            <meshStandardMaterial color="#d23b2f" roughness={0.5} />
          </mesh>
          <OnLayer layer={NORMAL_ONLY}>
            <sprite ref={mist} position={[0, -1.58, 0]} visible={false}>
              <spriteMaterial ref={mistMat} map={glow} color="#e7efe9" transparent opacity={0} depthWrite={false} />
            </sprite>
          </OnLayer>
          <OnLayer layer={UV_LAYER}>
            <sprite position={[0, -1.58, 0]} scale={0.4}>
              <spriteMaterial ref={mistUv} map={glow} color="#8ff3ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          </OnLayer>
        </>
      )}

      {/* drill machine — the bit's tip is on the hole */}
      {tool(
        "drill",
        <>
          <mesh position={[0, -0.05, 0.06]} rotation-x={-0.3}>
            <boxGeometry args={[0.07, 0.16, 0.08]} />
            <meshStandardMaterial color="#1b1f1e" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.11, 0.24, 0.13]} />
            <meshStandardMaterial color="#2f7fd8" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.36, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.05, 12]} />
            <meshStandardMaterial color="#1b1f1e" roughness={0.4} />
          </mesh>
          <mesh ref={bit} position={[0, -0.46, 0]}>
            <cylinderGeometry args={[0.009, 0.006, 0.18, 6]} />
            <meshStandardMaterial color="#c9ccce" metalness={0.8} roughness={0.25} />
          </mesh>
        </>
      )}
    </>
  );
}

function OnLayer({ layer, children }: { layer: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useLayer(g, layer);
  return <group ref={g}>{children}</group>;
}

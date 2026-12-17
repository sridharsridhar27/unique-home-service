"use client";

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clamp01, lerp, smooth, type Clock } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { radial } from "./parts";
import { Boot, Hand, Head, Torso } from "../construction/Worker";

/*
 * A pest-control technician in uniform (cap, mask, gloves), built from simple shapes and posed by a keyframe track,
 * so the work on screen is done by a person: walking in, inspecting with a UV torch, crouching at a hiding spot,
 * applying gel, spraying a barrier or drilling — then a thumbs-up and out. Like everything else on the pest page the
 * pose is a pure function of the clock, so dragging the handle plays it forwards and backwards.
 */

export type Tool = "none" | "torch" | "gel" | "sprayer" | "drill";
/** arm: [raise forward, swing out sideways, elbow bend] in radians */
type Arm = [number, number, number];
export type Key = {
  t: number;
  x?: number;
  z?: number;
  /** facing angle: 0 looks at the camera (+z), π faces the back wall */
  face?: number;
  crouch?: number;
  lean?: number;
  look?: number;
  armR?: Arm;
  armL?: Arm;
  tool?: Tool;
  /** tool effect 0 → 1 (torch beam, gel pump, spray mist, drill spin) */
  on?: number;
  /** left-hand thumbs-up 0 → 1 */
  thumb?: number;
};
type Full = Required<Key>;

const DEFAULT: Full = { t: 0, x: 0, z: 0, face: 0, crouch: 0, lean: 0, look: 0, armR: [0.05, 0.08, 0.15], armL: [0.05, 0.08, 0.15], tool: "none", on: 0, thumb: 0 };
export const ARM_DOWN: Arm = [0.05, 0.08, 0.15];

/* proportions (scene units — a kitchen counter is 1.85 high) */
const FOOT = 0.08;
const THIGH = 0.82;
const SHIN = 0.78;
const UPPER = 0.56;
const FORE = 0.5;

const UNIFORM = "#2b4a6f";
const UNIFORM_DARK = "#1f3754";
const SKIN = "#a8714a";
const GLOVE = "#2d3436";
const TAPE = "#e9e4cf";

/** fills each key with the values carried over from the keys before it */
function fill(keys: Key[]): Full[] {
  const out: Full[] = [];
  let prev: Full = { ...DEFAULT };
  for (const k of keys) {
    prev = { ...prev, ...k } as Full;
    out.push(prev);
  }
  return out;
}
const angle = (a: number, b: number, u: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * u;
};
const arm = (a: Arm, b: Arm, u: number): Arm => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/** the pose at time t: positions move at a steady pace (so the walk looks right), everything else eases */
function sample(track: Full[], t: number) {
  let i = 0;
  while (i < track.length - 1 && t >= track[i + 1].t) i++;
  const a = track[i];
  const b = track[Math.min(i + 1, track.length - 1)];
  const lin = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 0;
  const u = smooth(lin);
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const moving = dist > 0.08 && lin > 0 && lin < 1;
  return {
    x: lerp(a.x, b.x, lin),
    z: lerp(a.z, b.z, lin),
    face: angle(a.face, b.face, moving ? Math.min(1, lin * 4) : u),
    crouch: lerp(a.crouch, b.crouch, u),
    lean: lerp(a.lean, b.lean, u),
    look: lerp(a.look, b.look, u),
    armR: arm(a.armR, b.armR, u),
    armL: arm(a.armL, b.armL, u),
    tool: lin < 0.5 ? a.tool : b.tool,
    on: lerp(a.on, b.on, u),
    thumb: lerp(a.thumb, b.thumb, u),
    // how much of a walking stride to show: full in the middle of a move, easing in and out
    walk: moving ? Math.min(1, lin * 5, (1 - lin) * 5) : 0,
  };
}

export default function Technician({ track, clockRef, tank = false }: { track: Key[]; clockRef: Clock; tank?: boolean }) {
  const keys = useMemo(() => fill(track), [track]);
  const shadowTex = useMemo(() => radial("rgba(20,25,20,0.55)"), []);
  const glowTex = useMemo(() => radial("rgba(255,255,255,1)"), []);
  useEffect(
    () => () => {
      shadowTex.dispose();
      glowTex.dispose();
    },
    [shadowTex, glowTex]
  );

  const root = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const thigh = useRef<(THREE.Group | null)[]>([]);
  const knee = useRef<(THREE.Group | null)[]>([]);
  const shoulder = useRef<(THREE.Group | null)[]>([]);
  const elbow = useRef<(THREE.Group | null)[]>([]);
  const tools = useRef<Partial<Record<Tool, THREE.Group | null>>>({});
  const thumbUp = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const beamMat = useRef<THREE.MeshBasicMaterial>(null);
  const mist = useRef<THREE.Sprite>(null);
  const mistMat = useRef<THREE.SpriteMaterial>(null);
  const mistUv = useRef<THREE.SpriteMaterial>(null);
  const bit = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const gelTip = useRef<THREE.Mesh>(null);

  const normalOnly = useRef<THREE.Group>(null);
  const uvOnly = useRef<THREE.Group>(null);
  useLayer(normalOnly, NORMAL_ONLY);
  useLayer(uvOnly, UV_LAYER);

  useFrame(({ clock }) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    const p = sample(keys, t);
    const r = root.current;
    if (!r) return;
    r.position.set(p.x, 0, p.z);
    r.rotation.y = p.face;

    // legs: a walking stride, blended with a squat
    const ph = t * 9;
    const sw = 0.42 * p.walk;
    let lowest = 0;
    [0, 1].forEach((i) => {
      const s = i === 0 ? 1 : -1;
      const a1 = s * Math.sin(ph) * sw - 1.25 * p.crouch;
      const a2 = Math.max(0, Math.sin(ph * 1 + (i ? Math.PI : 0) - 0.9)) * 0.75 * p.walk + 2.3 * p.crouch;
      const g = thigh.current[i];
      const k = knee.current[i];
      if (g) g.rotation.x = a1;
      if (k) k.rotation.x = a2;
      lowest = Math.max(lowest, THIGH * Math.cos(a1) + SHIN * Math.cos(a1 + a2));
    });
    if (hips.current) hips.current.position.y = FOOT + lowest + Math.abs(Math.sin(ph)) * 0.025 * p.walk;
    if (spine.current) spine.current.rotation.x = p.lean + 0.38 * p.crouch + 0.05 * p.walk;
    if (head.current) {
      head.current.rotation.y = p.look;
      head.current.rotation.x = 0.15 * p.crouch - 0.1 * p.lean;
    }

    // arms: right holds the tool; arms swing a little while walking
    const swing = Math.sin(ph) * 0.35 * p.walk;
    const arms = [p.armR, p.armL];
    [0, 1].forEach((i) => {
      const [raise, out, bend] = arms[i];
      const s = i === 0 ? -1 : 1; // right arm is on the character's -x side
      const sh = shoulder.current[i];
      const el = elbow.current[i];
      let jitter = 0;
      if (i === 0 && p.tool === "drill") jitter = Math.sin(e * 70) * 0.015 * p.on;
      if (i === 0 && p.tool === "gel") jitter = Math.sin(e * 12) * 0.05 * p.on;
      if (sh) {
        sh.rotation.x = -(raise + (i === 0 ? swing : -swing) * (raise < 0.4 ? 1 : 0)) + jitter;
        sh.rotation.z = s * out;
      }
      if (el) el.rotation.x = -bend - jitter * 2;
    });

    // tools
    (Object.keys(tools.current) as Tool[]).forEach((k) => {
      const g = tools.current[k];
      if (g) g.visible = k === p.tool;
    });
    if (thumbUp.current) thumbUp.current.scale.setScalar(Math.max(0.001, p.thumb));
    if (beam.current) beam.current.visible = p.tool === "torch" && p.on > 0.02;
    if (beamMat.current) beamMat.current.opacity = 0.22 * p.on;
    const spraying = p.tool === "sprayer" ? p.on : 0;
    if (mist.current) {
      const s = 0.35 + 0.08 * Math.sin(e * 23);
      mist.current.scale.set(s, s, s);
      mist.current.visible = spraying > 0.02;
    }
    if (mistMat.current) mistMat.current.opacity = spraying * (0.5 + 0.15 * Math.sin(e * 31));
    if (mistUv.current) mistUv.current.opacity = spraying * 0.8;
    if (bit.current) bit.current.rotation.y = p.tool === "drill" ? e * 40 * p.on : 0;
    if (gelTip.current) gelTip.current.scale.setScalar(0.6 + 0.6 * (p.tool === "gel" ? p.on : 0) * (0.6 + 0.4 * Math.sin(e * 12)));
    if (shadow.current) shadow.current.scale.set(1 + p.crouch * 0.4, 1 + p.crouch * 0.4, 1);
  });

  const limb = (r: number, len: number, color: string) => (
    <mesh position={[0, -len / 2, 0]}>
      <capsuleGeometry args={[r, Math.max(0.01, len - r * 2), 4, 10]} />
      <meshStandardMaterial color={color} roughness={0.75} />
    </mesh>
  );
  const tape = (y: number, r: number) => (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[r, r, 0.045, 12, 1, true]} />
      <meshStandardMaterial color={TAPE} roughness={0.4} side={THREE.DoubleSide} />
    </mesh>
  );

  return (
    <group ref={root}>
      {/* soft shadow under the feet (normal view only) */}
      <group ref={normalOnly}>
        <mesh ref={shadow} rotation-x={-Math.PI / 2} position={[0, 0.006, 0]}>
          <planeGeometry args={[1.1, 0.8]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.7} />
        </mesh>
      </group>

      <group ref={hips}>
        {/* pelvis + belt */}
        <mesh position={[0, 0.06, 0]} scale={[1, 0.7, 0.75]}>
          <sphereGeometry args={[0.24, 16, 10]} />
          <meshStandardMaterial color={UNIFORM_DARK} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.07, 18]} />
          <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
        </mesh>

        {/* legs */}
        {[0, 1].map((i) => (
          <group
            key={i}
            ref={(g) => {
              thigh.current[i] = g;
            }}
            position={[i === 0 ? -0.13 : 0.13, 0, 0]}
          >
            {limb(0.115, THIGH, UNIFORM)}
            <group
              ref={(g) => {
                knee.current[i] = g;
              }}
              position={[0, -THIGH, 0]}
            >
              {limb(0.095, SHIN, UNIFORM)}
              {tape(-SHIN * 0.55, 0.1)}
              {/* boot */}
              <group position={[0, -SHIN + 0.005, 0]} scale={1.55}>
                <Boot y={0} />
              </group>
            </group>
          </group>
        ))}

        {/* torso, head and arms lean together */}
        <group ref={spine} position={[0, 0.18, 0]}>
          {/* shaped torso (the same body as the site workers, at this scene's scale) */}
          <group position={[0, -0.02, 0]} scale={2}>
            <Torso color={UNIFORM} />
          </group>
          {/* collar + chest pocket + reflective band */}
          <mesh position={[0, 0.86, 0]}>
            <cylinderGeometry args={[0.13, 0.17, 0.08, 16]} />
            <meshStandardMaterial color="#8dbf9f" roughness={0.7} />
          </mesh>
          <mesh position={[0.12, 0.6, 0.212]}>
            <boxGeometry args={[0.13, 0.12, 0.02]} />
            <meshStandardMaterial color="#8dbf9f" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.3, 0]} scale={[1, 1, 0.64]}>
            <cylinderGeometry args={[0.3, 0.3, 0.05, 24, 1, true]} />
            <meshStandardMaterial color={TAPE} roughness={0.4} side={THREE.DoubleSide} />
          </mesh>

          {/* backpack sprayer tank */}
          {tank && (
            <group position={[0, 0.5, -0.3]}>
              <mesh>
                <cylinderGeometry args={[0.18, 0.2, 0.62, 18]} />
                <meshStandardMaterial color="#f2c230" roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.07, 14]} />
                <meshStandardMaterial color="#d23b2f" roughness={0.5} />
              </mesh>
              <mesh position={[0.17, -0.1, 0.08]} rotation-z={0.3}>
                <boxGeometry args={[0.03, 0.4, 0.04]} />
                <meshStandardMaterial color="#1b1f1e" />
              </mesh>
            </group>
          )}

          {/* neck + head: face, cap and protective mask */}
          <mesh position={[0, 0.96, 0.01]}>
            <cylinderGeometry args={[0.085, 0.095, 0.14, 14]} />
            <meshStandardMaterial color={SKIN} roughness={0.65} />
          </mesh>
          <group ref={head} position={[0, 1.02, 0.02]}>
            <group scale={2}>
              <Head outfit="pest" hat="#173d32" />
            </group>
          </group>

          {/* arms: [0] right (holds the tool), [1] left */}
          {[0, 1].map((i) => (
            <group
              key={i}
              ref={(g) => {
                shoulder.current[i] = g;
              }}
              position={[i === 0 ? -0.35 : 0.35, 0.8, 0]}
            >
              <mesh>
                <sphereGeometry args={[0.1, 12, 8]} />
                <meshStandardMaterial color={UNIFORM} roughness={0.75} />
              </mesh>
              {limb(0.09, UPPER, UNIFORM)}
              {tape(-UPPER * 0.55, 0.095)}
              <group
                ref={(g) => {
                  elbow.current[i] = g;
                }}
                position={[0, -UPPER, 0]}
              >
                {limb(0.075, FORE, UNIFORM)}
                {/* gloved hand */}
                <group position={[0, -FORE - 0.04, 0]}>
                  <group position={[0, 0.04, 0]} scale={1.9}>
                    <Hand color={GLOVE} side={i === 0 ? -1 : 1} />
                  </group>
                  {i === 1 && (
                    <mesh ref={thumbUp} position={[0, 0.02, 0.08]} rotation-x={-1.3}>
                      <capsuleGeometry args={[0.025, 0.07, 4, 8]} />
                      <meshStandardMaterial color={GLOVE} roughness={0.5} />
                    </mesh>
                  )}
                  {i === 0 && (
                    <>
                      {/* UV torch */}
                      <group
                        ref={(g) => {
                          tools.current.torch = g;
                        }}
                      >
                        <mesh position={[0, -0.12, 0]}>
                          <cylinderGeometry args={[0.04, 0.032, 0.26, 12]} />
                          <meshStandardMaterial color="#1b1f1e" roughness={0.4} metalness={0.4} />
                        </mesh>
                        <mesh position={[0, -0.255, 0]}>
                          <cylinderGeometry args={[0.042, 0.042, 0.01, 12]} />
                          <meshBasicMaterial color="#c9a8ff" toneMapped={false} />
                        </mesh>
                        <group ref={uvOnly}>
                          <mesh position={[0, -0.27, 0]}>
                            <sphereGeometry args={[0.06, 10, 8]} />
                            <meshBasicMaterial map={glowTex} color="#c9a8ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
                          </mesh>
                        </group>
                        <OnLayer layer={NORMAL_ONLY}>
                          <mesh ref={beam} position={[0, -0.26 - 0.9, 0]} visible={false}>
                            <coneGeometry args={[0.34, 1.8, 20, 1, true]} />
                            <meshBasicMaterial ref={beamMat} color="#b996ff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
                          </mesh>
                        </OnLayer>
                      </group>
                      {/* gel bait gun with a long nozzle */}
                      <group
                        ref={(g) => {
                          tools.current.gel = g;
                        }}
                        visible={false}
                      >
                        <mesh position={[0, -0.08, 0.02]}>
                          <boxGeometry args={[0.07, 0.2, 0.09]} />
                          <meshStandardMaterial color="#d9dedb" roughness={0.4} />
                        </mesh>
                        <mesh position={[0, -0.33, 0.02]}>
                          <cylinderGeometry args={[0.012, 0.02, 0.32, 8]} />
                          <meshStandardMaterial color="#e8e2d0" roughness={0.4} />
                        </mesh>
                        <mesh ref={gelTip} position={[0, -0.5, 0.02]}>
                          <sphereGeometry args={[0.02, 8, 6]} />
                          <meshStandardMaterial color="#c88a2e" roughness={0.2} />
                        </mesh>
                      </group>
                      {/* sprayer wand */}
                      <group
                        ref={(g) => {
                          tools.current.sprayer = g;
                        }}
                        visible={false}
                      >
                        <mesh position={[0, -0.06, 0]}>
                          <boxGeometry args={[0.05, 0.12, 0.06]} />
                          <meshStandardMaterial color="#1b1f1e" roughness={0.5} />
                        </mesh>
                        {/* the wand angles down from the grip, towards the base of the wall */}
                        <group rotation-x={0.55}>
                          <mesh position={[0, -0.8, 0]}>
                            <cylinderGeometry args={[0.013, 0.013, 1.5, 8]} />
                            <meshStandardMaterial color="#9aa6a2" metalness={0.7} roughness={0.3} />
                          </mesh>
                          <mesh position={[0, -1.58, 0]}>
                            <coneGeometry args={[0.03, 0.06, 8]} />
                            <meshStandardMaterial color="#d23b2f" roughness={0.5} />
                          </mesh>
                        <OnLayer layer={NORMAL_ONLY}>
                          <sprite ref={mist} position={[0, -1.72, 0]} visible={false}>
                            <spriteMaterial ref={mistMat} map={glowTex} color="#e7efe9" transparent opacity={0} depthWrite={false} />
                          </sprite>
                        </OnLayer>
                        <SpriteUv at={-1.72} tex={glowTex} mat={mistUv} />
                        </group>
                      </group>
                      {/* drill machine */}
                      <group
                        ref={(g) => {
                          tools.current.drill = g;
                        }}
                        visible={false}
                      >
                        <mesh position={[0, -0.06, 0.02]}>
                          <boxGeometry args={[0.08, 0.14, 0.1]} />
                          <meshStandardMaterial color="#1b1f1e" roughness={0.5} />
                        </mesh>
                        <mesh position={[0, -0.2, 0.0]} rotation-x={0}>
                          <boxGeometry args={[0.1, 0.18, 0.12]} />
                          <meshStandardMaterial color="#2f7fd8" roughness={0.45} />
                        </mesh>
                        <mesh ref={bit} position={[0, -0.38, 0]}>
                          <cylinderGeometry args={[0.008, 0.008, 0.2, 6]} />
                          <meshStandardMaterial color="#c9ccce" metalness={0.8} roughness={0.25} />
                        </mesh>
                      </group>
                    </>
                  )}
                </group>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/** puts its children on one render layer (normal view only, or UV view only) */
function OnLayer({ layer, children }: { layer: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useLayer(g, layer);
  return <group ref={g}>{children}</group>;
}

/** the spray mist as seen under UV (glows cyan) */
function SpriteUv({ at, tex, mat }: { at: number; tex: THREE.Texture; mat: RefObject<THREE.SpriteMaterial | null> }) {
  return (
    <OnLayer layer={UV_LAYER}>
      <sprite position={[0, at, 0]} scale={0.4}>
        <spriteMaterial ref={mat} map={tex} color="#8ff3ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </OnLayer>
  );
}

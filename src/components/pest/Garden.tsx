"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STEP, lerp, span, smooth, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { Blob, Box, radial, seeded, tiles } from "./parts";

/*
 * Snake rescue — the courtyard in front of a home. A snake lies camouflaged in the garden bed beside the bricks;
 * under the lens it glows, with its shed skin and tracks. It's lifted out with a snake hook into a ventilated rescue
 * box, and the box is carried away to be released far from homes. The snake is never hurt.
 */

/** pins: the snake, its shed skin by the door, its tracks across the courtyard */
export const SNAKE_SPOTS: V3[] = [
  [-2.3, 0.32, -1.5],
  [1.0, 0.08, -1.25],
  [-0.25, 0.04, -0.72],
];

const SNAKE_AT: V3 = [-2.35, 0.15, -1.5];
const BOX_AT: V3 = [-0.75, 0, -0.85];
const LEN = 1.6;

/** rescue timeline */
const R0 = STEP * 2 + 0.15; // hook comes down
const LIFT = [R0 + 0.35, R0 + 0.95] as const;
const CARRY = [R0 + 0.95, R0 + 1.75] as const;
const DROP = [R0 + 1.75, R0 + 2.15] as const;
const LID = [R0 + 2.15, R0 + 2.4] as const;
const AWAY = [STEP * 3 + 0.6, STEP * 3 + 1.8] as const; // the box leaves to be released

const BED = { x0: -3.9, x1: -0.35, z0: -2, z1: -1.15, h: 0.12 };

function Room() {
  const floorTex = useMemo(() => {
    const t = tiles("#ddd6c8", "#c4bba9", 2);
    t.repeat.set(5, 3.5);
    return t;
  }, []);
  const shadowTex = useMemo(() => radial("rgba(30,25,15,0.55)"), []);
  useEffect(
    () => () => {
      floorTex.dispose();
      shadowTex.dispose();
    },
    [floorTex, shadowTex]
  );
  const shadows = useRef<THREE.Group>(null);
  useLayer(shadows, NORMAL_ONLY);

  // dry leaves on the garden bed (the snake's camouflage)
  const leaves = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = leaves.current;
    if (!m) return;
    const rnd = seeded(3);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const tones = ["#7a6238", "#8c7342", "#5e4c2c", "#6f7a3c"];
    for (let i = 0; i < 160; i++) {
      o.position.set(lerp(BED.x0 + 0.1, BED.x1 - 0.05, rnd()), BED.h + 0.004, lerp(BED.z0 + 0.05, BED.z1 - 0.03, rnd()));
      o.rotation.set(-Math.PI / 2, 0, rnd() * Math.PI * 2);
      o.scale.set(0.6 + rnd() * 0.7, 0.35 + rnd() * 0.3, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(tones[i % tones.length]));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.9} />
      </mesh>
      {/* house front */}
      <mesh position={[0, 3.2, -2]}>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#efe6d4" roughness={1} />
      </mesh>
      <Box at={[0, 0.1, -1.98]} size={[18, 0.2, 0.04]} color="#cdbfa5" />

      {/* garden bed with soil, leaves, plants and stacked bricks */}
      <Box at={[(BED.x0 + BED.x1) / 2, BED.h / 2, (BED.z0 + BED.z1) / 2]} size={[BED.x1 - BED.x0, BED.h, BED.z1 - BED.z0]} color="#5a4632" rough={1} />
      <Box at={[(BED.x0 + BED.x1) / 2, 0.08, BED.z1]} size={[BED.x1 - BED.x0 + 0.06, 0.16, 0.06]} color="#a39580" />
      <Box at={[BED.x1, 0.08, (BED.z0 + BED.z1) / 2]} size={[0.06, 0.16, BED.z1 - BED.z0]} color="#a39580" />
      <instancedMesh ref={leaves} args={[undefined, undefined, 160]}>
        <circleGeometry args={[0.05, 6]} />
        <meshStandardMaterial roughness={1} side={THREE.DoubleSide} />
      </instancedMesh>
      {[
        [-3.3, -1.6, 0.42],
        [-2.65, -1.75, 0.3],
        [-0.8, -1.7, 0.36],
      ].map(([x, z, r], i) => (
        <group key={i} position={[x, BED.h, z]}>
          <mesh position={[0, r * 1.1, 0]}>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={i % 2 ? "#5f9a72" : "#4f8a68"} flatShading />
          </mesh>
          <mesh position={[0, r * 0.4, 0]}>
            <cylinderGeometry args={[0.03, 0.04, r * 0.8, 6]} />
            <meshStandardMaterial color="#6b4f2c" />
          </mesh>
        </group>
      ))}
      {/* bricks */}
      {[
        [-1.35, 0, 0],
        [-1.35, 1, 0.12],
        [-1.35, 2, -0.05],
        [-1.08, 0, 0.05],
        [-1.12, 1, -0.1],
      ].map(([x, row, dz], i) => (
        <Box key={i} at={[x + (row % 2) * 0.06, BED.h + 0.06 + row * 0.12, -1.62 + dz]} size={[0.25, 0.11, 0.5]} color={i % 2 ? "#b45f3f" : "#a8553a"} rough={0.95} />
      ))}

      {/* windows on the house front */}
      {[-2.3, 3.6].map((x) => (
        <group key={x} position={[x, 2.05, -1.97]}>
          <Box at={[0, 0, 0]} size={[1.3, 1.2, 0.05]} color="#ffffff" />
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[1.14, 1.04]} />
            <meshStandardMaterial color="#c9ddd5" roughness={0.2} />
          </mesh>
          <Box at={[0, 0, 0.04]} size={[0.035, 1.04, 0.02]} color="#ffffff" />
          <Box at={[0, -0.66, 0.08]} size={[1.45, 0.06, 0.16]} color="#e6d8be" />
        </group>
      ))}

      {/* door, step, mat, shoe rack with slippers */}
      <Box at={[1.75, 1.3, -1.97]} size={[1.3, 2.6, 0.06]} color="#ffffff" />
      <Box at={[1.75, 1.25, -1.94]} size={[1.1, 2.45, 0.04]} color="#173d32" rough={0.5} />
      <Box at={[1.75, 1.25, -1.915]} size={[0.8, 1.9, 0.01]} color="#1f4a3d" rough={0.5} />
      <mesh position={[2.15, 1.2, -1.9]}>
        <sphereGeometry args={[0.04, 12, 8]} />
        <meshStandardMaterial color="#d8c08a" metalness={0.6} roughness={0.3} />
      </mesh>
      <Box at={[1.75, 0.06, -1.7]} size={[1.6, 0.12, 0.5]} color="#cbbfa8" />
      <Box at={[1.75, 0.125, -1.6]} size={[0.9, 0.01, 0.36]} color="#8dbf9f" rough={1} />
      <group position={[0.75, 0, -1.72]}>
        <Box at={[0, 0.3, 0]} size={[0.62, 0.6, 0.34]} color="#b07a4c" rough={0.6} />
        <Box at={[0, 0.31, 0.15]} size={[0.56, 0.02, 0.04]} color="#8a5a36" />
        {[-0.14, 0.14].map((x, i) => (
          <Box key={x} at={[x, 0.63, 0]} size={[0.12, 0.04, 0.26]} color={i ? "#c94c3c" : "#3d6fa0"} />
        ))}
      </group>

      {/* potted plants by the door */}
      <group position={[3.15, 0, -1.6]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.26, 0.2, 0.5, 20]} />
          <meshStandardMaterial color="#c97a52" />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <icosahedronGeometry args={[0.36, 1]} />
          <meshStandardMaterial color="#4f8a68" flatShading />
        </mesh>
      </group>

      <group ref={shadows}>
        <Blob at={[0.75, 0.004, -1.45]} size={[0.9, 0.4]} tex={shadowTex} />
        <Blob at={[3.15, 0.004, -1.5]} size={[0.8, 0.6]} tex={shadowTex} />
      </group>
    </group>
  );
}

/* ── the snake: a smooth body rebuilt every frame along its spine, with a rat-snake scale pattern ── */
const RINGS = 72;
const SEG = 14;

/** olive-brown on the front half, dark crossbands towards the tail, pale belly, fine scales */
function snakeSkin() {
  const W = 1024;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  // around the body (v): back on top (v ≈ 0.25), belly underneath (v ≈ 0.75)
  const around = g.createLinearGradient(0, 0, 0, H);
  around.addColorStop(0, "#7d7440");
  around.addColorStop(0.25, "#5f5a2e");
  around.addColorStop(0.45, "#8a7d45");
  around.addColorStop(0.6, "#cfc493");
  around.addColorStop(0.75, "#e2d9aa");
  around.addColorStop(0.9, "#cfc493");
  around.addColorStop(1, "#7d7440");
  g.fillStyle = around;
  g.fillRect(0, 0, W, H);
  // darker towards the tail (u = 0 is the tail)
  const along = g.createLinearGradient(0, 0, W, 0);
  along.addColorStop(0, "rgba(20,18,8,0.55)");
  along.addColorStop(0.5, "rgba(20,18,8,0.15)");
  along.addColorStop(1, "rgba(20,18,8,0)");
  g.fillStyle = along;
  g.fillRect(0, 0, W, H * 0.58);
  // crossbands on the back half
  const rnd = seeded(41);
  for (let x = 10; x < W * 0.62; x += 22 + rnd() * 10) {
    g.fillStyle = `rgba(22,20,10,${0.55 + rnd() * 0.3})`;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 7 + rnd() * 5, 0);
    g.lineTo(x + 10 + rnd() * 6, H * 0.52);
    g.lineTo(x + 2, H * 0.52);
    g.closePath();
    g.fill();
  }
  // scales: a fine diamond net
  g.strokeStyle = "rgba(25,22,10,0.28)";
  g.lineWidth = 1;
  for (let x = -H; x < W; x += 9) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + H * 0.55, H * 0.55);
    g.moveTo(x + H * 0.55, 0);
    g.lineTo(x, H * 0.55);
    g.stroke();
  }
  // belly plates
  g.strokeStyle = "rgba(120,105,60,0.35)";
  for (let x = 0; x < W; x += 6) {
    g.beginPath();
    g.moveTo(x, H * 0.62);
    g.lineTo(x, H * 0.88);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

/** body thickness along its length: thin tail → thick middle → narrower neck */
const radiusAt = (s: number) => {
  const tail = Math.min(1, s / 0.55);
  const neck = s > 0.88 ? 1 - ((s - 0.88) / 0.12) * 0.35 : 1;
  return (0.004 + 0.056 * Math.pow(Math.sin((tail * Math.PI) / 2), 0.8)) * neck;
};

function makeTube() {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(RINGS * (SEG + 1) * 3);
  const uv = new Float32Array(RINGS * (SEG + 1) * 2);
  const idx: number[] = [];
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j <= SEG; j++) {
      const k = i * (SEG + 1) + j;
      uv[k * 2] = i / (RINGS - 1);
      uv[k * 2 + 1] = j / SEG;
      if (i < RINGS - 1 && j < SEG) {
        const a = k;
        const b = k + SEG + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

type SnakeScratch = {
  pts: THREE.Vector3[];
  tan: THREE.Vector3;
  side: THREE.Vector3;
  up: THREE.Vector3;
  prevUp: THREE.Vector3;
  v: THREE.Vector3;
};
const snakeScratch = (): SnakeScratch => ({
  pts: Array.from({ length: RINGS }, () => new THREE.Vector3()),
  tan: new THREE.Vector3(),
  side: new THREE.Vector3(),
  up: new THREE.Vector3(),
  prevUp: new THREE.Vector3(),
  v: new THREE.Vector3(),
});

function Snake({ clockRef, halo }: { clockRef: Clock; halo: THREE.Texture }) {
  const skin = useMemo(() => snakeSkin(), []);
  const tube = useMemo(() => makeTube(), []);
  useEffect(
    () => () => {
      skin.dispose();
      tube.dispose();
    },
    [skin, tube]
  );
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const headGlow = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const shadowWrap = useRef<THREE.Group>(null);
  const uv = useRef<THREE.Group>(null);
  const scratch = useRef<SnakeScratch | null>(null);
  useLayer(uv, UV_LAYER);
  useLayer(shadowWrap, NORMAL_ONLY);

  useFrame(({ clock }) => {
    if (!scratch.current) scratch.current = snakeScratch();
    const { pts, tan, side, up, prevUp, v } = scratch.current;
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    const lift = smooth((t - LIFT[0]) / (LIFT[1] - LIFT[0]));
    const carry = smooth((t - CARRY[0]) / (CARRY[1] - CARRY[0]));
    const drop = smooth((t - DROP[0]) / (DROP[1] - DROP[0]));
    const hx = lerp(SNAKE_AT[0], BOX_AT[0], carry);
    const hz = lerp(SNAKE_AT[2], BOX_AT[2], carry);
    const hy = lerp(SNAKE_AT[1], 1.05, lift) - drop * 0.8;
    // it raises its head now and then, and writhes a little more once it's held
    const raise = Math.pow(Math.max(0, Math.sin(e * 0.7)), 6) * 0.07 * (1 - lift);
    const writhe = 1 + lift * 1.5;

    // ── the spine ──
    for (let i = 0; i < RINGS; i++) {
      const s = i / (RINGS - 1); // 0 tail → 1 head
      const u = (s - 0.5) * LEN;
      // resting: lateral undulation — a wave that travels down the body
      const amp = 0.06 + 0.16 * Math.sin(Math.PI * Math.min(1, s * 1.15));
      const rx = SNAKE_AT[0] + u * 0.78;
      const rz = SNAKE_AT[2] + Math.sin(u * 4.4 - e * 0.7) * amp + Math.sin(u * 1.3 + 0.6) * 0.06;
      const ry = SNAKE_AT[1] + (s > 0.86 ? raise * ((s - 0.86) / 0.14) : 0);
      // held: draped over the hook, both halves hanging and swaying
      const d = Math.abs(s - 0.5);
      const gx = hx + (s - 0.5) * 0.3 + Math.sin(e * 2.2 + s * 5) * 0.035 * writhe;
      const gy = hy - d * 1.15;
      const gz = hz + Math.sin(s * 10 + e * 1.8) * 0.06 * writhe;
      pts[i].set(lerp(rx, gx, lift), lerp(ry, Math.max(0.1, gy), lift), lerp(rz, gz, lift));
    }

    // ── skin the tube round the spine (frames carried ring to ring so it never twists) ──
    const shrink = 1 - span(t, DROP[1] - 0.1, DROP[1] + 0.1);
    const geo = body.current?.geometry;
    if (!geo) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    // resting: the back faces up · held: the back turns to face us, not the pale belly
    prevUp.set(0, 1 - lift * 0.7, lift).normalize();
    for (let i = 0; i < RINGS; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(RINGS - 1, i + 1)];
      tan.subVectors(b, a).normalize();
      side.crossVectors(tan, prevUp);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(side, tan).normalize();
      prevUp.copy(up);
      const s = i / (RINGS - 1);
      const r = radiusAt(s) * shrink;
      const w = r * 1.2;
      const h = r * 0.85;
      for (let j = 0; j <= SEG; j++) {
        const th = (j / SEG) * Math.PI * 2;
        let y = Math.sin(th) * h;
        if (y < 0) y *= 0.5; // flat belly
        v.copy(pts[i])
          .addScaledVector(side, Math.cos(th) * w)
          .addScaledVector(up, y + h * 0.5 * (1 - lift));
        pos.setXYZ(i * (SEG + 1) + j, v.x, v.y, v.z);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    // ── head: follows the neck, tongue flicks every couple of seconds ──
    const last = pts[RINGS - 1];
    v.copy(last).multiplyScalar(2).sub(pts[RINGS - 4]);
    const show = t < DROP[1] + 0.1;
    for (const hd of [head.current, headGlow.current]) {
      if (!hd) continue;
      hd.position.set(last.x, last.y + radiusAt(1) * 0.42 * (1 - lift), last.z);
      hd.lookAt(v.x, v.y + radiusAt(1) * 0.42 * (1 - lift), v.z);
      hd.scale.setScalar(show ? Math.max(0.0001, shrink) : 0.0001);
    }
    if (tongue.current) {
      const f = (e * 0.55) % 1;
      const out = f < 0.18 ? Math.sin((f / 0.18) * Math.PI) : 0;
      tongue.current.scale.set(1, 1, Math.max(0.0001, out));
      tongue.current.rotation.x = Math.sin(e * 40) * 0.25 * out;
    }
    const mid = pts[RINGS >> 1];
    if (haloRef.current) {
      haloRef.current.position.set(mid.x, mid.y + 0.02, mid.z);
      haloRef.current.scale.setScalar(show ? 1 : 0.0001);
    }
    if (shadow.current) {
      shadow.current.position.set(mid.x, 0.13, mid.z);
      shadow.current.scale.setScalar(Math.max(0.0001, 1 - lift));
    }
    if (group.current) group.current.visible = show;
  });

  return (
    <group ref={group}>
      <group ref={shadowWrap}>
        <mesh ref={shadow} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.7, 0.7]} />
          <meshBasicMaterial map={halo} color="#000000" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      </group>
      <mesh ref={body} geometry={tube} frustumCulled={false}>
        <meshStandardMaterial map={skin} roughness={0.42} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <group ref={head}>
        <SnakeHead tongueRef={tongue} />
      </group>
      <group ref={uv}>
        {/* under the lens the scale pattern itself glows */}
        <mesh geometry={tube} frustumCulled={false}>
          <meshBasicMaterial map={skin} color="#b8ffc4" side={THREE.DoubleSide} />
        </mesh>
        <group ref={headGlow}>
          <SnakeHead glow />
        </group>
        <mesh ref={haloRef} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[2.0, 1.3]} />
          <meshBasicMaterial map={halo} color="#4dff86" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
    </group>
  );
}

/** head facing +z: broad at the jaw, tapering to the snout, glossy eyes, forked tongue */
function SnakeHead({ glow, tongueRef }: { glow?: boolean; tongueRef?: RefObject<THREE.Group | null> }) {
  const top = glow ? "#c8ffd2" : "#5d5830";
  const jaw = glow ? "#e6ffe9" : "#d6cc98";
  const mat = (c: string) => (glow ? <meshBasicMaterial color={c} /> : <meshStandardMaterial color={c} roughness={0.4} />);
  return (
    <group>
      <mesh position={[0, 0.006, 0.0]} scale={[0.05, 0.03, 0.06]}>
        <sphereGeometry args={[1, 18, 12]} />
        {mat(top)}
      </mesh>
      <mesh position={[0, 0.002, 0.045]} scale={[0.036, 0.024, 0.05]}>
        <sphereGeometry args={[1, 16, 10]} />
        {mat(top)}
      </mesh>
      <mesh position={[0, -0.01, 0.025]} scale={[0.044, 0.016, 0.065]}>
        <sphereGeometry args={[1, 16, 10]} />
        {mat(jaw)}
      </mesh>
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[sx * 0.031, 0.014, 0.03]}>
          <sphereGeometry args={[0.0095, 12, 8]} />
          {glow ? <meshBasicMaterial color="#0d1a10" /> : <meshStandardMaterial color="#0b0b08" roughness={0.05} metalness={0.3} />}
        </mesh>
      ))}
      {!glow && (
        <group ref={tongueRef} position={[0, -0.006, 0.09]}>
          <mesh position={[0, 0, 0.025]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.0022, 0.0022, 0.05, 5]} />
            <meshStandardMaterial color="#b3263a" />
          </mesh>
          {[1, -1].map((sx) => (
            <mesh key={sx} position={[sx * 0.005, 0, 0.058]} rotation={[Math.PI / 2, 0, sx * -0.45]}>
              <cylinderGeometry args={[0.0014, 0.0018, 0.022, 4]} />
              <meshStandardMaterial color="#b3263a" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

/** the shed skin by the shoe rack and the S-shaped tracks across the courtyard */
function Signs() {
  const skin = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        [0.65, 0.02, -1.3],
        [0.85, 0.02, -1.2],
        [1.05, 0.02, -1.32],
        [1.25, 0.02, -1.22],
        [1.4, 0.02, -1.3],
      ].map((p) => new THREE.Vector3(...(p as V3)))
    );
    return new THREE.TubeGeometry(curve, 40, 0.026, 6, false);
  }, []);
  useEffect(() => () => skin.dispose(), [skin]);
  const tracks = useRef<THREE.InstancedMesh>(null);
  const COUNT = 70;
  useLayoutEffect(() => {
    const m = tracks.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < COUNT; i++) {
      const s = i / (COUNT - 1);
      // from the door side back to the garden bed, curving through the courtyard
      const x = lerp(0.6, -1.0, s);
      const z = -1.15 + Math.sin(s * Math.PI) * 0.55 + Math.sin(s * 22) * 0.07;
      o.position.set(x, 0.006, z);
      o.rotation.set(-Math.PI / 2, 0, s * 3);
      o.scale.set(1, 0.5, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  const faint = useRef<THREE.Group>(null);
  const uv = useRef<THREE.Group>(null);
  useLayer(faint, NORMAL_ONLY);
  useLayer(uv, UV_LAYER);
  return (
    <>
      <group ref={faint}>
        <mesh geometry={skin} scale={[1, 0.45, 1]}>
          <meshBasicMaterial color="#efe8d6" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      </group>
      <group ref={uv}>
        <mesh geometry={skin} scale={[1, 0.5, 1]}>
          <meshBasicMaterial color="#f4fff4" />
        </mesh>
        <instancedMesh ref={tracks} args={[undefined, undefined, COUNT]}>
          <circleGeometry args={[0.03, 8]} />
          <meshBasicMaterial color="#7dff9e" transparent opacity={0.7} depthWrite={false} />
        </instancedMesh>
      </group>
    </>
  );
}

/** the snake hook and the ventilated rescue box */
function Rescue({ clockRef }: { clockRef: Clock }) {
  const hook = useRef<THREE.Group>(null);
  const box = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    const lift = smooth((t - LIFT[0]) / (LIFT[1] - LIFT[0]));
    const carry = smooth((t - CARRY[0]) / (CARRY[1] - CARRY[0]));
    const drop = smooth((t - DROP[0]) / (DROP[1] - DROP[0]));
    const h = hook.current;
    if (h) {
      // comes down from above, lifts, carries, lowers, then rises away
      const enter = span(t, R0, R0 + 0.35);
      const leave = span(t, DROP[1], DROP[1] + 0.5);
      const show = enter > 0 && leave < 1;
      h.visible = show;
      const x = lerp(SNAKE_AT[0], BOX_AT[0], carry);
      const z = lerp(SNAKE_AT[2], BOX_AT[2], carry);
      const y = lerp(2.2, SNAKE_AT[1] + 0.02, enter) + lift * 0.86 - drop * 0.6 + leave * 1.6;
      h.position.set(x, y, z);
    }
    const b = box.current;
    if (b) {
      const pop = span(t, STEP * 2, STEP * 2 + 0.35);
      const away = smooth((t - AWAY[0]) / (AWAY[1] - AWAY[0]));
      b.scale.setScalar(Math.max(0.0001, pop * (1 - span(t, AWAY[1] - 0.3, AWAY[1]))));
      b.position.set(BOX_AT[0] + away * 3.2, 0, BOX_AT[2] + away * 0.9);
    }
    if (lid.current) lid.current.rotation.x = -1.9 * (1 - span(t, LID[0], LID[1]));
  });
  const holes: [number, number][] = [];
  for (let x = -0.2; x <= 0.21; x += 0.1) for (const y of [0.2, 0.3]) holes.push([x, y]);
  return (
    <>
      <group ref={hook} visible={false}>
        {/* rod + hook tip */}
        <mesh position={[0.02, 0.85, 0.05]} rotation-z={0.06}>
          <cylinderGeometry args={[0.012, 0.012, 1.7, 8]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0.07, 0.02, 0.05]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.06, 0.012, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#c9d2cf" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0.06, 1.6, 0.05]} rotation-z={0.06}>
          <cylinderGeometry args={[0.022, 0.022, 0.28, 10]} />
          <meshStandardMaterial color="#173d32" />
        </mesh>
      </group>
      <group ref={box}>
        <Box at={[0, 0.2, 0]} size={[0.62, 0.4, 0.42]} color="#3e7a5c" rough={0.5} />
        {holes.map(([x, y]) => (
          <mesh key={`${x}${y}`} position={[x, y, 0.212]}>
            <circleGeometry args={[0.018, 10]} />
            <meshBasicMaterial color="#173d32" />
          </mesh>
        ))}
        <Box at={[0, 0.405, 0.12]} size={[0.22, 0.03, 0.05]} color="#173d32" />
        {/* lid, hinged at the back */}
        <group ref={lid} position={[0, 0.4, -0.21]}>
          <Box at={[0, 0.015, 0.21]} size={[0.64, 0.03, 0.44]} color="#2f6a4f" rough={0.5} />
        </group>
      </group>
    </>
  );
}

export default function Garden({ clockRef }: { clockRef: Clock }) {
  const halo = useMemo(() => radial("rgba(255,255,255,1)"), []);
  useEffect(() => () => halo.dispose(), [halo]);
  return (
    <>
      <Room />
      <Snake clockRef={clockRef} halo={halo} />
      <Signs />
      <Rescue clockRef={clockRef} />
    </>
  );
}

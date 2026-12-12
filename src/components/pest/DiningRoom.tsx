"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { goneAt, span, treatAt, type Clock, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER, useLayer } from "./layers";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Blob, Box, Drops, radial, seeded, tiles, wood } from "./parts";

/*
 * Ant control — a dining room. A line of real-looking ants runs from spilled sugar under the table, along the floor and the
 * skirting, into a crack at the base of the wall. The lens follows the trail back to the nest, where the bait goes.
 */

/** pins in trail order: the food source, the trail along the skirting, the nest */
export const ANT_SPOTS: V3[] = [
  [-1.05, 0.06, 0.15],
  [0.55, 0.06, 0.42],
  [2.1, 0.16, -1.94],
];

/** the trail, across the floor, ending in the crack */
const TRAIL: V3[] = [
  [-1.05, 0.012, 0.15],
  [-0.55, 0.012, 0.42],
  [0.1, 0.012, 0.5],
  [0.75, 0.012, 0.3],
  [1.3, 0.012, -0.3],
  [1.72, 0.012, -1.05],
  [1.98, 0.012, -1.6],
  [2.1, 0.012, -1.92],
];
const ANTS = 30;
const NEST: V3 = [2.12, 0.0, -1.968];

function Room({ clockRef }: { clockRef: Clock }) {
  const floorTex = useMemo(() => {
    const t = tiles("#efeae0", "#d9d1c2", 2, true);
    t.repeat.set(6, 4);
    return t;
  }, []);
  const woodTex = useMemo(() => wood("#a26d43", "#4f2e17", 4), []);
  const shadowTex = useMemo(() => radial("rgba(30,25,15,0.55)"), []);
  useEffect(
    () => () => {
      floorTex.dispose();
      woodTex.dispose();
      shadowTex.dispose();
    },
    [floorTex, woodTex, shadowTex]
  );
  const shadows = useRef<THREE.Group>(null);
  useLayer(shadows, NORMAL_ONLY);

  // the sugar spill fades once it's cleaned up during Treat
  const spill = useRef<THREE.InstancedMesh>(null);
  const spillMat = useRef<THREE.MeshStandardMaterial>(null);
  useLayoutEffect(() => {
    const m = spill.current;
    if (!m) return;
    const rnd = seeded(5);
    const o = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * 0.2;
      o.position.set(-1.1 + Math.cos(a) * d * 1.4, 0.008, 0.18 + Math.sin(a) * d);
      o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      o.scale.setScalar(0.6 + rnd() * 0.8);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(() => {
    const k = span(clockRef.current?.t ?? 0, treatAt(0), treatAt(0) + 0.5);
    if (spill.current) spill.current.visible = k < 0.99;
    if (spillMat.current) spillMat.current.opacity = 1 - k;
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial map={floorTex} roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.2, -2]}>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#f2ede2" roughness={1} />
      </mesh>
      <Box at={[0, 0.065, -1.985]} size={[18, 0.13, 0.03]} color="#d9cdb6" />

      {/* window with curtains */}
      <Box at={[-2.9, 2.2, -1.97]} size={[1.5, 1.5, 0.05]} color="#ffffff" />
      <mesh position={[-2.9, 2.2, -1.94]}>
        <planeGeometry args={[1.32, 1.32]} />
        <meshStandardMaterial color="#cfe3da" roughness={0.2} />
      </mesh>
      <Box at={[-2.9, 2.2, -1.93]} size={[0.04, 1.32, 0.02]} color="#ffffff" />
      {[-3.75, -2.05].map((x) => (
        <Box key={x} at={[x, 2.05, -1.9]} size={[0.32, 2.2, 0.06]} color="#8dbf9f" rough={1} />
      ))}

      {/* dining table + chairs + fruit bowl */}
      <group position={[-0.5, 0, -0.75]}>
        <mesh position={[0, 0.98, 0]}>
          <boxGeometry args={[2.2, 0.07, 1.1]} />
          <meshStandardMaterial map={woodTex} roughness={0.45} />
        </mesh>
        {[
          [-1.0, -0.45],
          [1.0, -0.45],
          [-1.0, 0.45],
          [1.0, 0.45],
        ].map(([x, z]) => (
          <Box key={`${x}${z}`} at={[x, 0.47, z]} size={[0.07, 0.94, 0.07]} color="#7a4e2c" rough={0.5} />
        ))}
        <mesh position={[0.2, 1.08, 0]}>
          <sphereGeometry args={[0.25, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} />
        </mesh>
        {[
          [0.12, 0.05, "#e2a03f"],
          [0.3, -0.03, "#c94c3c"],
          [0.2, 0.12, "#9cc25a"],
        ].map(([x, z, c]) => (
          <mesh key={c as string} position={[x as number, 1.13, z as number]}>
            <sphereGeometry args={[0.09, 14, 10]} />
            <meshStandardMaterial color={c as string} roughness={0.5} />
          </mesh>
        ))}
        {[-0.55, 0.55].map((x) => (
          <group key={x} position={[x, 0, -0.75]}>
            <Box at={[0, 0.5, 0]} size={[0.5, 0.05, 0.48]} color="#b07a4c" />
            <Box at={[0, 0.95, -0.22]} size={[0.5, 0.85, 0.05]} color="#b07a4c" />
            {[
              [-0.21, -0.2],
              [0.21, -0.2],
              [-0.21, 0.2],
              [0.21, 0.2],
            ].map(([lx, lz]) => (
              <Box key={`${lx}${lz}`} at={[lx, 0.25, lz]} size={[0.04, 0.5, 0.04]} color="#7a4e2c" />
            ))}
          </group>
        ))}
      </group>

      {/* picture + clock */}
      <Box at={[0.75, 2.2, -1.98]} size={[1.1, 0.75, 0.04]} color="#ffffff" />
      <Box at={[0.75, 2.2, -1.955]} size={[0.94, 0.6, 0.01]} color="#c7d9cb" />
      <Box at={[0.6, 2.12, -1.948]} size={[0.4, 0.26, 0.01]} color="#8dbf9f" />
      <mesh position={[3.05, 2.3, -1.97]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.3, 0.3, 0.05, 32]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[3.05, 2.3, -1.94]}>
        <torusGeometry args={[0.3, 0.025, 8, 40]} />
        <meshStandardMaterial color="#173d32" />
      </mesh>

      {/* sideboard */}
      <group position={[3.05, 0, -1.7]}>
        <Box at={[0, 0.5, 0]} size={[1.6, 0.85, 0.55]} color="#d9c6a6" rough={0.6} />
        <Box at={[0, 0.06, 0]} size={[1.5, 0.12, 0.5]} color="#8a6a46" />
        {[-0.4, 0.4].map((x) => (
          <Box key={x} at={[x, 0.55, 0.28]} size={[0.74, 0.7, 0.02]} color="#e6d6ba" />
        ))}
        <mesh position={[-0.4, 1.08, 0]}>
          <cylinderGeometry args={[0.1, 0.13, 0.32, 16]} />
          <meshStandardMaterial color="#3e7a5c" />
        </mesh>
        <Box at={[0.35, 0.98, -0.05]} size={[0.42, 0.12, 0.3]} color="#c7d9cb" />
      </group>

      {/* the crack the eye can see at the base of the wall */}
      <mesh position={[NEST[0], 0.17, -1.997]} rotation-z={0.25}>
        <planeGeometry args={[0.035, 0.28]} />
        <meshBasicMaterial color="#6a5a48" />
      </mesh>
      <mesh position={[NEST[0] + 0.06, 0.32, -1.997]} rotation-z={-0.5}>
        <planeGeometry args={[0.02, 0.12]} />
        <meshBasicMaterial color="#6a5a48" />
      </mesh>

      {/* sugar spill under the table */}
      <instancedMesh ref={spill} args={[undefined, undefined, 70]}>
        <boxGeometry args={[0.014, 0.014, 0.014]} />
        <meshStandardMaterial ref={spillMat} color="#ffffff" roughness={0.3} transparent />
      </instancedMesh>

      <group ref={shadows}>
        <Blob at={[-0.5, 0.004, -0.75]} size={[2.8, 1.8]} tex={shadowTex} opacity={0.35} />
        <Blob at={[3.05, 0.004, -1.35]} size={[2.0, 0.6]} tex={shadowTex} />
      </group>
    </group>
  );
}

/* ── the ants ── */

/** one ant's body (head, thorax, waist, gaster, mandibles, elbowed antennae), facing +z, standing on y = 0 */
function antBody() {
  const parts: THREE.BufferGeometry[] = [];
  const blob = (sx: number, sy: number, sz: number, x: number, y: number, z: number, tilt = 0) => {
    const g = new THREE.SphereGeometry(1, 14, 10);
    g.scale(sx, sy, sz);
    if (tilt) g.rotateX(tilt);
    g.translate(x, y, z);
    parts.push(g);
  };
  blob(0.017, 0.014, 0.025, 0, 0.016, -0.031, 0.25); // gaster
  blob(0.0055, 0.0065, 0.0065, 0, 0.014, -0.008); // waist node
  blob(0.0085, 0.008, 0.017, 0, 0.015, 0.007, -0.15); // thorax
  blob(0.0125, 0.0105, 0.0125, 0, 0.017, 0.031); // head
  for (const s of [1, -1]) {
    blob(0.003, 0.0025, 0.0065, s * 0.0045, 0.012, 0.045); // mandible
    parts.push(segment([s * 0.006, 0.022, 0.036], [s * 0.017, 0.029, 0.047], 0.0012)); // antenna base
    parts.push(segment([s * 0.017, 0.029, 0.047], [s * 0.024, 0.02, 0.068], 0.001)); // antenna tip
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()));
}
/** one leg, from the hip (origin) out along +x: up to the knee, then down to the ground */
function antLeg() {
  return mergeGeometries([segment([0, 0, 0], [0.02, 0.012, 0], 0.0016), segment([0.02, 0.012, 0], [0.04, -0.013, 0], 0.0012)].map((g) => g.toNonIndexed()));
}
function segment(a: V3, b: V3, r: number) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r, r, len, 5);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
  g.translate(va.x, va.y, va.z);
  return g;
}

/** hips: [x side, z along the thorax, resting yaw]; tripod gait groups the legs 0,4,2 and 3,1,5 */
const HIPS: [number, number, number][] = [
  [1, 0.014, 0.75],
  [1, 0.006, 0.05],
  [1, -0.001, -0.7],
  [-1, 0.014, 0.75],
  [-1, 0.006, 0.05],
  [-1, -0.001, -0.7],
];
const GAIT = [0, Math.PI, 0, Math.PI, 0, Math.PI];
const scratch = (n: number) => ({
  o: new THREE.Object3D(),
  p: new THREE.Vector3(),
  q: new THREE.Vector3(),
  m: new THREE.Matrix4(),
  l: new THREE.Matrix4(),
  g: new THREE.Matrix4(),
  pos: new Array<number>(n).fill(0),
});
const SIZE = 1.25;

function Ants({ clockRef, halo }: { clockRef: Clock; halo: THREE.Texture }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(TRAIL.map((p) => new THREE.Vector3(...p))), []);
  const geo = useMemo(() => ({ body: antBody(), leg: antLeg(), grain: new THREE.BoxGeometry(0.014, 0.012, 0.014) }), []);
  const pathGeo = useMemo(() => new THREE.TubeGeometry(curve, 160, 0.035, 4, false), [curve]);
  useEffect(
    () => () => {
      geo.body.dispose();
      geo.leg.dispose();
      geo.grain.dispose();
      pathGeo.dispose();
    },
    [geo, pathGeo]
  );

  // each ant: own pace, spacing, and whether it's carrying a sugar grain back to the nest
  const ants = useMemo(() => {
    const rnd = seeded(21);
    return Array.from({ length: ANTS }, (_, i) => {
      const home = i % 3 !== 0; // two in three walk to the nest, carrying sugar
      return { home, start: rnd(), speed: 0.03 + rnd() * 0.018, wob: rnd() * 6, carry: home && rnd() > 0.35, lane: (rnd() - 0.5) * 0.05 };
    });
  }, []);

  const body = useRef<THREE.InstancedMesh>(null);
  const bodyGlow = useRef<THREE.InstancedMesh>(null);
  const grains = useRef<THREE.InstancedMesh>(null);
  const halos = useRef<THREE.InstancedMesh>(null);
  const legs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const legGlow = useRef<(THREE.InstancedMesh | null)[]>([]);
  const trailMat = useRef<THREE.MeshBasicMaterial>(null);
  const uv = useRef<THREE.Group>(null);
  useLayer(uv, UV_LAYER);

  // scratch objects + each ant's distance walked (kept in a ref, created on the first frame)
  const tmpRef = useRef<ReturnType<typeof scratch> | null>(null);

  useFrame(({ clock }, dt) => {
    const t = clockRef.current?.t ?? 0;
    const e = clock.elapsedTime;
    if (!tmpRef.current) tmpRef.current = scratch(ANTS);
    const { o, p, q, m, l, g, pos } = tmpRef.current;
    if (trailMat.current) trailMat.current.opacity = 0.35 * (1 - span(t, goneAt(2), goneAt(2) + 0.5));

    ants.forEach((a, i) => {
      // stop-and-go walking: each ant pauses now and then
      const go = Math.max(0, 0.7 + 0.45 * Math.sin(e * 1.1 + a.wob));
      pos[i] = (pos[i] + a.speed * go * Math.min(dt, 0.05)) % 1;
      const s = (a.start + pos[i]) % 1;
      const u = a.home ? s : 1 - s;
      const du = a.home ? 0.006 : -0.006;
      curve.getPointAt(u, p);
      curve.getPointAt(Math.min(1, Math.max(0, u + du)), q);
      // side to side within the trail
      const side = a.lane + Math.sin(u * 60 + a.wob) * 0.012;
      const nx = -(q.z - p.z);
      const nz = q.x - p.x;
      const nl = Math.hypot(nx, nz) || 1;
      p.x += (nx / nl) * side;
      p.z += (nz / nl) * side;
      q.x += (nx / nl) * side;
      q.z += (nz / nl) * side;
      p.y = q.y = 0.002;
      o.position.copy(p);
      o.lookAt(q);
      const spot = u > 0.75 ? 2 : u > 0.35 ? 1 : 0;
      const order = [2, 1, 0].indexOf(spot);
      const gone = span(t, goneAt(0) + order * 0.5, goneAt(0) + order * 0.5 + 0.5);
      o.scale.setScalar(Math.max(0.0001, SIZE * (1 - gone)));
      o.updateMatrix();
      m.copy(o.matrix);
      body.current?.setMatrixAt(i, m);
      bodyGlow.current?.setMatrixAt(i, m);
      // a soft amber glow on the floor under each ant (lens view)
      g.makeRotationX(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(p.x, 0.004, p.z));
      g.multiply(new THREE.Matrix4().makeScale(o.scale.x, o.scale.x, 1));
      halos.current?.setMatrixAt(i, g);

      // sugar grain in the mandibles
      l.copy(m).multiply(new THREE.Matrix4().makeTranslation(0, 0.016, 0.054));
      if (!a.carry) l.multiply(new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001));
      grains.current?.setMatrixAt(i, l);

      // legs: tripod gait while walking, still while paused
      const stride = e * 16 * (0.3 + go) + a.wob;
      HIPS.forEach(([sx, hz, yaw], k) => {
        const ph = stride + GAIT[k];
        const swing = Math.sin(ph) * 0.38 * Math.min(1, go);
        const lift = Math.max(0, Math.cos(ph)) * 0.35 * Math.min(1, go);
        o.position.set(sx * 0.006, 0.013, hz);
        o.rotation.set(0, sx > 0 ? -(yaw + swing) : Math.PI + yaw + swing, lift);
        o.scale.set(1, 1, 1);
        o.updateMatrix();
        l.copy(m).multiply(o.matrix);
        legs.current[k]?.setMatrixAt(i, l);
        legGlow.current[k]?.setMatrixAt(i, l);
      });
    });
    for (const im of [body.current, bodyGlow.current, grains.current, halos.current, ...legs.current, ...legGlow.current]) if (im) im.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {/* the real ants: dark, glossy */}
      <instancedMesh ref={body} args={[geo.body, undefined, ANTS]} frustumCulled={false}>
        <meshStandardMaterial color="#1c1410" roughness={0.3} metalness={0.15} />
      </instancedMesh>
      {HIPS.map((_, k) => (
        <instancedMesh
          key={k}
          ref={(el) => {
            legs.current[k] = el;
          }}
          args={[geo.leg, undefined, ANTS]}
          frustumCulled={false}
        >
          <meshStandardMaterial color="#251a14" roughness={0.4} side={THREE.DoubleSide} />
        </instancedMesh>
      ))}
      <instancedMesh ref={grains} args={[geo.grain, undefined, ANTS]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </instancedMesh>

      {/* under the lens: each ant sits in an amber glow, and the scent trail and the nest show */}
      <group ref={uv}>
        <mesh geometry={pathGeo} scale={[1, 0.08, 1]}>
          <meshBasicMaterial ref={trailMat} color="#ffb23a" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh position={[NEST[0], 0.17, -1.99]}>
          <planeGeometry args={[0.5, 0.5]} />
          <meshBasicMaterial map={halo} color="#ffc23d" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <instancedMesh ref={halos} args={[undefined, undefined, ANTS]} frustumCulled={false}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshBasicMaterial map={halo} color="#ffb43a" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </instancedMesh>
        {/* the ants stay crisp dark silhouettes against the glow */}
        <instancedMesh ref={bodyGlow} args={[geo.body, undefined, ANTS]} frustumCulled={false}>
          <meshBasicMaterial color="#1a0f0a" />
        </instancedMesh>
        {HIPS.map((_, k) => (
          <instancedMesh
            key={k}
            ref={(el) => {
              legGlow.current[k] = el;
            }}
            args={[geo.leg, undefined, ANTS]}
            frustumCulled={false}
          >
            <meshBasicMaterial color="#2a1a10" side={THREE.DoubleSide} />
          </instancedMesh>
        ))}
      </group>
    </>
  );
}

export default function DiningRoom({ clockRef }: { clockRef: Clock }) {
  const halo = useMemo(() => radial("rgba(255,255,255,1)"), []);
  useEffect(() => () => halo.dispose(), [halo]);
  return (
    <>
      <Room clockRef={clockRef} />
      <Ants clockRef={clockRef} halo={halo} />
      {/* barrier spots along the skirting, then bait right at the nest */}
      <Drops clockRef={clockRef} at={[0.55, 0.02, 0.42]} on="floor" from={treatAt(1)} points={[[-0.22, 0, 0.04], [0, 0, 0], [0.22, 0, -0.06]]} color="#7a6a58" glow="#8ff3ff" size={0.026} />
      <Drops clockRef={clockRef} at={[2.12, 0.02, -1.87]} on="floor" from={treatAt(2)} points={[[-0.1, 0, 0.02], [0.04, 0, 0], [0.16, 0, 0.03]]} color="#c88a2e" glow="#ffd27a" size={0.04} />
    </>
  );
}

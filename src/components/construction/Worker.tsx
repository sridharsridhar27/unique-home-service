"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clamp01, type Clock, type V3 } from "./config";

/*
 * A site worker at real scale (1.72 m), built from simple shapes. The body follows a pose function of the clock
 * (where he stands, which way he faces, how far he crouches and leans). Each hand is placed by two-bone IK on a grip
 * point that the scene gives every frame — usually a point on the tool's handle — so the hands really hold the tools
 * the scene is animating. A hand with no grip hangs at his side (or gives a thumbs-up).
 */

export type Body = { x: number; z: number; face: number; crouch?: number; lean?: number; look?: number; thumb?: number };
export type Grips = { r?: THREE.Vector3 | null; l?: THREE.Vector3 | null };
export type Outfit = "site" | "painter" | "welder" | "pest";

/* proportions in metres */
const FOOT = 0.05;
const THIGH = 0.45;
const SHIN = 0.43;
const UPPER = 0.29;
const FORE = 0.26;
const HAND = 0.07;
const REACH = UPPER + FORE + HAND;

const SKIN = "#a8714a";
const LOOK: Record<Outfit, { shirt: string; pants: string; hat: string; vest?: string; apron?: string; glove: string }> = {
  site: { shirt: "#3b4a57", pants: "#2e3439", hat: "#f2c230", vest: "#ff7a1a", glove: "#c9a26b" },
  painter: { shirt: "#34506b", pants: "#2b4157", hat: "#f5f2e9", glove: "#e9e4d6" },
  welder: { shirt: "#2f3e4a", pants: "#2a3035", hat: "#173d32", apron: "#7a4a2a", glove: "#b98b55" },
  pest: { shirt: "#2b4a6f", pants: "#1f3754", hat: "#173d32", glove: "#2d3436" },
};

const DOWN = new THREE.Vector3(0, -1, 0);

export default function Worker({
  clockRef,
  body,
  grips,
  outfit = "site",
  tank = false,
}: {
  clockRef: Clock;
  /** where he is at time t (pure function of the clock) */
  body: (t: number) => Body;
  /** grip points (world space) for the right and left hand, read every frame */
  grips?: (t: number) => Grips;
  outfit?: Outfit;
  /** a backpack sprayer tank */
  tank?: boolean;
}) {
  const c = LOOK[outfit];
  const root = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const thigh = useRef<(THREE.Group | null)[]>([]);
  const knee = useRef<(THREE.Group | null)[]>([]);
  const shoulder = useRef<(THREE.Group | null)[]>([]);
  const elbow = useRef<(THREE.Group | null)[]>([]);
  const thumbUp = useRef<THREE.Mesh>(null);
  const tmp = useRef<{ a: THREE.Vector3; b: THREE.Vector3; d: THREE.Vector3; e: THREE.Vector3; p: THREE.Vector3; q: THREE.Quaternion; qi: THREE.Quaternion } | null>(null);
  const POLE = useMemo(() => [new THREE.Vector3(-0.55, -0.35, -0.75), new THREE.Vector3(0.55, -0.35, -0.75)], []);

  useFrame(() => {
    const t = clockRef.current?.t ?? 0;
    const r = root.current;
    const sp = spine.current;
    if (!r || !sp) return;
    if (!tmp.current) tmp.current = { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), e: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion(), qi: new THREE.Quaternion() };
    const v = tmp.current;

    const p = body(t);
    const prev = body(Math.max(0, t - 0.06));
    const speed = Math.hypot(p.x - prev.x, p.z - prev.z) / 0.06;
    const walk = clamp01(speed / 0.5) * (1 - (p.crouch ?? 0));
    const crouch = p.crouch ?? 0;
    const lean = p.lean ?? 0;
    r.position.set(p.x, 0, p.z);
    r.rotation.y = p.face;

    // legs: stride blended with a squat; the hips sit wherever the lower leg reaches the floor
    const ph = t * 10;
    let low = 0;
    [0, 1].forEach((i) => {
      const s = i === 0 ? 1 : -1;
      const a1 = s * Math.sin(ph) * 0.42 * walk - 1.25 * crouch;
      const a2 = Math.max(0, Math.sin(ph + (i ? Math.PI : 0) - 0.9)) * 0.7 * walk + 2.3 * crouch;
      const g = thigh.current[i];
      const k = knee.current[i];
      if (g) g.rotation.x = a1;
      if (k) k.rotation.x = a2;
      low = Math.max(low, THIGH * Math.cos(a1) + SHIN * Math.cos(a1 + a2));
    });
    if (hips.current) hips.current.position.y = FOOT + low + Math.abs(Math.sin(ph)) * 0.015 * walk;
    sp.rotation.x = lean + 0.42 * crouch;
    if (head.current) {
      head.current.rotation.y = p.look ?? 0;
      head.current.rotation.x = 0.25 * crouch + 0.15 * Math.min(1, lean * 2);
    }
    if (thumbUp.current) thumbUp.current.scale.setScalar(Math.max(0.001, p.thumb ?? 0));

    // arms: two-bone IK onto the grips, or hanging at the sides
    r.updateMatrixWorld(true);
    const g = grips?.(t) ?? {};
    const targets = [g.r ?? null, g.l ?? null];
    [0, 1].forEach((i) => {
      const sh = shoulder.current[i];
      const el = elbow.current[i];
      if (!sh || !el) return;
      const target = targets[i];
      const thumb = i === 1 ? (p.thumb ?? 0) : 0;
      if (!target) {
        const swing = Math.sin(ph) * 0.35 * walk * (i ? -1 : 1);
        sh.rotation.set(-swing - thumb * 0.5, 0, (i ? 1 : -1) * 0.08);
        el.rotation.set(-0.15 - thumb * 1.6, 0, 0);
        return;
      }
      // everything in the spine's space
      v.a.copy(sh.position); // shoulder
      v.b.copy(target);
      sp.worldToLocal(v.b);
      v.d.subVectors(v.b, v.a);
      let dist = v.d.length();
      const max = (UPPER + FORE + HAND) * 0.995;
      dist = Math.min(max, Math.max(0.08, dist));
      v.d.normalize();
      const F = FORE + HAND;
      const along = (UPPER * UPPER - F * F + dist * dist) / (2 * dist);
      const h = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
      v.p.copy(POLE[i]).addScaledVector(v.d, -POLE[i].dot(v.d)).normalize();
      v.e.copy(v.a).addScaledVector(v.d, along).addScaledVector(v.p, h); // elbow
      // upper arm
      v.b.copy(v.a).addScaledVector(v.d, dist); // the (reachable) hand point
      const up = v.p.subVectors(v.e, v.a).normalize();
      sh.quaternion.setFromUnitVectors(DOWN, up);
      // forearm, expressed in the shoulder's frame
      v.d.subVectors(v.b, v.e).normalize();
      v.qi.copy(sh.quaternion).invert();
      v.d.applyQuaternion(v.qi);
      el.quaternion.setFromUnitVectors(DOWN, v.d);
    });
  });

  const bare = outfit === "site"; // short sleeves, bare forearms
  const gloved = outfit !== "site";

  return (
    <group ref={root}>
      <group ref={hips}>
        {/* pelvis, belt and buckle */}
        <mesh position={[0, 0.02, 0]} scale={[1, 0.62, 0.72]} castShadow>
          <sphereGeometry args={[0.15, 20, 12]} />
          <meshStandardMaterial color={c.pants} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.085, 0]} scale={[1, 1, 0.66]}>
          <cylinderGeometry args={[0.142, 0.142, 0.035, 24, 1, true]} />
          <meshStandardMaterial color="#231a14" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.085, 0.096]}>
          <boxGeometry args={[0.04, 0.03, 0.008]} />
          <meshStandardMaterial color="#b9a36a" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* legs: tapered thigh and shin, knee, shaped boot */}
        {[0, 1].map((i) => (
          <group
            key={i}
            ref={(g) => {
              thigh.current[i] = g;
            }}
            position={[i === 0 ? -0.08 : 0.08, 0, 0]}
          >
            <Taper top={0.074} bottom={0.058} len={THIGH} color={c.pants} />
            <group
              ref={(g) => {
                knee.current[i] = g;
              }}
              position={[0, -THIGH, 0]}
            >
              <mesh>
                <sphereGeometry args={[0.058, 12, 10]} />
                <meshStandardMaterial color={c.pants} roughness={0.85} />
              </mesh>
              <Taper top={0.056} bottom={0.046} len={SHIN} color={c.pants} />
              <Boot y={-SHIN} />
            </group>
          </group>
        ))}

        <group ref={spine} position={[0, 0.08, 0]}>
          {/* torso: waist → chest → shoulders */}
          <Torso color={c.shirt} />
          {/* shirt collar */}
          <mesh position={[0, 0.455, 0.0]} rotation-x={-0.1}>
            <torusGeometry args={[0.052, 0.014, 6, 18]} />
            <meshStandardMaterial color={c.shirt} roughness={0.8} />
          </mesh>
          {/* hi-vis vest, open at the front, with reflective bands */}
          {c.vest && <Vest color={c.vest} />}
          {/* backpack sprayer tank */}
          {tank && (
            <group position={[0, 0.26, -0.15]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.09, 0.1, 0.32, 18]} />
                <meshStandardMaterial color="#f2c230" roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.18, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.035, 14]} />
                <meshStandardMaterial color="#d23b2f" roughness={0.5} />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[sd * 0.09, 0.03, 0.09]} rotation-x={-0.15}>
                  <boxGeometry args={[0.025, 0.34, 0.012]} />
                  <meshStandardMaterial color="#1b1f1e" roughness={0.6} />
                </mesh>
              ))}
            </group>
          )}
          {/* welder's leather apron */}
          {c.apron && (
            <group>
              <mesh position={[0, 0.12, 0.098]} rotation-x={-0.05}>
                <boxGeometry args={[0.26, 0.56, 0.012]} />
                <meshStandardMaterial color={c.apron} roughness={0.75} />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[sd * 0.07, 0.36, 0.03]} rotation={[0.3, 0, sd * 0.2]}>
                  <boxGeometry args={[0.025, 0.2, 0.01]} />
                  <meshStandardMaterial color={c.apron} roughness={0.75} />
                </mesh>
              ))}
            </group>
          )}

          {/* brand print: "UNIQUE" on the chest (hidden under the welder's apron) and across the back (on the vest for site workers) */}
          {!c.apron && <ShirtPrint side="front" color={PRINT_ON_SHIRT} half={c.vest ? 0.4 : 0.52} />}
          <ShirtPrint side="back" color={c.vest ? PRINT_ON_VEST : PRINT_ON_SHIRT} lift={c.vest ? 0.013 : 0.004} />

          {/* neck + head */}
          <mesh position={[0, 0.49, 0.005]}>
            <cylinderGeometry args={[0.043, 0.048, 0.07, 14]} />
            <meshStandardMaterial color={SKIN} roughness={0.65} />
          </mesh>
          <group ref={head} position={[0, 0.52, 0.01]}>
            <Head outfit={outfit} hat={c.hat} />
          </group>

          {/* arms: [0] right (character's −x), [1] left */}
          {[0, 1].map((i) => (
            <group
              key={i}
              ref={(g) => {
                shoulder.current[i] = g;
              }}
              position={[i === 0 ? -0.19 : 0.19, 0.39, 0]}
            >
              <mesh>
                <sphereGeometry args={[0.056, 14, 10]} />
                <meshStandardMaterial color={c.shirt} roughness={0.8} />
              </mesh>
              {/* upper arm: sleeve (short for site workers) */}
              {bare ? (
                <>
                  <Taper top={0.054} bottom={0.05} len={UPPER * 0.55} color={c.shirt} />
                  <group position={[0, -UPPER * 0.55, 0]}>
                    <Taper top={0.044} bottom={0.04} len={UPPER * 0.45} color={SKIN} />
                  </group>
                </>
              ) : (
                <Taper top={0.054} bottom={0.044} len={UPPER} color={c.shirt} />
              )}
              <group
                ref={(g) => {
                  elbow.current[i] = g;
                }}
                position={[0, -UPPER, 0]}
              >
                <mesh>
                  <sphereGeometry args={[0.042, 12, 8]} />
                  <meshStandardMaterial color={bare ? SKIN : c.shirt} roughness={0.7} />
                </mesh>
                <Taper top={0.042} bottom={0.032} len={FORE} color={bare ? SKIN : outfit === "welder" ? c.glove : c.shirt} />
                <group position={[0, -FORE, 0]}>
                  <Hand color={gloved ? c.glove : SKIN} side={i === 0 ? -1 : 1} />
                  {i === 1 && (
                    <mesh ref={thumbUp} position={[0.0, -0.01, 0.045]} rotation-x={-1.4}>
                      <capsuleGeometry args={[0.013, 0.045, 4, 8]} />
                      <meshStandardMaterial color={gloved ? c.glove : SKIN} roughness={0.6} />
                    </mesh>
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

/* ───────────── body parts ───────────── */

function Taper({ top, bottom, len, color }: { top: number; bottom: number; len: number; color: string }) {
  return (
    <mesh position={[0, -len / 2, 0]} castShadow>
      <cylinderGeometry args={[top, bottom, len, 14]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

/** waist → chest → shoulders, a little flatter front to back */
const TORSO_PROFILE = [
  [0.0, -0.06],
  [0.128, -0.06],
  [0.132, 0.04],
  [0.142, 0.14],
  [0.16, 0.25],
  [0.172, 0.33],
  [0.166, 0.39],
  [0.12, 0.44],
  [0.055, 0.47],
  [0.0, 0.475],
].map(([r, y]) => new THREE.Vector2(r, y));
export function Torso({ color }: { color: string }) {
  const geo = useMemo(() => new THREE.LatheGeometry(TORSO_PROFILE, 28), []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} scale={[1, 1, 0.64]} castShadow>
      <meshStandardMaterial color={color} roughness={0.82} />
    </mesh>
  );
}
function Vest({ color }: { color: string }) {
  const geo = useMemo(
    () =>
      new THREE.LatheGeometry(
        TORSO_PROFILE.slice(2, 7).map((p) => new THREE.Vector2(p.x + 0.009, p.y)),
        28,
        0.42,
        Math.PI * 2 - 0.84
      ),
    []
  );
  const band = useMemo(
    () => [0.1, 0.22].map((y) => new THREE.CylinderGeometry(0.152 + y * 0.12, 0.15 + y * 0.12, 0.028, 28, 1, true, 0.42, Math.PI * 2 - 0.84)),
    []
  );
  useEffect(
    () => () => {
      geo.dispose();
      band.forEach((g) => g.dispose());
    },
    [geo, band]
  );
  return (
    <group scale={[1, 1, 0.66]}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={color} roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      {band.map((g, k) => (
        <mesh key={k} geometry={g} position={[0, k === 0 ? 0.1 : 0.22, 0]} scale={1.012}>
          <meshStandardMaterial color="#e9eef0" roughness={0.25} metalness={0.25} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────── brand print on the T-shirt ───────────── */

const BRAND_TEXT = "UNIQUE";
const PRINT_ON_SHIRT = "#f3efe2"; // cream on the dark uniform
const PRINT_ON_VEST = "#173d32"; // brand green on the orange hi-vis vest

/** one canvas texture per colour, shared by every worker on the page */
const printTextures = new Map<string, THREE.CanvasTexture>();
function printTexture(color: string) {
  let tex = printTextures.get(color);
  if (tex) return tex;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '900 96px "Arial Black", "Segoe UI", Arial, sans-serif';
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "6px";
  // shrink to fit the strip if the fallback font is wider
  const w = ctx.measureText(BRAND_TEXT).width;
  if (w > 480) ctx.font = `900 ${Math.floor((96 * 480) / w)}px "Arial Black", "Segoe UI", Arial, sans-serif`;
  ctx.fillText(BRAND_TEXT, 256, 68);
  tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  printTextures.set(color, tex);
  return tex;
}

/**
 * The word printed on the shirt: a thin curved strip that follows the torso (same shape, flattened front to back),
 * sitting just above the fabric: across the chest, and larger across the back between the shoulder blades.
 */
function ShirtPrint({ side, color, lift = 0.004, half: halfIn }: { side: "front" | "back"; color: string; lift?: number; half?: number }) {
  const front = side === "front";
  // torso radius at the print's height (from TORSO_PROFILE), plus a hair so it sits on top of the fabric
  const y = 0.29;
  const h = front ? 0.064 : 0.07;
  const rBottom = 0.162 + lift;
  const rTop = 0.172 + lift;
  const half = halfIn ?? 0.52; // half the strip's width, in radians round the body (narrower in a vest's front opening)
  const geo = useMemo(
    () => new THREE.CylinderGeometry(rTop, rBottom, h, 24, 1, true, (front ? 0 : Math.PI) - half, half * 2),
    [rTop, rBottom, h, front, half]
  );
  useEffect(() => () => geo.dispose(), [geo]);
  const map = useMemo(() => printTexture(color), [color]);
  return (
    <mesh geometry={geo} position={[0, y, 0]} scale={[1, 1, 0.64]} renderOrder={1}>
      <meshStandardMaterial map={map} transparent alphaTest={0.35} roughness={0.85} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  );
}

/** palm, fingers curled forward a little, thumb */
export function Hand({ color, side }: { color: string; side: number }) {
  return (
    <group>
      <mesh position={[0, -0.035, 0]}>
        <boxGeometry args={[0.062, 0.07, 0.028]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.082, 0.008]} rotation-x={0.35}>
        <boxGeometry args={[0.058, 0.045, 0.024]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[side * -0.034, -0.03, 0.014]} rotation={[0.3, 0, side * 0.5]}>
        <capsuleGeometry args={[0.011, 0.03, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Boot({ y }: { y: number }) {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, -0.005, 0]}>
        <cylinderGeometry args={[0.05, 0.055, 0.06, 14]} />
        <meshStandardMaterial color="#2b2118" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.03, 0.055]} scale={[1, 0.55, 1.6]} castShadow>
        <sphereGeometry args={[0.055, 14, 10]} />
        <meshStandardMaterial color="#2b2118" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.047, 0.045]}>
        <boxGeometry args={[0.11, 0.018, 0.25]} />
        <meshStandardMaterial color="#141110" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** face, hair, and the hat / cap / welding helmet */
export function Head({ outfit, hat }: { outfit: Outfit; hat: string }) {
  const HAIR = "#1d1510";
  return (
    <group>
      {/* skull + jaw */}
      <mesh position={[0, 0.1, 0]} scale={[0.9, 1.05, 1.0]} castShadow>
        <sphereGeometry args={[0.098, 24, 18]} />
        <meshStandardMaterial color={SKIN} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.045, 0.022]} scale={[0.82, 0.7, 0.9]}>
        <sphereGeometry args={[0.085, 20, 14]} />
        <meshStandardMaterial color={SKIN} roughness={0.62} />
      </mesh>
      {/* hair at the back and sides */}
      <mesh position={[0, 0.125, -0.012]} scale={[0.93, 0.9, 1.0]}>
        <sphereGeometry args={[0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={HAIR} roughness={0.9} />
      </mesh>
      {/* ears */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.088, 0.09, -0.005]} scale={[0.35, 0.9, 0.6]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.65} />
        </mesh>
      ))}
      {/* eyes, brows */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.033, 0.105, 0.083]}>
          <mesh scale={[1.2, 0.8, 0.6]}>
            <sphereGeometry args={[0.013, 10, 8]} />
            <meshStandardMaterial color="#f4efe6" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.007]}>
            <sphereGeometry args={[0.0068, 8, 6]} />
            <meshStandardMaterial color="#1b120c" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.02, 0.004]} rotation-z={sd * -0.12}>
            <boxGeometry args={[0.03, 0.007, 0.008]} />
            <meshStandardMaterial color={HAIR} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* nose, moustache, mouth */}
      <mesh position={[0, 0.082, 0.098]} rotation-x={0.25} scale={[0.8, 1.2, 0.9]}>
        <sphereGeometry args={[0.016, 10, 8]} />
        <meshStandardMaterial color="#9a6440" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.058, 0.093]} rotation-x={0.2}>
        <boxGeometry args={[0.05, 0.011, 0.012]} />
        <meshStandardMaterial color={HAIR} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.043, 0.09]}>
        <boxGeometry args={[0.028, 0.005, 0.006]} />
        <meshStandardMaterial color="#6e3a2a" roughness={0.6} />
      </mesh>

      {outfit === "welder" ? (
        /* welding helmet: shell over the head, dark visor tilted down over the face */
        <group position={[0, 0.1, 0.01]}>
          <mesh scale={[1.0, 1.12, 1.08]} castShadow>
            <sphereGeometry args={[0.118, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            <meshStandardMaterial color={hat} roughness={0.45} side={THREE.DoubleSide} />
          </mesh>
          {/* curved face shield wrapping round the front of the face */}
          <mesh position={[0, -0.055, -0.005]} rotation-x={-0.08} scale={[1, 1, 1.1]}>
            <cylinderGeometry args={[0.122, 0.112, 0.19, 24, 1, true, -1.25, 2.5]} />
            <meshStandardMaterial color={hat} roughness={0.45} side={THREE.DoubleSide} />
          </mesh>
          {/* the dark lens */}
          <mesh position={[0, -0.02, 0.0]} rotation-x={-0.08} scale={[1, 1, 1.1]}>
            <cylinderGeometry args={[0.1235, 0.1225, 0.045, 18, 1, true, -0.45, 0.9]} />
            <meshStandardMaterial color="#0e1a12" metalness={0.6} roughness={0.12} emissive="#1f5a30" emissiveIntensity={0.3} side={THREE.DoubleSide} />
          </mesh>
          {/* pivot knobs */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.118, -0.02, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.018, 0.018, 0.012, 12]} />
              <meshStandardMaterial color="#1b1f1e" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ) : outfit === "site" ? (
        /* safety helmet with a short peak and a ridge */
        <group position={[0, 0.135, 0]}>
          <mesh scale={[1, 0.95, 1.08]} castShadow>
            <sphereGeometry args={[0.113, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hat} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.0, 0.01]} scale={[1, 1, 1.12]}>
            <cylinderGeometry args={[0.125, 0.128, 0.012, 26]} />
            <meshStandardMaterial color={hat} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.004, 0.115]} rotation-x={0.15}>
            <boxGeometry args={[0.13, 0.008, 0.06]} />
            <meshStandardMaterial color={hat} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.1, 0]} rotation-z={Math.PI / 2} scale={[1, 1, 1.05]}>
            <torusGeometry args={[0.012, 0.008, 6, 12, Math.PI]} />
            <meshStandardMaterial color={hat} roughness={0.35} />
          </mesh>
        </group>
      ) : outfit === "pest" ? (
        /* pest-control cap and a protective mask over nose and mouth */
        <group>
          <group position={[0, 0.14, 0]}>
            <mesh scale={[1, 0.82, 1.05]} castShadow>
              <sphereGeometry args={[0.105, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={hat} roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.0, 0.11]} rotation-x={0.12}>
              <boxGeometry args={[0.15, 0.008, 0.085]} />
              <meshStandardMaterial color={hat} roughness={0.7} />
            </mesh>
          </group>
          <mesh position={[0, 0.06, 0.05]} scale={[0.92, 0.72, 0.95]}>
            <sphereGeometry args={[0.088, 20, 12, 0, Math.PI, Math.PI * 0.32, Math.PI * 0.52]} />
            <meshStandardMaterial color="#eef1ee" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.083, 0.08, 0.0]} rotation-y={sd * 0.3}>
              <boxGeometry args={[0.006, 0.01, 0.1]} />
              <meshStandardMaterial color="#eef1ee" />
            </mesh>
          ))}
        </group>
      ) : (
        /* painter's cap with a peak */
        <group position={[0, 0.14, 0]}>
          <mesh scale={[1, 0.8, 1.05]} castShadow>
            <sphereGeometry args={[0.104, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hat} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.0, 0.11]} rotation-x={0.12}>
            <boxGeometry args={[0.15, 0.008, 0.08]} />
            <meshStandardMaterial color={hat} roughness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** reach of one arm (shoulder → grip), for laying out where workers stand */
export const ARM_REACH = REACH;

/** a world-space grip point on a tool: the tool's local point carried through its current transform */
export function gripOn(tool: THREE.Object3D | null | undefined, local: V3, out: THREE.Vector3) {
  if (!tool || !tool.visible) return null;
  tool.updateWorldMatrix(true, false);
  return out.set(local[0], local[1], local[2]).applyMatrix4(tool.matrixWorld);
}

/** steady walking between keyed spots (linear in time), with crouch/lean easing */
export type Spot = { t: number } & Body;
export function path(spots: Spot[]) {
  return (t: number): Body => {
    let i = 0;
    while (i < spots.length - 1 && t >= spots[i + 1].t) i++;
    const a = spots[i];
    const b = spots[Math.min(i + 1, spots.length - 1)];
    const u = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 0;
    const s = u * u * (3 - 2 * u);
    let df = b.face - a.face;
    while (df > Math.PI) df -= Math.PI * 2;
    while (df < -Math.PI) df += Math.PI * 2;
    const moving = Math.hypot(b.x - a.x, b.z - a.z) > 0.05;
    return {
      x: a.x + (b.x - a.x) * u,
      z: a.z + (b.z - a.z) * u,
      face: a.face + df * (moving ? Math.min(1, u * 4) : s),
      crouch: (a.crouch ?? 0) + ((b.crouch ?? 0) - (a.crouch ?? 0)) * s,
      lean: (a.lean ?? 0) + ((b.lean ?? 0) - (a.lean ?? 0)) * s,
      look: (a.look ?? 0) + ((b.look ?? 0) - (a.look ?? 0)) * s,
      thumb: (a.thumb ?? 0) + ((b.thumb ?? 0) - (a.thumb ?? 0)) * s,
    };
  };
}

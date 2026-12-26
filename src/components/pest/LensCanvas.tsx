"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useFBO } from "@react-three/drei";
import * as THREE from "three";
import { Check, ScanSearch } from "lucide-react";
import type { PestId } from "@/lib/site";
import { STEP, foundAt, lerp, safeAt, span, type Clock, type Lens, type V3 } from "./config";
import { NORMAL_ONLY, UV_LAYER } from "./layers";
import { SCENES, type DeskFrame, type PhoneFrame } from "./scenes";

/*
 * The inspection lens.
 * Every frame the scene is drawn twice: the normal kitchen, and a "UV" version where everything is dim violet and the
 * hidden pests, trails and bait glow (they live on layer 1, so the normal view never shows them). A full-screen shader
 * then shows the UV version only inside a moving circle — the lens — with a glowing ring and a slight zoom.
 */

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const FRAG = /* glsl */ `
uniform sampler2D tNormal;
uniform sampler2D tUv;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uSweep;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 px = vUv * uRes;
  float d = distance(px, uCenter);
  float inside = 1.0 - smoothstep(uRadius - 1.2, uRadius + 1.2, d);
  // the lens magnifies a little
  vec2 zoomed = (uCenter + (px - uCenter) * 0.84) / uRes;
  vec3 base = texture2D(tNormal, vUv).rgb;
  vec3 uv = texture2D(tUv, zoomed).rgb;
  // darker towards the rim, plus a faint scan line moving inside the glass
  uv *= 1.0 - 0.4 * smoothstep(uRadius * 0.55, uRadius, d);
  float scanY = uCenter.y + uRadius * sin(uTime * 1.7);
  uv += vec3(0.42, 0.3, 0.85) * exp(-pow((px.y - scanY) / 2.0, 2.0)) * 0.22;
  vec3 col = mix(base, uv, inside);
  float on = step(2.0, uRadius);
  // ring + soft violet glow outside it
  float ring = exp(-pow((d - uRadius) / 2.4, 2.0));
  float ring2 = exp(-pow((d - uRadius - 6.0) / 1.1, 2.0)) * 0.35;
  col = mix(col, vec3(0.86, 0.8, 1.0), (ring + ring2) * on);
  col += vec3(0.45, 0.3, 0.95) * exp(-max(d - uRadius, 0.0) / 22.0) * (1.0 - inside) * 0.2 * on;
  // "protected" — a soft sage light sweeping across
  float x = vUv.x + (vUv.y - 0.5) * 0.25 - uSweep;
  float band = exp(-x * x * 90.0);
  col = mix(col, vec3(0.62, 0.82, 0.68), band * 0.4);
  col += vec3(1.0) * exp(-x * x * 1400.0) * 0.18;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

type Comp = { scene: THREE.Scene; cam: THREE.Camera; mat: THREE.ShaderMaterial; geo: THREE.PlaneGeometry; uvMat: THREE.MeshLambertMaterial };

const makeComp = (): Comp => {
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tNormal: { value: null },
      tUv: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uCenter: { value: new THREE.Vector2(0, 0) },
      uRadius: { value: 0 },
      uSweep: { value: -2 },
      uTime: { value: 0 },
    },
  });
  const geo = new THREE.PlaneGeometry(2, 2);
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geo, mat));
  const uvMat = new THREE.MeshLambertMaterial({ color: "#4b3190", emissive: "#160b31" });
  return { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat, geo, uvMat };
};

const NORMAL_BG = new THREE.Color("#efe7d6");
const UV_BG = new THREE.Color("#120a24");

/** frames the kitchen for any stage shape (tall on phones, wider on desktop) */
function Rig({ tall, phone, desk }: { tall: boolean; phone: PhoneFrame; desk?: DeskFrame }) {
  useFrame(({ camera, size }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const a = size.width / size.height;
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const want = tall ? phone.half : (desk?.half ?? 3.85);
    const d = Math.max(want / (half * a), (tall ? 2.4 : 2.75) / half);
    // phones frame the busy part of the kitchen (sink → fridge) a little closer
    const x = tall ? phone.x : 0;
    cam.position.set(x, 1.75 + d * 0.16, -1.1 + d);
    cam.lookAt(x, tall ? phone.lookY : (desk?.lookY ?? 1.8), -1.3);
  });
  return null;
}

/** Paints the HTML overlay (pins + lens tag) each frame — owned by LensCanvas, which owns those elements */
type PaintOverlay = (spots: readonly (readonly [number, number])[], lens: { cx: number; cy: number; r: number }, t: number) => void;

function LensPass({ clockRef, lensRef, paintOverlay, tall, spotList }: { clockRef: Clock; lensRef: Lens; paintOverlay: PaintOverlay; tall: boolean; spotList: V3[] }) {
  const normal = useFBO({ samples: 4 });
  const uvT = useFBO({ samples: 4 });
  const comp = useRef<Comp | null>(null);
  const state = useRef({ cx: -1, cy: 0, r: 0 });
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(
    () => () => {
      const c = comp.current;
      if (!c) return;
      c.mat.dispose();
      c.geo.dispose();
      c.uvMat.dispose();
    },
    []
  );

  useFrame(({ gl, scene, camera, size, clock }, dt) => {
    if (!comp.current) comp.current = makeComp();
    const c = comp.current;
    const s = state.current;
    const t = clockRef.current?.t ?? 0;
    const w = size.width;
    const h = size.height;

    // where each hiding spot is on screen
    const spots = spotList.map((p) => {
      v.set(p[0], p[1], p[2]).project(camera);
      return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h] as const;
    });

    // ── the lens: follows the visitor's pointer, otherwise plays the inspection by itself ──
    let tx: number;
    let ty: number;
    const lens = lensRef.current;
    const manual = lens && performance.now() < lens.manualUntil;
    if (manual && lens) {
      tx = lens.x * w;
      ty = lens.y * h;
    } else if (t < STEP) {
      tx = w * (0.5 + 0.3 * Math.sin(t * 1.25 - 1.3));
      ty = h * (0.5 + 0.15 * Math.sin(t * 2.3 + 0.4));
    } else if (t < STEP * 3) {
      const local = t < STEP * 2 ? (t - STEP) / 0.75 : (t - STEP * 2) / 0.75;
      const i = Math.min(spots.length - 1, Math.floor(local));
      [tx, ty] = spots[i];
    } else {
      tx = w * 0.5;
      ty = h * 0.5;
    }
    if (!manual) {
      // keep most of the lens on the stage while it plays by itself
      const m = Math.max(s.r, 40) * (tall ? 0.95 : 0.8);
      tx = Math.min(w - m, Math.max(m, tx));
      ty = Math.min(h - m, Math.max(m, ty));
    }
    if (s.cx < 0) {
      s.cx = tx;
      s.cy = ty;
    }
    const k = 1 - Math.exp(-dt * (manual ? 14 : 5.5));
    s.cx = lerp(s.cx, tx, k);
    s.cy = lerp(s.cy, ty, k);
    const base = Math.min(150, Math.max(64, Math.min(w, h) * (tall ? 0.24 : 0.2)));
    const target = base * span(t, 0, 0.45) * (1 - span(t, STEP * 3, STEP * 3 + 0.45));
    s.r = lerp(s.r, target, 1 - Math.exp(-dt * 10));

    // ── pins over the hiding spots + the lens tag (HTML, painted by the owner) ──
    paintOverlay(spots, s, t);

    // ── 1. the normal kitchen ──
    gl.setRenderTarget(normal);
    gl.setClearColor(NORMAL_BG, 1);
    gl.clear();
    camera.layers.set(0);
    camera.layers.enable(NORMAL_ONLY);
    gl.render(scene, camera);

    // ── 2. the UV kitchen: everything violet, then the glowing layer on top ──
    gl.setRenderTarget(uvT);
    gl.setClearColor(UV_BG, 1);
    gl.clear();
    camera.layers.set(0);
    scene.overrideMaterial = c.uvMat;
    gl.render(scene, camera);
    scene.overrideMaterial = null;
    camera.layers.set(UV_LAYER);
    const auto = gl.autoClear;
    gl.autoClear = false;
    gl.render(scene, camera);
    gl.autoClear = auto;
    camera.layers.set(0);

    // ── 3. the lens composite on screen ──
    gl.setRenderTarget(null);
    const u = c.mat.uniforms;
    u.tNormal.value = normal.texture;
    u.tUv.value = uvT.texture;
    u.uRes.value.set(w, h);
    u.uCenter.value.set(s.cx, h - s.cy);
    u.uRadius.value = s.r;
    u.uTime.value = clock.elapsedTime;
    const sw = (t - STEP * 3 - 0.3) / 1.4;
    u.uSweep.value = sw > 0 && sw < 1 ? lerp(-0.35, 1.35, sw) : -2;
    gl.render(c.scene, c.cam);
  }, 1);

  return null;
}

export default function LensCanvas({
  pest,
  clockRef,
  lensRef,
  active,
  tall,
  lensLabel,
}: {
  pest: PestId;
  clockRef: Clock;
  lensRef: Lens;
  active: boolean;
  tall: boolean;
  lensLabel: string;
}) {
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const pinState = useRef<string[]>([]);
  const tag = useRef<HTMLDivElement>(null);
  const { Scene, spots, phone, desk } = SCENES[pest] ?? SCENES.cockroach!;

  // pins: found during Detect, safe once treated · tag: rides on top of the lens
  const paintOverlay = useCallback<PaintOverlay>((screenSpots, lens, t) => {
    pins.current.forEach((el, i) => {
      if (!el) return;
      const [px, py] = screenSpots[i] ?? [0, 0];
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      const st = t < foundAt(i) ? "off" : t < safeAt(i) ? "found" : "safe";
      if (pinState.current[i] !== st) {
        pinState.current[i] = st;
        el.dataset.s = st;
      }
    });
    const el = tag.current;
    if (el) {
      el.style.transform = `translate3d(${lens.cx.toFixed(1)}px, ${(lens.cy - lens.r - 12).toFixed(1)}px, 0)`;
      el.style.opacity = String(Math.min(1, Math.max(0, (lens.r - 30) / 30)));
    }
  }, []);

  return (
    <div className="absolute inset-0">
      <Canvas
        flat
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 36, near: 0.1, far: 80, position: [0, 3, 9] }}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      >
        <Rig tall={tall} phone={phone} desk={desk} />
        <hemisphereLight args={["#fffaf0", "#dfe8e0", 2.1]} />
        <directionalLight position={[3, 6, 6]} intensity={2.2} color="#fff4e2" />
        <Scene clockRef={clockRef} />
        <LensPass clockRef={clockRef} lensRef={lensRef} paintOverlay={paintOverlay} tall={tall} spotList={spots} />
      </Canvas>

      {/* pins over each hiding spot */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {spots.map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              pins.current[i] = el;
            }}
            data-s="off"
            className="group absolute left-0 top-0"
          >
            <div className="relative -translate-x-1/2 -translate-y-[calc(100%+14px)] transition-[opacity,scale] duration-500 group-data-[s=off]:scale-50 group-data-[s=off]:opacity-0">
              <span className="absolute inset-0 rounded-full bg-[#f2b84b] opacity-60 group-data-[s=found]:animate-ping group-data-[s=safe]:hidden" />
              <span className="relative grid size-7 place-items-center rounded-full bg-[#f2b84b] font-display text-[12px] font-extrabold text-[#3a2600] shadow-[0_4px_14px_rgb(0_0_0/0.25)] ring-2 ring-white transition-colors duration-500 group-data-[s=safe]:bg-brand-400 group-data-[s=safe]:text-brand-500 sm:size-8 sm:text-[13px]">
                <span className="group-data-[s=safe]:hidden">{i + 1}</span>
                <Check className="hidden size-4 group-data-[s=safe]:block" strokeWidth={3} />
              </span>
              <span className="absolute left-1/2 top-full h-3 w-0.5 -translate-x-1/2 bg-white/90" />
            </div>
          </div>
        ))}

        {/* "UV inspection" tag riding on the lens */}
        <div ref={tag} className="absolute left-0 top-0 opacity-0">
          <span className="flex -translate-x-1/2 -translate-y-full items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1d1238]/85 px-2.5 py-1 text-[11px] font-bold text-[#e7deff] shadow-[0_6px_18px_rgb(29_18_56/0.35)] ring-1 ring-[#b9a4ff]/40 backdrop-blur-md ta:text-[10px] sm:text-[12px]">
            <ScanSearch className="size-3.5" />
            {lensLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

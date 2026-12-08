"use client";

import { Suspense, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { FADE, SLIDES, cameraAt, depthUrl, localAt, momentAt, photoUrl, project, spanFor, type Progress } from "./photoConfig";
import type { TagLabels } from "./pack";

/*
 * The move, in real photos — each one a "living 3D photo".
 * A shader reads the photo's depth map and shifts near pixels more than far ones as the camera drifts,
 * so the boxes, people and truck separate from the room or street behind them.
 * Labels (tags, #01 stamps, ✓) are plain DOM pinned to spots in the photo and moved to match every frame.
 */

export type PinSlots = RefObject<Map<string, HTMLElement | null>>;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImgA, uDepA, uImgB, uDepB;
uniform vec2 uFocA, uFocB, uOffA, uOffB, uSpan;
uniform float uZoomA, uZoomB, uPlaneA, uPlaneB, uMix;

// screen point s (0–1, y down) → colour of the photo, shifted by depth
vec3 look(sampler2D img, sampler2D dep, vec2 s, vec2 foc, float zoom, vec2 off, float plane) {
  vec2 base = foc + (s - 0.5) * uSpan / zoom;
  vec2 uv = base;
  for (int i = 0; i < 4; i++) {
    float d = texture2D(dep, vec2(uv.x, 1.0 - uv.y)).r;
    uv = base + off * (d - plane);
  }
  uv = clamp(uv, 0.002, 0.998);
  return texture2D(img, vec2(uv.x, 1.0 - uv.y)).rgb;
}

void main() {
  vec2 s = vec2(vUv.x, 1.0 - vUv.y);
  vec3 a = look(uImgA, uDepA, s, uFocA, uZoomA, uOffA, uPlaneA);
  vec3 col = a;
  if (uMix > 0.001) {
    vec3 b = look(uImgB, uDepB, s, uFocB, uZoomB, uOffB, uPlaneB);
    col = mix(a, b, uMix);
  }
  // soft cinematic vignette
  float v = length((s - 0.5) * vec2(1.0, 1.15));
  col *= 1.0 - 0.18 * smoothstep(0.45, 0.9, v);
  gl_FragColor = vec4(col, 1.0);
}`;

const ease = (x: number) => x * x * (3 - 2 * x);

/** keep the frame inside the photo (with a little room for the parallax) */
function fit(cam: ReturnType<typeof cameraAt>, aspect: number) {
  const span = spanFor(aspect);
  const hx = span[0] / (2 * cam.zoom) + 0.025;
  const hy = span[1] / (2 * cam.zoom) + 0.025;
  return {
    ...cam,
    focus: [Math.min(1 - hx, Math.max(hx, cam.focus[0])), Math.min(1 - hy, Math.max(hy, cam.focus[1]))] as [number, number],
  };
}

function Photos({
  progRef,
  tall,
  slotsRef,
  scanRef,
}: {
  progRef: Progress;
  tall: boolean;
  slotsRef: PinSlots;
  scanRef: RefObject<HTMLDivElement | null>;
}) {
  // texture settings are applied in the loaders' onLoad callbacks.
  // Photos stay in their own (sRGB) colours: the shader writes them straight to the screen, no conversion.
  const imgs = useTexture(SLIDES.map(photoUrl), (ts) => {
    (Array.isArray(ts) ? ts : [ts]).forEach((t) => {
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
    });
  });
  const deps = useTexture(SLIDES.map(depthUrl), (ts) => {
    (Array.isArray(ts) ? ts : [ts]).forEach((t) => {
      t.colorSpace = THREE.NoColorSpace;
    });
  });
  const { size } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);
  const tilt = useRef<[number, number]>([0, 0]);

  const uniforms = useMemo(
    () => ({
      uImgA: { value: imgs[0] },
      uDepA: { value: deps[0] },
      uImgB: { value: imgs[0] },
      uDepB: { value: deps[0] },
      uFocA: { value: new THREE.Vector2(0.5, 0.5) },
      uFocB: { value: new THREE.Vector2(0.5, 0.5) },
      uOffA: { value: new THREE.Vector2() },
      uOffB: { value: new THREE.Vector2() },
      uSpan: { value: new THREE.Vector2(1, 1) },
      uZoomA: { value: 1.1 },
      uZoomB: { value: 1.1 },
      uPlaneA: { value: 0.5 },
      uPlaneB: { value: 0.5 },
      uMix: { value: 0 },
    }),
    [imgs, deps]
  );

  useFrame(({ pointer }, dt) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    const aspect = size.width / size.height;
    const span = spanFor(aspect);
    u.uSpan.value.set(span[0], span[1]);

    // desktop: the scene tilts a little toward the mouse
    const k = Math.min(1, dt * 3);
    tilt.current[0] += (pointer.x * 0.014 - tilt.current[0]) * k;
    tilt.current[1] += (-pointer.y * 0.009 - tilt.current[1]) * k;

    const p = progRef.current?.p ?? 0;
    const m = momentAt(p);
    const t = localAt(p);
    const next = (m + 1) % SLIDES.length;
    const fading = t > 1 - FADE;
    const mix = fading ? ease((t - (1 - FADE)) / FADE) : 0;

    const camA = fit(cameraAt(SLIDES[m], t, tall, tilt.current), aspect);
    const camB = fit(cameraAt(SLIDES[next], 0, tall, tilt.current), aspect);
    u.uImgA.value = imgs[m];
    u.uDepA.value = deps[m];
    u.uImgB.value = imgs[next];
    u.uDepB.value = deps[next];
    u.uFocA.value.set(camA.focus[0], camA.focus[1]);
    u.uFocB.value.set(camB.focus[0], camB.focus[1]);
    u.uOffA.value.set(camA.off[0], camA.off[1]);
    u.uOffB.value.set(camB.off[0], camB.off[1]);
    u.uZoomA.value = camA.zoom;
    u.uZoomB.value = camB.zoom;
    u.uPlaneA.value = camA.plane;
    u.uPlaneB.value = camB.plane;
    u.uMix.value = mix;

    // pinned labels follow their spot in the photo
    SLIDES.forEach((s, si) => {
      s.pins.forEach((pin, pi) => {
        const el = slotsRef.current?.get(`${si}-${pi}`);
        if (!el) return;
        const on = si === m && !fading && t >= pin.show[0] && t < pin.show[1];
        if (on) {
          const [x, y] = project(pin, camA, aspect);
          // keep the whole label inside the frame
          const half = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2 + 8;
          const px = Math.min(size.width - half, Math.max(half, x * size.width));
          const py = Math.min(size.height - 18, Math.max(18, y * size.height));
          el.style.transform = `translate(${px}px, ${py}px)`;
        }
        const want = on ? "1" : "0";
        if (el.dataset.on !== want) el.dataset.on = want;
      });
    });

    // Survey: a scan line sweeps down the room
    const scan = scanRef.current;
    if (scan) {
      const a = 0.06;
      const b = 0.62;
      const q = (t - a) / (b - a);
      const show = m === 0 && q > 0 && q < 1;
      scan.style.opacity = show ? String(Math.min(1, q * 6, (1 - q) * 6)) : "0";
      if (show) scan.style.transform = `translateY(${q * size.height}px)`;
    }
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} depthWrite={false} depthTest={false} />
    </mesh>
  );
}

export default function PhotoFilm({
  progRef,
  tall,
  active,
  tags,
  placed,
}: {
  progRef: Progress;
  tall: boolean;
  active: boolean;
  tags: TagLabels;
  placed: string;
}) {
  const slotsRef = useRef(new Map<string, HTMLElement | null>());
  const scanRef = useRef<HTMLDivElement>(null);
  const slot = (id: string) => (el: HTMLElement | null) => {
    slotsRef.current.set(id, el);
  };

  return (
    <>
      {/* first photo underneath — shows while the 3D version loads (or if WebGL isn't available) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl(SLIDES[0])} alt="" aria-hidden className="absolute inset-0 size-full object-cover" />
      <Canvas
        className="!absolute inset-0"
        dpr={[1, 1.75]}
        frameloop={active ? "always" : "never"}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        flat
      >
        <Suspense fallback={null}>
          <Photos progRef={progRef} tall={tall} slotsRef={slotsRef} scanRef={scanRef} />
        </Suspense>
      </Canvas>

      {/* overlays */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* survey scan line */}
        <div ref={scanRef} className="absolute inset-x-0 top-0 opacity-0 will-change-transform">
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#8dbf9f]/30" />
          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-[#d9ffe6] shadow-[0_0_16px_3px_rgb(141_191_159/0.9)]" />
        </div>

        {SLIDES.map((s, si) =>
          s.pins.map((pin, pi) => (
            <span key={`${si}-${pi}`} ref={slot(`${si}-${pi}`)} data-on="0" className="group/p absolute left-0 top-0 will-change-transform">
              <span
                className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap transition-[opacity,scale] duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] group-data-[on=0]/p:scale-50 group-data-[on=0]/p:opacity-0 ${
                  pin.kind === "tag"
                    ? "flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-soft ring-1 ring-brand-500/15 sm:px-3 sm:text-[12.5px] ta:text-[10.5px] ta:sm:text-[11.5px]"
                    : pin.kind === "stamp"
                      ? "rotate-[-6deg] rounded-md border-2 border-cream-100 bg-brand-500 px-1.5 py-0.5 font-display text-[11px] font-extrabold text-cream-100 shadow-glow sm:text-[13px]"
                      : "flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-cream-100 shadow-glow sm:text-[12.5px] ta:text-[10.5px]"
                }`}
              >
                {pin.kind === "tag" && pin.tag && (
                  <>
                    <span className="relative flex size-2">
                      <span className="absolute inset-0 animate-ping rounded-full bg-[#e0894a]/60" />
                      <span className="relative size-2 rounded-full bg-[#e0894a]" />
                    </span>
                    {tags[pin.tag]}
                  </>
                )}
                {pin.kind === "stamp" && pin.text}
                {pin.kind === "check" && (
                  <>
                    <span className="grid size-4 place-items-center rounded-full bg-cream-100 text-[10px] text-brand-500">✓</span>
                    {placed}
                  </>
                )}
              </span>
            </span>
          ))
        )}
      </div>
    </>
  );
}

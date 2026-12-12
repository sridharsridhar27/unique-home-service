import * as THREE from "three";

/*
 * Materials for the construction scenes, all drawn in code (no image files):
 * red clay brick, cement plaster, concrete, the blueprint floor grid, label text,
 * and the "blueprint → real" dissolve that every built part uses.
 */

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function seeded(n: number) {
  let s = n * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** one brick face: fired red clay, darker at the edges, flecks of grit */
export function brickTexture() {
  return canvasTex(256, 96, (g) => {
    const rnd = seeded(7);
    const grd = g.createLinearGradient(0, 0, 256, 96);
    grd.addColorStop(0, "#b8583a");
    grd.addColorStop(0.5, "#c4673f");
    grd.addColorStop(1, "#a94d33");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 96);
    for (let i = 0; i < 900; i++) {
      const v = rnd();
      g.fillStyle = v > 0.6 ? `rgba(80,30,18,${0.1 + rnd() * 0.25})` : `rgba(240,170,120,${0.06 + rnd() * 0.14})`;
      g.fillRect(rnd() * 256, rnd() * 96, 1 + rnd() * 2.5, 1 + rnd() * 2);
    }
    // burnt, rounded edges
    const edge = g.createLinearGradient(0, 0, 0, 96);
    edge.addColorStop(0, "rgba(60,20,10,0.35)");
    edge.addColorStop(0.12, "rgba(60,20,10,0)");
    edge.addColorStop(0.88, "rgba(60,20,10,0)");
    edge.addColorStop(1, "rgba(60,20,10,0.4)");
    g.fillStyle = edge;
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = "rgba(60,20,10,0.3)";
    g.lineWidth = 6;
    g.strokeRect(0, 0, 256, 96);
  });
}

/** cement: grey with fine sand grain */
export function cementTexture(base = "#9d9b93", n = 3) {
  return canvasTex(
    256,
    256,
    (g) => {
      const rnd = seeded(n);
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const v = rnd();
        g.fillStyle = v > 0.5 ? `rgba(60,58,52,${0.05 + rnd() * 0.12})` : `rgba(255,255,250,${0.05 + rnd() * 0.12})`;
        g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
      }
    },
    true
  );
}

/** smooth plaster: warm off-white with soft trowel marks */
export function plasterTexture() {
  return canvasTex(
    512,
    256,
    (g) => {
      const rnd = seeded(13);
      g.fillStyle = "#e8e2d4";
      g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(${rnd() > 0.5 ? "255,255,250" : "150,140,120"},${0.015 + rnd() * 0.03})`;
        g.lineWidth = 14 + rnd() * 30;
        g.beginPath();
        const x = rnd() * 512;
        const y = rnd() * 256;
        g.arc(x, y, 40 + rnd() * 90, rnd() * 6, rnd() * 6 + 1.2);
        g.stroke();
      }
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(120,110,90,${0.04 + rnd() * 0.06})`;
        g.fillRect(rnd() * 512, rnd() * 256, 1, 1);
      }
    },
    true
  );
}

/** the floor of the stage: a dark drafting grid, minor and major lines */
export function gridTexture() {
  const tex = canvasTex(
    512,
    512,
    (g) => {
      g.fillStyle = "#123329";
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "rgba(141,191,159,0.10)";
      g.lineWidth = 1;
      for (let i = 0; i <= 512; i += 32) {
        g.beginPath();
        g.moveTo(i + 0.5, 0);
        g.lineTo(i + 0.5, 512);
        g.moveTo(0, i + 0.5);
        g.lineTo(512, i + 0.5);
        g.stroke();
      }
      g.strokeStyle = "rgba(141,191,159,0.26)";
      g.lineWidth = 2;
      g.strokeRect(1, 1, 510, 510);
    },
    true
  );
  return tex;
}

/** a blueprint label, e.g. "2.16 m" (white-blue text on transparent) */
export function labelTexture(text: string) {
  return canvasTex(256, 64, (g) => {
    g.font = "600 34px ui-monospace, SFMono-Regular, Menlo, monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#a9ecff";
    g.fillText(text, 128, 34);
  });
}

/* ── blueprint → real: parts appear along an axis through a noisy, glowing edge ── */

const NOISE = /* glsl */ `
float bpHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bpNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bpHash(i + vec3(0,0,0)), bpHash(i + vec3(1,0,0)), f.x), mix(bpHash(i + vec3(0,1,0)), bpHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(bpHash(i + vec3(0,0,1)), bpHash(i + vec3(1,0,1)), f.x), mix(bpHash(i + vec3(0,1,1)), bpHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

export type Dissolve = { uP: { value: number }; uMin: { value: number }; uMax: { value: number }; uAxis: { value: THREE.Vector3 } };

/**
 * A standard material that only shows the part up to `uP` (0 → 1) along `axis` between `min` and `max`
 * (in world space), with a hot orange edge where it's turning real.
 */
export function dissolveMaterial(
  params: THREE.MeshStandardMaterialParameters | THREE.MeshPhysicalMaterialParameters,
  axis: THREE.Vector3,
  min: number,
  max: number,
  physical = false
) {
  const mat = physical ? new THREE.MeshPhysicalMaterial(params) : new THREE.MeshStandardMaterial(params);
  const u: Dissolve = { uP: { value: 0 }, uMin: { value: min }, uMax: { value: max }, uAxis: { value: axis.clone().normalize() } };
  mat.userData.dissolve = u;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBpPos;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vBpPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vBpPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vBpPos;
        uniform float uP; uniform float uMin; uniform float uMax; uniform vec3 uAxis;
        ${NOISE}`
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        float bpT = (dot(vBpPos, uAxis) - uMin) / (uMax - uMin);
        float bpN = bpNoise(vBpPos * 16.0) * 0.6 + bpNoise(vBpPos * 48.0) * 0.4;
        float bpCut = bpT * 0.86 + 0.07 + (bpN - 0.5) * 0.14;
        if (bpCut > uP) discard;
        float bpEdge = 1.0 - smoothstep(0.0, 0.03, uP - bpCut);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.55, 0.18) * bpEdge * 2.2 * step(uP, 0.999);`
      );
  };
  return mat;
}

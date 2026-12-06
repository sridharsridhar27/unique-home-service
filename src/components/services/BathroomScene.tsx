"use client";

import { useId, type CSSProperties } from "react";

/*
 * Bathroom cleaning — illustrated bathroom (SVG, 800 × 560), shown until real photos exist.
 *   clean → white tiles with shine, clear mirror, glass shower with highlights, sparkles
 *   dirty → yellow grout, hard-water & rust stains, black mould, foggy spotted mirror,
 *           soap scum on the glass, toilet ring, grimy wet floor (colours dulled by CSS)
 */
type Props = { dirty?: boolean };
const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const STAR = "M0 -14 C2 -4 4 -2 14 0 C4 2 2 4 0 14 C-2 4 -4 2 -14 0 C-4 -2 -2 -4 0 -14Z";

const SPARKS = [
  [180, 150, 1.4, 0], [400, 220, 1.6, 0.6], [600, 300, 1.2, 1.1], [300, 470, 1.5, 0.4],
  [520, 500, 1.2, 1.6], [700, 120, 1.1, 0.9], [215, 300, 1.1, 1.9],
] as const;

export default function BathroomScene({ dirty = false }: Props) {
  const raw = useId();
  const key = raw.replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `bs${key}${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  const grout = dirty ? "#b9a66d" : "#d3ddd6";

  return (
    <svg viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <pattern id={id("tile")} width="56" height="56" patternUnits="userSpaceOnUse">
          <rect width="56" height="56" fill="#f2f6f3" />
          <rect x="1.5" y="1.5" width="53" height="53" rx="3" fill="#f7faf8" />
          <path d="M0 0 H56 M0 0 V56" stroke={grout} strokeWidth={dirty ? 3.5 : 2.5} />
        </pattern>
        <pattern id={id("floorTile")} width="90" height="90" patternUnits="userSpaceOnUse" patternTransform="skewX(-28)">
          <rect width="90" height="90" fill="#dfe6e1" />
          <path d="M0 0 H90 M0 0 V90" stroke={grout} strokeWidth="3" />
        </pattern>
        <linearGradient id={id("glass")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dff0ea" stopOpacity="0.55" />
          <stop offset="1" stopColor="#bcd9cc" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={id("mirror")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef6f3" />
          <stop offset="1" stopColor="#c6ddd2" />
        </linearGradient>
        <linearGradient id={id("glint")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("stain")}>
          <stop offset="0" stopColor="#8a6a2c" stopOpacity="0.6" />
          <stop offset="0.7" stopColor="#8a6a2c" stopOpacity="0.2" />
          <stop offset="1" stopColor="#8a6a2c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("mould")}>
          <stop offset="0" stopColor="#1f2a1f" stopOpacity="0.85" />
          <stop offset="1" stopColor="#1f2a1f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("rust")}>
          <stop offset="0" stopColor="#9a4a1c" stopOpacity="0.75" />
          <stop offset="1" stopColor="#9a4a1c" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id("floorClip")}>
          <rect y="410" width="800" height="150" />
        </clipPath>
        <clipPath id={id("mirrorClip")}>
          <rect x="116" y="96" width="128" height="128" rx="56" />
        </clipPath>
      </defs>

      {/* ── tiled walls + floor ── */}
      <rect width="800" height="410" fill={url("tile")} />
      <rect y="404" width="800" height="8" fill="#c9d3cc" />
      <rect y="410" width="800" height="150" fill={url("floorTile")} />

      {/* frosted window */}
      <rect x="340" y="36" width="130" height="78" rx="8" fill="#173d32" />
      <rect x="348" y="44" width="114" height="62" rx="4" fill="#e9f3ee" />
      <path d="M405 44 V106" stroke="#173d32" strokeWidth="4" />
      {!dirty && <polygon points="352,44 372,44 352,80" fill="#fff" opacity="0.7" />}

      {/* ── mirror + vanity ── */}
      <rect x="108" y="88" width="144" height="144" rx="64" fill="#173d32" />
      <rect x="116" y="96" width="128" height="128" rx="56" fill={url("mirror")} />
      <g clipPath={url("mirrorClip")}>
        {!dirty && (
          <g fill="#fff" opacity="0.6">
            <polygon points="130,96 160,96 116,150 116,120" />
            <polygon points="190,96 202,96 140,224 128,224" opacity="0.6" />
          </g>
        )}
      </g>
      <rect x="96" y="282" width="168" height="122" rx="10" fill="#173d32" />
      <rect x="106" y="300" width="70" height="94" rx="6" fill="#1f4a3d" />
      <rect x="184" y="300" width="70" height="94" rx="6" fill="#1f4a3d" />
      <rect x="166" y="336" width="4" height="22" rx="2" fill="#8dbf9f" />
      <rect x="190" y="336" width="4" height="22" rx="2" fill="#8dbf9f" />
      <rect x="88" y="270" width="184" height="16" rx="6" fill="#f4f1e8" />
      <ellipse cx="180" cy="272" rx="58" ry="9" fill="#e4e9e5" />
      <ellipse cx="180" cy="271" rx="46" ry="6" fill="#cfd9d3" />
      {/* tap */}
      <path d="M180 270 V248 Q180 240 190 240 H204" stroke="#9fb3a8" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="180" cy="252" r="5" fill="#c5d3cb" />
      {/* soap + plant */}
      <rect x="232" y="252" width="16" height="20" rx="5" fill="#8dbf9f" />
      <rect x="236" y="246" width="8" height="7" rx="2" fill="#173d32" />
      <path d="M116 270 C112 250 108 244 102 238 M118 270 C120 250 128 242 136 238 M117 270 V236" stroke="#3e7a5c" strokeWidth="3" fill="none" />
      <rect x="108" y="258" width="20" height="14" rx="4" fill="#fbf9f4" />

      {/* ── shower: tray, head, glass ── */}
      <rect x="320" y="396" width="190" height="16" rx="4" fill="#e9eeea" />
      <path d="M488 120 V160 Q488 172 476 172 H452" stroke="#9fb3a8" strokeWidth="6" fill="none" strokeLinecap="round" />
      <ellipse cx="444" cy="176" rx="22" ry="7" fill="#9fb3a8" />
      <rect x="472" y="250" width="22" height="10" rx="4" fill="#9fb3a8" />
      <rect x="330" y="134" width="8" height="270" rx="3" fill="#9fb3a8" />
      <rect x="338" y="134" width="150" height="270" fill={url("glass")} stroke="#b8cfc4" strokeWidth="2" />
      {!dirty && (
        <g fill="#fff">
          <polygon points="350,134 380,134 338,220 338,170" opacity="0.55" />
          <polygon points="420,134 432,134 352,404 340,404" opacity="0.3" />
        </g>
      )}

      {/* ── toilet ── */}
      <rect x="566" y="244" width="96" height="74" rx="10" fill="#f8faf8" stroke="#d6dfda" strokeWidth="2" />
      <rect x="600" y="252" width="28" height="8" rx="4" fill="#c5d3cb" />
      <path d="M552 318 H676 Q676 356 640 372 L632 408 H596 L588 372 Q552 356 552 318Z" fill="#f8faf8" stroke="#d6dfda" strokeWidth="2" />
      <ellipse cx="614" cy="320" rx="62" ry="10" fill="#e9eeea" stroke="#d6dfda" strokeWidth="2" />
      <ellipse cx="614" cy="321" rx="44" ry="6" fill="#d8e2dc" />

      {/* towel rail + towels */}
      <rect x="690" y="196" width="86" height="6" rx="3" fill="#9fb3a8" />
      <rect x="698" y="200" width="34" height="96" rx="6" fill="#173d32" />
      <rect x="698" y="278" width="34" height="8" fill="#8dbf9f" />
      <rect x="736" y="200" width="32" height="80" rx="6" fill="#c7d9cb" />

      {/* bath mat */}
      <rect x="350" y="470" width="150" height="40" rx="18" fill="#8dbf9f" transform="skewX(-20)" />

      {/* ════ DIRTY ════ */}
      {dirty && (
        <g>
          {/* hard-water + damp stains on tiles */}
          <ellipse cx="300" cy="300" rx="60" ry="80" fill={url("stain")} />
          <ellipse cx="560" cy="160" rx="70" ry="50" fill={url("stain")} />
          <ellipse cx="740" cy="360" rx="60" ry="60" fill={url("stain")} />
          <ellipse cx="60" cy="200" rx="50" ry="70" fill={url("stain")} />
          {/* black mould in corners / along grout */}
          <ellipse cx="20" cy="20" rx="80" ry="50" fill={url("mould")} />
          <ellipse cx="790" cy="30" rx="70" ry="60" fill={url("mould")} />
          <ellipse cx="340" cy="400" rx="40" ry="14" fill={url("mould")} />
          <ellipse cx="500" cy="400" rx="34" ry="12" fill={url("mould")} />
          <g fill="#2a3326" opacity="0.6">
            {[[70, 60], [96, 40], [130, 72], [700, 70], [742, 96], [760, 50], [520, 380], [306, 388]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 2 ? 4 : 6} />
            ))}
          </g>
          {/* rust under the tap + basin ring */}
          <ellipse cx="190" cy="262" rx="14" ry="22" fill={url("rust")} />
          <ellipse cx="180" cy="271" rx="44" ry="5" fill="none" stroke="#9a6a2c" strokeWidth="3" opacity="0.7" />
          {/* mirror: fog + water spots */}
          <g clipPath={url("mirrorClip")}>
            <rect x="116" y="96" width="128" height="128" fill="#d9d2bd" opacity="0.55" />
            {[[140, 130], [200, 150], [170, 190], [220, 120], [150, 200], [210, 200]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={4 + (i % 3) * 2} fill="#fffdf2" opacity="0.6" />
            ))}
          </g>
          {/* soap scum on the shower glass */}
          <g fill="#fbf7e6" opacity="0.55">
            {Array.from({ length: 36 }, (_, i) => (
              <circle key={i} cx={346 + ((i * 37) % 136)} cy={150 + ((i * 53) % 240)} r={2 + (i % 4)} />
            ))}
          </g>
          <rect x="338" y="330" width="150" height="74" fill="#b8a77a" opacity="0.35" />
          {/* toilet stain ring + limescale */}
          <ellipse cx="614" cy="322" rx="38" ry="5" fill="none" stroke="#8a6a2c" strokeWidth="4" opacity="0.75" />
          <path d="M600 372 L604 404 M628 372 L624 404" stroke="#a58a4e" strokeWidth="4" opacity="0.5" />
          {/* grimy floor + puddles */}
          <rect y="410" width="800" height="150" fill="#7f7558" opacity="0.32" />
          <ellipse cx="250" cy="480" rx="80" ry="16" fill="#cfd8cf" opacity="0.35" />
          <ellipse cx="640" cy="520" rx="70" ry="14" fill="#cfd8cf" opacity="0.3" />
          <ellipse cx="560" cy="460" rx="60" ry="14" fill={url("stain")} />
          <g fill="#3a3a2c" opacity="0.45">
            {[[150, 440], [420, 530], [700, 450], [240, 540], [600, 430], [80, 500]].map(([x, y], i) => (
              <path key={i} d={`M${x} ${y} q8 -6 16 0 q-6 8 -16 0`} />
            ))}
          </g>
          {/* hair + tissue on floor */}
          <path d="M300 440 q20 -10 30 4 t26 -2" stroke="#2f2a22" strokeWidth="1.5" fill="none" />
          <circle cx="700" cy="500" r="10" fill="#f4f1e8" stroke="#c9c1ad" strokeWidth="1.5" />
        </g>
      )}

      {/* ════ CLEAN ════ */}
      {!dirty && (
        <g>
          {/* tile shine */}
          <g fill="#fff" opacity="0.35">
            <polygon points="20,20 60,20 0,110 0,60" />
            <polygon points="560,40 590,40 520,200 500,200" />
          </g>
          {/* water beads on the glass */}
          <g fill="#ffffff" opacity="0.8">
            {[[360, 300], [380, 340], [456, 250], [470, 330], [400, 370]].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx="2.5" ry="4" />
            ))}
          </g>
          <g clipPath={url("floorClip")}>
            <rect x="-120" y="410" width="120" height="150" fill={url("glint")} transform="skewX(-28)" className="svc-glint" />
          </g>
          {SPARKS.map(([x, y, s, delay], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d={STAR} fill="#fff" stroke="#8dbf9f" strokeWidth="1.2" className="svc-spark" style={v({ "--sd": `${delay}s` })} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

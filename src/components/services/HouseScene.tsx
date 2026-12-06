"use client";

import { useId, type CSSProperties } from "react";

/*
 * House cleaning — illustrated living room (SVG, 800 × 560).
 * Rendered twice by the wipe card:
 *   clean  → glossy floor with reflection, spinning fan, clear window, sparkles + floor glint
 *   dirty  → the same room plus dust in the sunbeam, cobwebs, stains, footprints,
 *            dusty fan blades, coffee rings, crumbs and paper litter (colours dulled by CSS)
 * Key content sits inside x 120–700 so it survives the "slice" crop on tall phone stages.
 */

type Props = { dirty?: boolean };

const v = (vars: Record<string, string | number>) => vars as CSSProperties;

// floor plank lines converge to a vanishing point above the horizon (y 380)
const PLANKS = Array.from({ length: 19 }, (_, i) => -420 + i * 90);

// dust motes floating in the sunbeam (dirty side) — deterministic positions
const MOTES = [
  [236, 150, 2.6, 0], [262, 214, 1.8, 1.2], [300, 260, 2.2, 2.4], [330, 190, 1.6, 0.6],
  [352, 300, 2.8, 3.1], [388, 348, 1.8, 1.8], [410, 260, 2.2, 4.0], [440, 400, 2.6, 2.9],
  [470, 330, 1.6, 0.3], [276, 330, 2.0, 3.6], [318, 400, 1.6, 1.5], [500, 460, 2.4, 4.4],
  [380, 440, 1.8, 0.9], [224, 260, 1.6, 2.1],
] as const;

// sparkles that pop once the room is spotless
const SPARKS = [
  [196, 118, 1.5, 0], [258, 508, 1.8, 0.5], [470, 402, 1.3, 1.1], [612, 272, 1.2, 0.3],
  [552, 110, 1.1, 1.5], [632, 520, 1.6, 0.8], [372, 300, 1.1, 1.9], [160, 236, 1.1, 1.3],
  [430, 46, 1.2, 0.7], [520, 470, 1.4, 2.1],
] as const;

const STAR = "M0 -14 C2 -4 4 -2 14 0 C4 2 2 4 0 14 C-2 4 -4 2 -14 0 C-4 -2 -2 -4 0 -14Z";

function Sofa() {
  return (
    <g>
      <rect x="350" y="250" width="290" height="82" rx="22" fill="#1f4a3d" />
      <rect x="368" y="262" width="124" height="62" rx="16" fill="#2a5b4c" />
      <rect x="498" y="262" width="124" height="62" rx="16" fill="#2a5b4c" />
      <rect x="345" y="318" width="300" height="46" rx="14" fill="#173d32" />
      <rect x="345" y="318" width="300" height="6" rx="3" fill="#2f6553" />
      <rect x="328" y="286" width="42" height="86" rx="16" fill="#173d32" />
      <rect x="620" y="286" width="42" height="86" rx="16" fill="#173d32" />
      <rect x="380" y="282" width="56" height="44" rx="12" fill="#8dbf9f" transform="rotate(-8 408 304)" />
      <rect x="560" y="284" width="52" height="42" rx="12" fill="#c7d9cb" transform="rotate(7 586 305)" />
      <rect x="354" y="368" width="8" height="12" rx="2" fill="#3a2b1c" />
      <rect x="628" y="368" width="8" height="12" rx="2" fill="#3a2b1c" />
    </g>
  );
}

function Fan({ dirty }: Props) {
  const blade = "M10 -7 L124 -17 Q138 0 124 17 L10 7Z";
  return (
    <g>
      <rect x="428" y="0" width="4" height="20" fill="#173d32" />
      <g transform="translate(430 30) scale(1 0.26)">
        <g className={dirty ? undefined : "svc-fan"}>
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <path d={blade} fill="#f4efe3" stroke="#c9bfa7" strokeWidth="3" />
              {dirty && (
                <>
                  <path d="M16 -9 L122 -18" stroke="#6f6656" strokeWidth="10" strokeLinecap="round" opacity="0.75" />
                  <path d="M30 2 L110 0" stroke="#8a8170" strokeWidth="14" strokeLinecap="round" opacity="0.45" />
                </>
              )}
            </g>
          ))}
        </g>
      </g>
      <ellipse cx="430" cy="27" rx="17" ry="8" fill="#234c40" />
      <ellipse cx="430" cy="24" rx="10" ry="3" fill="#3e7a5c" />
    </g>
  );
}

/** Spider web fanning out from a corner. */
function Web({ x, y, r, from, to }: { x: number; y: number; r: number; from: number; to: number }) {
  const spokes = 6;
  const angles = Array.from({ length: spokes }, (_, i) => ((from + ((to - from) * i) / (spokes - 1)) * Math.PI) / 180);
  const pt = (a: number, rr: number) => `${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
  return (
    <g stroke="#f2efe8" strokeWidth="1.4" fill="none" opacity="0.75">
      {angles.map((a, i) => (
        <path key={i} d={`M${x} ${y} L${pt(a, r)}`} />
      ))}
      {[0.32, 0.56, 0.8, 1].map((k) => (
        <path
          key={k}
          d={angles
            .map((a, i) => {
              if (i === 0) return `M${pt(a, r * k)}`;
              const mid = (angles[i - 1] + a) / 2;
              return `Q${pt(mid, r * k * 0.86)} ${pt(a, r * k)}`;
            })
            .join(" ")}
        />
      ))}
    </g>
  );
}

export default function HouseScene({ dirty = false }: Props) {
  const raw = useId();
  const key = raw.replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `hs${key}${n}`;
  const url = (n: string) => `url(#${id(n)})`;

  return (
    <svg
      viewBox="0 0 800 560"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      aria-hidden
    >
      <defs>
        <linearGradient id={id("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3eee1" />
          <stop offset="1" stopColor="#e6dfcc" />
        </linearGradient>
        <linearGradient id={id("floor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c29567" />
          <stop offset="1" stopColor="#dcb588" />
        </linearGradient>
        <linearGradient id={id("glass")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f7f2" />
          <stop offset="1" stopColor="#cfe3d6" />
        </linearGradient>
        <linearGradient id={id("beam")} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#fff6dc" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("fade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("glint")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("stain")}>
          <stop offset="0" stopColor="#5e4527" stopOpacity="0.55" />
          <stop offset="0.7" stopColor="#5e4527" stopOpacity="0.18" />
          <stop offset="1" stopColor="#5e4527" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("smudge")}>
          <stop offset="0" stopColor="#7b6a49" stopOpacity="0.6" />
          <stop offset="1" stopColor="#7b6a49" stopOpacity="0" />
        </radialGradient>
        <mask id={id("reflMask")}>
          <rect x="300" y="380" width="400" height="80" fill={url("fade")} />
        </mask>
        <clipPath id={id("glassClip")}>
          <rect x="122" y="72" width="156" height="206" rx="6" />
        </clipPath>
        <clipPath id={id("floorClip")}>
          <rect x="0" y="380" width="800" height="180" />
        </clipPath>
      </defs>

      {/* ── Wall ── */}
      <rect width="800" height="380" fill={url("wall")} />
      <rect y="368" width="800" height="14" fill="#d8cdb3" />
      <rect y="368" width="800" height="3" fill="#efe8d8" />

      {/* ── Window with garden view ── */}
      <rect x="110" y="60" width="180" height="230" rx="10" fill="#173d32" />
      <rect x="122" y="72" width="156" height="206" rx="6" fill={url("glass")} />
      <g clipPath={url("glassClip")}>
        <circle cx="236" cy="120" r="18" fill="#fbe7b5" opacity="0.9" />
        <path d="M122 232 Q168 198 212 224 T278 212 V278 H122Z" fill="#8dbf9f" />
        <path d="M122 254 Q180 230 230 252 T278 246 V278 H122Z" fill="#5f9c7a" />
        <circle cx="152" cy="214" r="20" fill="#3e7a5c" />
        <circle cx="170" cy="204" r="16" fill="#4d8a69" />
        <rect x="158" y="220" width="5" height="30" fill="#5a4030" />
        {!dirty && (
          <g fill="#fff" opacity="0.55">
            <polygon points="142,72 170,72 122,142 122,104" />
            <polygon points="206,72 220,72 160,278 146,278" opacity="0.6" />
          </g>
        )}
      </g>
      <rect x="197" y="72" width="6" height="206" fill="#173d32" />
      <rect x="122" y="172" width="156" height="6" fill="#173d32" />
      <rect x="98" y="286" width="204" height="12" rx="4" fill="#d9cfb7" />
      <rect x="98" y="286" width="204" height="3" rx="1.5" fill="#efe8d8" />

      {/* ── Wall art ── */}
      <rect x="400" y="98" width="164" height="108" rx="5" fill="#173d32" />
      <rect x="408" y="106" width="148" height="92" rx="2" fill="#f8f5ec" />
      <circle cx="520" cy="134" r="12" fill="#e8c98a" />
      <path d="M408 184 Q440 140 474 168 T556 150 V198 H408Z" fill="#8dbf9f" />
      <path d="M408 198 Q456 164 500 186 T556 176 V198Z" fill="#3e7a5c" />

      {/* ── Ceiling fan ── */}
      <Fan dirty={dirty} />

      {/* ── Floor ── */}
      <rect y="380" width="800" height="180" fill={url("floor")} />
      <g clipPath={url("floorClip")} stroke="#a97c4f" strokeWidth="1.6" opacity="0.55">
        {PLANKS.map((xb) => (
          <line key={xb} x1={400 + (xb - 400) * 0.42} y1="380" x2={xb} y2="560" />
        ))}
        <line x1="0" y1="430" x2="800" y2="430" opacity="0.35" />
        <line x1="0" y1="492" x2="800" y2="492" opacity="0.35" />
      </g>

      {/* clean-only: mirror-like floor */}
      {!dirty && (
        <>
          <g mask={url("reflMask")} opacity="0.2">
            <g transform="matrix(1 0 0 -1 0 762)">
              <Sofa />
            </g>
          </g>
          <polygon points="60,560 196,380 250,380 140,560" fill="#fff" opacity="0.16" />
          <polygon points="620,560 640,380 668,380 676,560" fill="#fff" opacity="0.1" />
        </>
      )}

      {/* ── Sunbeam from the window ── */}
      <polygon
        points="200,96 290,78 640,560 300,560"
        fill={url("beam")}
        opacity={dirty ? 0.5 : 0.38}
        style={{ mixBlendMode: "screen" }}
      />

      {/* ── Rug ── */}
      <ellipse cx="470" cy="470" rx="226" ry="46" fill="#c7d9cb" />
      <ellipse cx="470" cy="470" rx="200" ry="36" fill="none" stroke="#8dbf9f" strokeWidth="3" strokeDasharray="2 9" />

      {/* ── Sofa ── */}
      <ellipse cx="495" cy="381" rx="176" ry="9" fill="#000" opacity="0.13" />
      <Sofa />

      {/* ── Coffee table ── */}
      <ellipse cx="470" cy="476" rx="104" ry="10" fill="#000" opacity="0.14" />
      <rect x="392" y="434" width="8" height="38" rx="2" fill="#7a5a3a" />
      <rect x="540" y="434" width="8" height="38" rx="2" fill="#7a5a3a" />
      <rect x="376" y="422" width="188" height="15" rx="7" fill="#a97f55" />
      <rect x="380" y="422" width="180" height="4" rx="2" fill="#c9a06f" />
      <rect x="452" y="392" width="24" height="31" rx="9" fill="#fbf9f4" stroke="#c7d9cb" strokeWidth="2" />
      <path d="M464 394 C452 372 440 368 432 362 M464 394 C470 370 480 362 492 356 M464 394 C462 376 466 362 464 350" stroke="#3e7a5c" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="434" cy="362" rx="9" ry="4" fill="#5f9c7a" transform="rotate(-30 434 362)" />
      <ellipse cx="490" cy="357" rx="9" ry="4" fill="#5f9c7a" transform="rotate(25 490 357)" />
      <ellipse cx="464" cy="350" rx="4" ry="9" fill="#8dbf9f" />
      <rect x="500" y="412" width="46" height="10" rx="2" fill="#8dbf9f" />
      <rect x="504" y="403" width="38" height="9" rx="2" fill="#173d32" />

      {/* ── Plant ── */}
      <g>
        <path d="M684 330 C660 290 650 262 640 240 M698 330 C700 282 712 252 722 226 M690 330 C676 300 690 262 694 244 M704 330 C720 300 742 284 756 272" stroke="#2e6a4d" strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="642" cy="244" rx="10" ry="24" fill="#3e7a5c" transform="rotate(-28 642 244)" />
        <ellipse cx="722" cy="230" rx="10" ry="26" fill="#4d8a69" transform="rotate(22 722 230)" />
        <ellipse cx="694" cy="246" rx="9" ry="22" fill="#5f9c7a" transform="rotate(4 694 246)" />
        <ellipse cx="752" cy="274" rx="9" ry="20" fill="#3e7a5c" transform="rotate(55 752 274)" />
        <ellipse cx="664" cy="290" rx="8" ry="18" fill="#5f9c7a" transform="rotate(-50 664 290)" />
        <path d="M668 328 H732 L722 384 H678Z" fill="#ece5d3" />
        <path d="M668 328 H732 L730 338 H670Z" fill="#d8cdb3" />
      </g>

      {/* ════════ DIRTY extras ════════ */}
      {dirty && (
        <g>
          {/* wall stains + damp patch */}
          <ellipse cx="300" cy="150" rx="34" ry="46" fill={url("stain")} />
          <ellipse cx="640" cy="80" rx="70" ry="40" fill={url("stain")} />
          <ellipse cx="760" cy="320" rx="60" ry="50" fill={url("stain")} />
          <ellipse cx="80" cy="340" rx="60" ry="30" fill={url("stain")} />

          {/* cobwebs */}
          <Web x={0} y={0} r={210} from={0} to={90} />
          <Web x={800} y={0} r={170} from={90} to={180} />
          <Web x={290} y={60} r={58} from={-90} to={0} />
          <path d="M430 30 C424 70 436 90 430 120" stroke="#f2efe8" strokeWidth="1.2" fill="none" opacity="0.7" />
          <circle cx="430" cy="122" r="3" fill="#3b3326" />

          {/* window grime */}
          <g clipPath={url("glassClip")}>
            <rect x="122" y="72" width="156" height="206" fill="#8a7a58" opacity="0.28" />
            <ellipse cx="160" cy="110" rx="34" ry="24" fill={url("smudge")} />
            <ellipse cx="246" cy="230" rx="38" ry="28" fill={url("smudge")} />
            <ellipse cx="236" cy="140" rx="22" ry="18" fill={url("smudge")} />
            <path d="M130 150 C170 140 190 170 250 156 M140 210 C170 196 210 220 270 200" stroke="#6b5a3c" strokeWidth="5" opacity="0.25" fill="none" />
          </g>
          <rect x="98" y="286" width="204" height="12" rx="4" fill="#6b5a3c" opacity="0.25" />

          {/* table: coffee rings, dust film, crumbs */}
          <rect x="376" y="422" width="188" height="6" rx="3" fill="#8a7f6a" opacity="0.5" />
          <ellipse cx="412" cy="426" rx="11" ry="3" fill="none" stroke="#4e3620" strokeWidth="1.6" opacity="0.7" />
          <ellipse cx="428" cy="428" rx="9" ry="2.6" fill="none" stroke="#4e3620" strokeWidth="1.4" opacity="0.55" />

          {/* grime film over the floor + whole room */}
          <rect y="380" width="800" height="180" fill="#6f6857" opacity="0.34" />
          <rect width="800" height="560" fill="#4e4029" opacity="0.1" />
          {/* dust settled on the sofa */}
          <g fill="#c4bca9" opacity="0.4">
            <ellipse cx="430" cy="292" rx="44" ry="14" />
            <ellipse cx="562" cy="296" rx="40" ry="12" />
            <ellipse cx="500" cy="330" rx="120" ry="6" />
            <ellipse cx="348" cy="292" rx="14" ry="5" />
            <ellipse cx="642" cy="292" rx="14" ry="5" />
          </g>
          {/* frame hanging crooked shadow + dust on top edge */}
          <rect x="400" y="96" width="164" height="6" fill="#b9b09c" opacity="0.8" />

          {/* floor dirt */}
          <ellipse cx="560" cy="530" rx="90" ry="22" fill={url("stain")} />
          <ellipse cx="380" cy="532" rx="60" ry="14" fill={url("stain")} />
          <ellipse cx="236" cy="452" rx="52" ry="12" fill={url("stain")} />
          <ellipse cx="470" cy="470" rx="226" ry="46" fill="#7a6a4c" opacity="0.22" />
          <g fill="#3f2e1a" opacity="0.62">
            {[
              [150, 548, -24], [188, 528, -18], [214, 500, -30], [252, 486, -20],
              [276, 456, -26], [312, 446, -16], [330, 418, -22], [600, 544, 20], [628, 520, 26], [646, 494, 18],
            ].map(([x, y, r], i) => (
              <ellipse key={i} cx={x} cy={y} rx="6.5" ry="12" transform={`rotate(${r + 60} ${x} ${y})`} />
            ))}
          </g>
          <g fill="#6b4e2c">
            {[
              [380, 488], [396, 494], [520, 492], [540, 486], [566, 498], [446, 502], [584, 482], [360, 476],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.6 : 1.8} />
            ))}
          </g>
          {/* dust bunnies under the sofa */}
          <g fill="#9b9384" stroke="#7c7466" strokeWidth="1.5" strokeDasharray="2 3">
            <circle cx="410" cy="384" r="9" />
            <circle cx="596" cy="386" r="7" />
            <circle cx="690" cy="392" r="6" />
          </g>
          {/* crumpled paper + dry leaves */}
          <g>
            <circle cx="292" cy="522" r="13" fill="#f0ece2" stroke="#b9b09c" strokeWidth="1.5" />
            <path d="M282 518 L292 526 L300 514 M286 530 L296 522" stroke="#b9b09c" strokeWidth="1.3" fill="none" />
            <circle cx="676" cy="540" r="10" fill="#ece6d8" stroke="#b9b09c" strokeWidth="1.5" />
            <ellipse cx="650" cy="396" rx="10" ry="4" fill="#9b6b2c" transform="rotate(-20 650 396)" />
            <ellipse cx="744" cy="400" rx="9" ry="4" fill="#8a5b22" transform="rotate(30 744 400)" />
          </g>

          {/* dust motes drifting in the sunbeam */}
          <g fill="#fff8e2">
            {MOTES.map(([x, y, r, delay], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={r}
                className="svc-mote"
                style={v({ "--sd": `${-delay}s`, "--md": `${5 + (i % 4)}s`, "--mx": `${(i % 2 ? 1 : -1) * (14 + (i % 5) * 4)}px`, "--my": `${-18 - (i % 3) * 8}px` })}
              />
            ))}
          </g>
        </g>
      )}

      {/* ════════ CLEAN extras ════════ */}
      {!dirty && (
        <g>
          {/* glint sweeping across the polished floor */}
          <g clipPath={url("floorClip")}>
            <rect x="-120" y="380" width="120" height="180" fill={url("glint")} transform="skewX(-28)" className="svc-glint" />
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

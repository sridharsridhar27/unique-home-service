"use client";

import { useId, type CSSProperties } from "react";

/*
 * Glass roof cleaning — illustrated (SVG, 800 × 560): looking up at a big pitched glass roof / skylight
 * from inside — steel frame, glass panes, sky behind. Shown until real photos exist
 * (glassRoof-before.webp / glassRoof-after.webp in /public/services).
 *   clean → clear blue sky and clouds through the glass, bright glare streaks, sparkles
 *   dirty → brown dust film, water-run streaks, dry leaves caught on the frames, bird droppings,
 *           green algae along the mullions, cobwebs in the corners, a hazy dull sky
 */
type Props = { dirty?: boolean };
const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const STAR = "M0 -14 C2 -4 4 -2 14 0 C4 2 2 4 0 14 C-2 4 -4 2 -14 0 C-4 -2 -2 -4 0 -14Z";

/* the frame: rafters converge towards a point above the roof (perspective), purlins run across */
const VP = { x: 400, y: -520 };
const BOTTOM = 560;
const RIDGE = 196; // the ridge beam where the two slopes meet
const RAFTERS = [-260, -40, 180, 400, 620, 840, 1060]; // x where each rafter meets the bottom edge
const PURLINS = [RIDGE, 318, 448]; // near slope (ridge → bottom)
const FAR = [0, 104]; // far slope (top → ridge), foreshortened
const at = (xb: number, y: number) => VP.x + ((xb - VP.x) * (y - VP.y)) / (BOTTOM - VP.y);

/** every pane as a quad, row by row */
const ROWS = [...FAR, ...PURLINS, BOTTOM];
const PANES = ROWS.slice(0, -1).flatMap((y0, r) =>
  RAFTERS.slice(0, -1).map((xb, c) => {
    const y1 = ROWS[r + 1];
    const xb2 = RAFTERS[c + 1];
    return { r, c, pts: `${at(xb, y0)},${y0} ${at(xb2, y0)},${y0} ${at(xb2, y1)},${y1} ${at(xb, y1)},${y1}`, y0, y1, x0: at(xb, y1), x1: at(xb2, y1) };
  })
);

const SPARKS = [
  [210, 140, 1.4, 0], [470, 250, 1.6, 0.6], [640, 380, 1.2, 1.1], [300, 420, 1.5, 0.4], [560, 500, 1.2, 1.6], [720, 90, 1.1, 0.9], [120, 330, 1.1, 1.9],
] as const;

/* dirt, placed by hand so it looks natural (in scene coordinates) */
const LEAVES = [
  [150, 312, 0.9, 20], [188, 316, 0.7, -40], [432, 314, 1.0, 70], [470, 320, 0.8, 10], [610, 443, 1.1, -20], [648, 450, 0.8, 50],
  [255, 444, 0.9, 120], [300, 452, 0.7, 30], [520, 192, 0.8, -60], [690, 316, 0.9, 140], [86, 446, 1.0, -80], [760, 448, 0.8, 30],
] as const;
const DROPPINGS = [
  [240, 250, 1.1], [520, 380, 1.3], [660, 260, 0.9], [355, 520, 1.2], [130, 400, 0.9], [590, 150, 0.8],
] as const;

export default function GlassRoofScene({ dirty = false }: Props) {
  const raw = useId();
  const key = raw.replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `gr${key}${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  const frame = dirty ? "#25362d" : "#173d32";

  return (
    <svg viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dirty ? "#9aa7a5" : "#5fb2e8"} />
          <stop offset="0.6" stopColor={dirty ? "#b9bcae" : "#a6d8f5"} />
          <stop offset="1" stopColor={dirty ? "#c9c3aa" : "#e3f3fb"} />
        </linearGradient>
        <radialGradient id={id("sun")}>
          <stop offset="0" stopColor="#fffbe8" stopOpacity="1" />
          <stop offset="0.3" stopColor="#fff3c4" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("glare")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* dust film: thicker towards the lower edge of each slope, where rain leaves it */}
        <linearGradient id={id("dust")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a7a58" stopOpacity="0.35" />
          <stop offset="0.7" stopColor="#7a6a48" stopOpacity="0.55" />
          <stop offset="1" stopColor="#5e5038" stopOpacity="0.78" />
        </linearGradient>
        <radialGradient id={id("ring")}>
          <stop offset="0.55" stopColor="#6e6042" stopOpacity="0" />
          <stop offset="0.8" stopColor="#6e6042" stopOpacity="0.55" />
          <stop offset="1" stopColor="#6e6042" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id("glass")}>
          {PANES.map((p) => (
            <polygon key={`${p.r}-${p.c}`} points={p.pts} />
          ))}
        </clipPath>
      </defs>

      {/* sky through the roof */}
      <rect width="800" height="560" fill={url("sky")} />
      {!dirty && <circle cx="640" cy="70" r="150" fill={url("sun")} />}
      <g opacity={dirty ? 0.35 : 0.95}>
        {[
          [170, 120, 90, 26], [250, 104, 60, 22], [560, 260, 110, 30], [650, 240, 70, 24], [320, 400, 120, 32], [420, 384, 70, 22], [90, 470, 80, 24],
        ].map(([cx, cy, rx, ry], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="#ffffff" />
        ))}
      </g>

      {/* the glass itself: a faint tint, and on the clean side bright glare streaks */}
      <g clipPath={url("glass")}>
        <rect width="800" height="560" fill={dirty ? "#a2a080" : "#dff1ea"} opacity={dirty ? 0.25 : 0.18} />
        {!dirty &&
          [
            [-40, 0.9], [230, 0.6], [520, 0.8],
          ].map(([x, o], i) => <rect key={i} x={x} y="-60" width="110" height="720" fill={url("glare")} opacity={o} transform={`rotate(24 ${x} 0)`} />)}
        {dirty && (
          <>
            <rect width="800" height="560" fill={url("dust")} />
            {/* rain runs down each slope, dragging dirt */}
            {PANES.map((p) =>
              [0.2, 0.45, 0.7].map((f, k) => {
                const x = p.x0 + (p.x1 - p.x0) * f;
                return (
                  <path
                    key={`${p.r}-${p.c}-${k}`}
                    d={`M${x - (k - 1) * 4} ${p.y0 + 10} q ${(k - 1) * 5} ${(p.y1 - p.y0) * 0.5} ${(k - 1) * 2} ${p.y1 - p.y0 - 14}`}
                    stroke="#4f432c"
                    strokeOpacity={0.28}
                    strokeWidth={3 + ((p.c + k) % 3)}
                    strokeLinecap="round"
                    fill="none"
                  />
                );
              })
            )}
            {/* dried water rings */}
            {[
              [180, 200, 34], [460, 290, 40], [700, 410, 30], [330, 480, 36], [600, 520, 28],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill={url("ring")} />
            ))}
            {/* bird droppings */}
            {DROPPINGS.map(([x, y, s], i) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                <path d="M-10 -2 C-14 -10 -2 -14 4 -9 C12 -12 16 -2 10 4 C12 12 0 14 -4 8 C-12 10 -16 4 -10 -2Z" fill="#f1efe6" opacity="0.92" />
                <circle cx="2" cy="0" r="3" fill="#6b5f4a" opacity="0.6" />
                <circle cx="14" cy="10" r="2.5" fill="#f1efe6" opacity="0.85" />
              </g>
            ))}
          </>
        )}
      </g>

      {/* dry leaves caught along the purlins (seen from below: dark silhouettes) */}
      {dirty &&
        LEAVES.map(([x, y, s, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
            <path d="M-22 0 C-12 -12 12 -12 22 0 C12 12 -12 12 -22 0Z" fill={i % 3 ? "#5a3f22" : "#6e5a2a"} opacity="0.9" />
            <path d="M-22 0 L22 0" stroke="#3a2814" strokeWidth="1.6" />
          </g>
        ))}

      {/* the frame */}
      <g stroke={frame} strokeLinecap="square">
        {RAFTERS.map((xb) => (
          <line key={xb} x1={at(xb, 0)} y1={0} x2={xb} y2={BOTTOM} strokeWidth={dirty ? 13 : 12} />
        ))}
        {[...FAR, ...PURLINS].map((y) => (
          <line key={y} x1={0} y1={y} x2={800} y2={y} strokeWidth={y === RIDGE ? 22 : 10 + (y / 560) * 6} />
        ))}
      </g>
      {/* a light edge on the frame */}
      {!dirty && (
        <g stroke="#3f7a62" strokeOpacity="0.8">
          {[...FAR, ...PURLINS].map((y) => (
            <line key={y} x1={0} y1={y - (y === RIDGE ? 10 : 5)} x2={800} y2={y - (y === RIDGE ? 10 : 5)} strokeWidth="2" />
          ))}
        </g>
      )}

      {/* algae along the mullions + cobwebs in the corners */}
      {dirty && (
        <>
          <g stroke="#4f6a2a" strokeOpacity="0.55" strokeLinecap="round" fill="none">
            {PURLINS.slice(1).map((y) => (
              <path key={y} d={`M0 ${y - 9} Q 120 ${y - 15} 240 ${y - 9} T 480 ${y - 10} T 800 ${y - 9}`} strokeWidth="7" />
            ))}
            {RAFTERS.map((xb, i) => (
              <line key={xb} x1={at(xb, 330) + 7} y1={330} x2={xb + 9} y2={BOTTOM} strokeWidth={4 + (i % 2) * 2} />
            ))}
          </g>
          {[
            [at(-40, RIDGE) + 6, RIDGE + 10, 1],
            [at(620, PURLINS[1]) - 6, PURLINS[1] + 6, -1],
          ].map(([x, y, sx], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${sx} 1)`} stroke="#ece8dc" strokeOpacity="0.75" strokeWidth="1.1" fill="none">
              {[0, 22, 45, 68].map((a) => (
                <line key={a} x1="0" y1="0" x2={70 * Math.cos((a * Math.PI) / 180)} y2={70 * Math.sin((a * Math.PI) / 180)} />
              ))}
              {[18, 34, 52].map((r) => (
                <path key={r} d={`M${r} 0 Q ${r * 0.8} ${r * 0.45} ${r * 0.7} ${r * 0.7} Q ${r * 0.4} ${r * 0.85} 0 ${r}`} />
              ))}
            </g>
          ))}
        </>
      )}

      {/* clean: sparkles twinkle on the glass */}
      {!dirty &&
        SPARKS.map(([x, y, s, d], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d={STAR} fill="#fff" stroke="#8dbf9f" strokeWidth="1.2" className="svc-spark" style={v({ "--sd": `${d}s` })} />
          </g>
        ))}
    </svg>
  );
}

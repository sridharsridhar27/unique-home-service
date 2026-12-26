/** Shifting: the truck drives past a scrolling street of little houses. */
export default function MoveStage() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_10%,#2a5f4c,#0f2b23_75%)]">
      {/* moon-ish glow */}
      <div className="absolute right-[14%] top-[12%] size-10 rounded-full bg-cream-300/30 blur-md" />
      {/* street of houses (two copies scrolling) */}
      <div className="absolute inset-x-0 bottom-[30%] flex w-max motion-safe:animate-[ov-street_14s_linear_infinite]">
        <Street />
        <Street />
      </div>
      {/* road */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-[#0b221c]">
        <div className="absolute inset-x-0 top-[38%] h-[3px] bg-[repeating-linear-gradient(90deg,rgb(245_242_233/0.5)_0_22px,transparent_22px_44px)] bg-size-[44px_100%] motion-safe:animate-[ov-road_0.6s_linear_infinite]" />
      </div>
      {/* truck */}
      <div className="absolute bottom-[17%] left-1/2 w-[46%] -translate-x-1/2 motion-safe:animate-[ov-bob_0.5s_ease-in-out_infinite_alternate]">
        <TruckSvg />
      </div>
    </div>
  );
}

function Street() {
  // simple house silhouettes in sage tones
  const houses = [
    [0, 46, 38, "#3e7a5c"],
    [52, 60, 30, "#5e9676"],
    [96, 40, 44, "#2f6553"],
    [150, 54, 34, "#4d8a6a"],
    [214, 44, 40, "#3e7a5c"],
    [268, 62, 28, "#5e9676"],
  ] as const;
  return (
    <svg viewBox="0 0 340 80" className="h-[clamp(70px,22vw,96px)] w-auto shrink-0">
      {houses.map(([x, w, h, c], i) => (
        <g key={i} fill={c}>
          <rect x={x} y={80 - h} width={w} height={h} rx="2" />
          <polygon points={`${x - 3},${80 - h} ${x + w / 2},${80 - h - 16} ${x + w + 3},${80 - h}`} />
          <rect x={x + w * 0.2} y={80 - h + 8} width="8" height="8" rx="1" fill="#f5f2e9" opacity={i % 2 ? 0.55 : 0.85} />
          <rect x={x + w * 0.6} y={80 - h + 8} width="8" height="8" rx="1" fill="#f5f2e9" opacity={i % 2 ? 0.85 : 0.4} />
        </g>
      ))}
      {[30, 130, 250].map((x) => (
        <g key={x}>
          <rect x={x + 5} y="64" width="3" height="16" fill="#6b5236" />
          <circle cx={x + 6.5} cy="60" r="9" fill="#8dbf9f" opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}

function TruckSvg() {
  return (
    <svg viewBox="0 0 200 104" className="w-full drop-shadow-[0_12px_18px_rgb(0_0_0/0.45)]">
      {/* cargo box */}
      <rect x="4" y="6" width="122" height="72" rx="7" fill="#f5f2e9" />
      <rect x="4" y="52" width="122" height="8" fill="#8dbf9f" />
      {/* boxes peeking through the window */}
      <rect x="16" y="16" width="98" height="30" rx="4" fill="#173d32" opacity="0.12" />
      <rect x="22" y="24" width="20" height="18" rx="2" fill="#caa271" />
      <rect x="46" y="20" width="24" height="22" rx="2" fill="#caa271" />
      <rect x="74" y="26" width="18" height="16" rx="2" fill="#caa271" />
      <rect x="96" y="22" width="12" height="20" rx="2" fill="#3e7a5c" />
      {/* cab */}
      <path d="M130 30 h34 a8 8 0 0 1 7 4 l22 30 a8 8 0 0 1 2 5 v9 H130 z" fill="#8dbf9f" />
      <path d="M140 38 h22 l16 22 h-38 z" fill="#0f2b23" opacity="0.75" />
      <rect x="190" y="68" width="6" height="5" rx="1" fill="#fff3c4" />
      {/* chassis + wheels */}
      <rect x="4" y="76" width="192" height="8" rx="3" fill="#0b221c" />
      {[36, 98, 168].map((cx) => (
        <g key={cx} className="origin-center motion-safe:animate-[ov-wheel_0.5s_linear_infinite]" style={{ transformBox: "fill-box" }}>
          <circle cx={cx} cy="86" r="14" fill="#141b18" />
          <circle cx={cx} cy="86" r="6" fill="#c7d9cb" />
          <rect x={cx - 1} y="74" width="2" height="24" fill="#141b18" opacity="0.6" />
        </g>
      ))}
    </svg>
  );
}

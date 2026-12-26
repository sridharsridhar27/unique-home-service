"use client";

import { useId } from "react";

/** Construction: a house drawn as a blueprint rises into the real thing behind a glowing build line. */
export default function BlueprintStage() {
  const brick = useId(); // unique pattern id, safe if the card ever renders twice
  const house = (real: boolean) => (
    <svg viewBox="0 0 200 140" className="absolute inset-0 size-full" fill="none">
      <defs>
        <pattern id={brick} width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="12" height="6" fill="#b85a3a" />
          <path d="M0 6H12M6 0V3M0 3H12M0 3V6M12 3V6" stroke="#8e4129" strokeWidth="0.6" />
        </pattern>
      </defs>
      {real ? (
        <>
          <rect x="40" y="62" width="120" height="68" fill={`url(#${brick})`} />
          <rect x="40" y="62" width="120" height="68" fill="#e8e2d4" opacity="0.92" />
          <path d="M30 64 100 20 170 64Z" fill="#173d32" />
          <path d="M30 64 100 20 170 64" stroke="#8dbf9f" strokeWidth="1.2" />
          <rect x="89" y="94" width="22" height="36" rx="1.5" fill="#7a4e33" />
          <circle cx="106" cy="113" r="1.3" fill="#d8c08a" />
          {[54, 124].map((x) => (
            <g key={x}>
              <rect x={x} y="76" width="22" height="18" fill="#c9ddd5" stroke="#ffffff" strokeWidth="1.6" />
              <path d={`M${x + 11} 76V94`} stroke="#ffffff" strokeWidth="1.2" />
            </g>
          ))}
          <rect x="34" y="130" width="132" height="4" fill="#b4b1a7" />
        </>
      ) : (
        <g stroke="#7fe3ff" strokeWidth="0.8" opacity="0.9">
          <rect x="40" y="62" width="120" height="68" />
          <path d="M30 64 100 20 170 64Z" />
          <rect x="89" y="94" width="22" height="36" />
          <rect x="54" y="76" width="22" height="18" />
          <rect x="124" y="76" width="22" height="18" />
          <path d="M40 137H160M40 134V140M160 134V140M33 62V130M30 62H36M30 130H36" strokeWidth="0.6" />
          <path d="M40 76H160M40 94H160M40 112H160" strokeDasharray="2 2" strokeWidth="0.4" opacity="0.6" />
        </g>
      )}
    </svg>
  );
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      <div className="absolute inset-0 bg-[linear-gradient(rgb(127_227_255/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(127_227_255/0.07)_1px,transparent_1px)] bg-size-[22px_22px]" />
      <div className="absolute inset-[14%_12%_6%]">
        {house(false)}
        <div className="absolute inset-0 [clip-path:inset(0_0_0_0)] motion-safe:animate-[ov-build_6s_ease-in-out_infinite]">{house(true)}</div>
        <div className="absolute inset-x-[10%] h-0.5 bg-[#ffd29a] shadow-[0_0_14px_3px_rgb(255_160_70/0.85)] [top:0%] [opacity:0] motion-safe:animate-[ov-build-line_6s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}

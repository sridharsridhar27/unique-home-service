import { cn } from "@/lib/utils";

/**
 * Events: a camera viewfinder cycles through the three occasions — Birthday, Wedding, Housewarming — with a
 * flash as each one is "shot". All coordinates are whole numbers so the server and browser HTML match exactly.
 */
const r0 = (v: number) => Math.round(v);
const twinkle = "motion-safe:animate-[ov-ev-twinkle_1.6s_ease-in-out_infinite]";

function BirthdayScene() {
  const flags = ["#e7b84a", "#ef9fb0", "#8dbf9f", "#f5efe0"];
  const balloons: [number, number, string][] = [
    [62, 96, "#ef9fb0"],
    [86, 80, "#e7b84a"],
    [48, 70, "#8dbf9f"],
    [338, 96, "#e7b84a"],
    [314, 80, "#ef9fb0"],
    [352, 70, "#f5efe0"],
  ];
  return (
    <>
      <path d="M14 36 Q200 70 386 36" stroke="#d8cfbd" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 30 + i * 31;
        const y = r0(38 + Math.sin((i / 11) * Math.PI) * 14);
        return <polygon key={i} points={`${x - 10},${y} ${x + 10},${y} ${x},${y + 20}`} fill={flags[i % 4]} />;
      })}
      <rect x="112" y="74" width="176" height="104" rx="6" fill="#123228" stroke="#e7b84a" strokeWidth="3" />
      <text x="200" y="116" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="30" fill="#f0c468">
        Happy
      </text>
      <text x="200" y="152" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="26" fill="#e7b84a">
        BIRTHDAY
      </text>
      {balloons.map(([x, y, c], i) => (
        <g key={i}>
          <path d={`M${x} ${y + 18} Q${x + (x < 200 ? 8 : -8)} ${y + 60} ${x < 200 ? 74 : 326} 226`} stroke="#d8cfbd" strokeWidth="1" fill="none" />
          <ellipse cx={x} cy={y} rx="15" ry="18" fill={c} />
          <ellipse cx={x - 5} cy={y - 6} rx="4" ry="6" fill="#ffffff" opacity="0.35" />
        </g>
      ))}
      {/* cake */}
      <rect x="146" y="226" width="108" height="32" rx="3" fill="#f5efe0" />
      <rect x="170" y="202" width="60" height="24" rx="3" fill="#fbf6ec" />
      <rect x="181" y="186" width="38" height="16" rx="3" fill="#ef9fb0" />
      <rect x="170" y="212" width="60" height="4" fill="#e7b84a" />
      {[190, 200, 210].map((x, i) => (
        <g key={x}>
          <rect x={x - 1.5} y="176" width="3" height="10" fill={i === 1 ? "#8dbf9f" : "#f5efe0"} />
          <ellipse cx={x} cy="171" rx="3" ry="5" fill="#ffcf5a" className={twinkle} style={{ animationDelay: `${i * 300}ms`, transformOrigin: `${x}px 174px` }} />
        </g>
      ))}
    </>
  );
}

function WeddingScene() {
  const strands = [114, 126, 138, 262, 274, 286];
  return (
    <>
      {/* banana trees */}
      {[40, 360].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="120" width="8" height="140" fill="#7e9b4a" />
          {[-50, -20, 20, 50].map((a) => (
            <ellipse key={a} cx={x + r0(Math.sin((a * Math.PI) / 180) * 26)} cy="116" rx="30" ry="7" fill="#4f9a3a" transform={`rotate(${a} ${x} 120)`} />
          ))}
        </g>
      ))}
      {/* backdrop with a gold mandala */}
      <rect x="104" y="72" width="192" height="168" fill="#7a1427" />
      <circle cx="200" cy="140" r="42" fill="none" stroke="#e7b84a" strokeWidth="2" />
      <circle cx="200" cy="140" r="26" fill="none" stroke="#e7b84a" strokeWidth="1.5" />
      <circle cx="200" cy="140" r="7" fill="#e7b84a" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={r0(200 + Math.cos(a) * 34)} cy={r0(140 + Math.sin(a) * 34)} r="4" fill="#e7b84a" />;
      })}
      {/* pillars + canopy */}
      <rect x="92" y="66" width="10" height="194" fill="#f7efdc" />
      <rect x="298" y="66" width="10" height="194" fill="#f7efdc" />
      <path d="M84 70 Q200 22 316 70 Z" fill="#a3213a" />
      <path d="M84 70 Q200 22 316 70" stroke="#e7b84a" strokeWidth="3" fill="none" />
      {/* marigold + jasmine garland curtains */}
      {strands.map((x, k) =>
        Array.from({ length: 16 }, (_, i) => (
          <circle key={`${k}-${i}`} cx={x} cy={80 + i * 9} r="3.6" fill={Math.floor(i / 2) % 3 === 2 ? "#fff7e8" : i % 2 ? "#f6c343" : "#f28c28"} />
        ))
      )}
      {/* the couple's seats */}
      {[160, 240].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 196 Q${x} 150 ${x + 24} 196 Z`} fill="#e7b84a" />
          <rect x={x - 22} y="196" width="44" height="46" rx="4" fill="#a3213a" />
          <rect x={x - 22} y="214" width="44" height="5" fill="#c2263b" />
        </g>
      ))}
    </>
  );
}

function HousewarmingScene() {
  return (
    <>
      {/* house front */}
      <polygon points="118,112 200,52 282,112" fill="#c96f45" />
      <rect x="134" y="112" width="132" height="146" fill="#f5efe0" />
      <text x="200" y="146" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="17" fill="#b9862a">
        Welcome Home
      </text>
      <rect x="180" y="166" width="40" height="92" rx="2" fill="#ffd98a" />
      <rect x="180" y="166" width="20" height="92" fill="#7a4e33" />
      {/* mango-leaf thoranam over the door */}
      <line x1="170" y1="160" x2="230" y2="160" stroke="#7a4e33" strokeWidth="2" />
      {Array.from({ length: 7 }, (_, i) => {
        const x = 174 + i * 9;
        return <polygon key={i} points={`${x - 4},160 ${x + 4},160 ${x},176`} fill="#3f7d2e" />;
      })}
      {/* marigold garlands down the door frame */}
      {[176, 224].map((x) => Array.from({ length: 10 }, (_, i) => <circle key={`${x}-${i}`} cx={x} cy={170 + i * 9} r="3.4" fill={i % 2 ? "#f6c343" : "#f28c28"} />))}
      {/* brass lamps */}
      {[110, 290].map((x, li) => (
        <g key={x}>
          <ellipse cx={x} cy="258" rx="14" ry="4" fill="#c9952e" />
          <rect x={x - 2} y="210" width="4" height="48" fill="#c9952e" />
          <path d={`M${x - 14} 210 Q${x} 220 ${x + 14} 210 Z`} fill="#c9952e" />
          {[-9, 0, 9].map((dx, i) => (
            <ellipse key={dx} cx={x + dx} cy="204" rx="2.5" ry="5" fill="#ffcf5a" className={twinkle} style={{ animationDelay: `${(li * 3 + i) * 200}ms`, transformOrigin: `${x + dx}px 208px` }} />
          ))}
        </g>
      ))}
    </>
  );
}

/** The three occasions, in the same order as EVENT_IDS */
const SCENES = [BirthdayScene, WeddingScene, HousewarmingScene];

export default function PartyStage({ labels }: { labels: readonly string[] }) {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_15%,#2a5f4c,#0f2b23_75%)]">
      {/* the floor runs the full width of the card */}
      <div className="absolute inset-x-0 bottom-0 h-[14%] bg-[#20463a]" />
      {/* the three occasions, one after another */}
      {SCENES.map((Scene, i) => (
        <div key={i} className="absolute inset-0 opacity-0 motion-safe:animate-[ov-ev-scene_12s_ease-in-out_infinite] motion-reduce:first:opacity-100" style={{ animationDelay: `${i * 4}s` }}>
          <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full" fill="none">
            {/* kolam on the floor in front of every occasion */}
            <ellipse cx="200" cy="276" rx="64" ry="11" fill="none" stroke="#f5efe0" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.6" />
            <Scene />
          </svg>
          <span className="absolute bottom-[7%] left-[7%] rounded-full bg-cream-100/95 px-3 py-1 text-[11px] font-bold text-brand-500 shadow-soft ta:text-[10.5px] sm:text-[12px]">
            {labels[i]}
          </span>
        </div>
      ))}

      {/* viewfinder */}
      <div className="absolute inset-[6%] top-[16%]">
        {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
          <span key={c} className={cn("absolute size-5 border-white/80 sm:size-6", c)} />
        ))}
        <span className="absolute right-2.5 top-2 flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] text-white sm:text-[11px]">
          <span className="size-1.5 rounded-full bg-[#ff4d4d] motion-safe:animate-pulse" />
          REC
        </span>
      </div>

      {/* a flash each time the scene changes */}
      <div className="absolute inset-0 bg-white opacity-0 motion-safe:animate-[ov-ev-shot_4s_linear_infinite]" />
    </div>
  );
}

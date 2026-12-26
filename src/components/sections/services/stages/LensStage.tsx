import { PEST_ICON } from "@/components/services/icons";
import { PEST_IDS } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Pest control: a UV lens drifts over a dark wall; the pests hiding there light up inside it. */
export default function LensStage() {
  // where each pest hides on the wall (left %, top %, rotation)
  const spots: [number, number, number][] = [
    [20, 30, -20],
    [30, 44, 35],
    [72, 26, 10],
    [80, 38, -40],
    [62, 72, 60],
    [32, 72, -15],
  ];
  const pests = (glow: boolean) =>
    PEST_IDS.map((id, i) => {
      const Icon = PEST_ICON[id];
      const [x, y, r] = spots[i];
      return (
        <span key={id} className="absolute aspect-square w-[11%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%`, rotate: `${r}deg` }}>
          <Icon className={cn("size-full", glow ? "text-[#dcff7a] drop-shadow-[0_0_8px_rgb(185_255_74/0.9)]" : "text-cream-100/[0.08]")} />
        </span>
      );
    });
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      {/* wall tiles + skirting + a crack, as the eye sees them */}
      <div className="absolute inset-0 bg-[linear-gradient(rgb(141_191_159/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(141_191_159/0.07)_1px,transparent_1px)] bg-size-[34px_34px]" />
      <div className="absolute inset-x-0 bottom-[16%] h-[3%] bg-cream-100/10" />
      <svg viewBox="0 0 100 75" className="absolute inset-0 size-full" preserveAspectRatio="none">
        <path d="M58 63 L61 55 L59 48 L63 40" stroke="rgb(245 242 233 / 0.12)" strokeWidth="0.5" fill="none" />
      </svg>
      {pests(false)}
      {/* the lens: what's inside the circle is the UV view */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#4b3190,#1d1238)] [clip-path:circle(19%_at_24%_36%)] motion-safe:animate-[ov-lens-clip_9s_ease-in-out_infinite]">
        <div className="absolute inset-0 bg-[linear-gradient(rgb(185_164_255/0.1)_1px,transparent_1px),linear-gradient(90deg,rgb(185_164_255/0.1)_1px,transparent_1px)] bg-size-[34px_34px]" />
        {pests(true)}
      </div>
      <div className="absolute aspect-square w-[33.6%] -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_rgb(220_206_255/0.9),0_0_0_7px_rgb(220_206_255/0.12),0_0_28px_6px_rgb(120_80_230/0.45)] [left:24%] [top:36%] motion-safe:animate-[ov-lens-ring_9s_ease-in-out_infinite]" />
    </div>
  );
}

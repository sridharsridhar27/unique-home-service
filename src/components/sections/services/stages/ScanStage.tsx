import { SERVICE_ICON } from "@/components/services/icons";
import { TECH_SERVICE_IDS } from "@/lib/site";

/** Technical: a scanner sweeps over the nine services, each lights up as it passes. */
export default function ScanStage() {
  return (
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      <div className="absolute inset-0 bg-[linear-gradient(rgb(141_191_159/0.08)_1px,transparent_1px),linear-gradient(90deg,rgb(141_191_159/0.08)_1px,transparent_1px)] bg-size-[22px_22px]" />
      <div className="absolute inset-[12%_10%_10%] grid grid-cols-3 grid-rows-3 gap-2 sm:gap-2.5">
        {TECH_SERVICE_IDS.map((id, i) => {
          const Icon = SERVICE_ICON[id];
          const row = Math.floor(i / 3);
          return (
            <div
              key={id}
              className="grid place-items-center rounded-xl bg-cream-100/[0.06] text-cream-300 ring-1 ring-cream-100/10 motion-safe:animate-[ov-hit_3.6s_ease-out_infinite]"
              style={{ animationDelay: `${0.55 + row * 1.0}s` }}
            >
              <Icon className="size-5 sm:size-6" />
            </div>
          );
        })}
      </div>
      {/* the scan line */}
      <div className="absolute inset-x-0 h-16 motion-safe:animate-[ov-scan_3.6s_linear_infinite] motion-reduce:hidden">
        <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-b from-transparent to-cream-300/25" />
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-[#c8ffd9] shadow-[0_0_14px_2px_rgb(141_191_159/0.9)]" />
      </div>
    </div>
  );
}

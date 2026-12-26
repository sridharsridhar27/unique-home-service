import { cn } from "@/lib/utils";

/** Rental: an evening street; the windows of the right place light up, a key turns and the TO-LET board flips to a tick. */
export default function ToLetStage() {
  const wins = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // 3 × 3 windows; 1, 4 and 8 are the shortlisted ones
  const picks = new Set([1, 4, 8]);
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      {/* neighbours */}
      <div className="absolute bottom-[16%] left-[4%] h-[42%] w-[22%] rounded-t-sm bg-[#1d4a3c]" />
      <div className="absolute bottom-[16%] right-[3%] h-[34%] w-[20%] rounded-t-sm bg-[#1d4a3c]" />
      {/* the building */}
      <div className="absolute bottom-[16%] left-[30%] h-[62%] w-[40%] rounded-t-md bg-[#e8e2d4] shadow-[0_18px_40px_-10px_rgb(0_0_0/0.5)]">
        <div className="absolute inset-x-0 top-0 h-[7%] rounded-t-md bg-[#c96f45]" />
        <div className="absolute inset-[14%_12%_30%] grid grid-cols-3 gap-[10%]">
          {wins.map((i) => (
            <span
              key={i}
              className={cn(
                "rounded-[2px] bg-[#3b4f48]",
                picks.has(i) && "motion-safe:animate-[ov-rent-win_6s_ease-in-out_infinite]"
              )}
              style={picks.has(i) ? { animationDelay: `${[...picks].indexOf(i) * 0.25}s` } : undefined}
            />
          ))}
        </div>
        {/* door, glowing once opened */}
        <div className="absolute bottom-0 left-1/2 h-[24%] w-[18%] -translate-x-1/2 rounded-t-[3px] bg-[#7a4e33] motion-safe:animate-[ov-rent-door_6s_ease-in-out_infinite]" />
        {/* key */}
        <svg viewBox="0 0 24 12" className="absolute bottom-[10%] left-[56%] w-[16%] opacity-0 motion-safe:animate-[ov-rent-key_6s_ease-in-out_infinite]">
          <circle cx="5" cy="6" r="4" fill="none" stroke="#f2c14e" strokeWidth="2" />
          <path d="M9 6H22M18 6V9M21 6V9" stroke="#f2c14e" strokeWidth="2" />
        </svg>
      </div>
      {/* the TO-LET board flips to a tick */}
      <div className="absolute bottom-[16%] right-[12%] h-[34%] w-[2%] bg-[#4a4a44]" />
      <div className="absolute bottom-[36%] right-[4%] h-[17%] w-[22%] [perspective:400px]">
        <div className="relative size-full [transform-style:preserve-3d] motion-safe:animate-[ov-rent-board_6s_ease-in-out_infinite]">
          <span className="absolute inset-0 grid place-items-center rounded-[3px] bg-white font-display text-[clamp(9px,2.4vw,15px)] font-extrabold tracking-wide text-[#c62828] ring-2 ring-inset ring-[#c62828] [backface-visibility:hidden]">
            TO-LET
          </span>
          <span className="absolute inset-0 grid place-items-center rounded-[3px] bg-[#173d32] ring-2 ring-inset ring-[#8dbf9f] [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <svg viewBox="0 0 24 24" className="h-[70%] text-[#8dbf9f]" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
        </div>
      </div>
      {/* footpath */}
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-[#20463a]" />
      <div className="absolute inset-x-0 bottom-[16%] h-[2%] bg-[#b4b1a7]/70" />
    </div>
  );
}

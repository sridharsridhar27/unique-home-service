import { cn } from "@/lib/utils";

const GOLD = "#FBBC05";
const GREY = "#d9dcd5";

/** 0–5 star rating, announced as "4.8 / 5" */
export default function Stars({ value, className }: { value: number; className?: string }) {
  const filled = Math.round(value);
  return (
    <span role="img" aria-label={`${value} / 5`} className={cn("inline-flex items-center gap-0.5", className)}>
      {[0, 1, 2, 3, 4].map((i) => {
        const c = i < filled ? GOLD : GREY;
        return (
          <svg key={i} viewBox="0 0 12 12" aria-hidden className="size-full">
            <path d="M6 .6 2.6 11.1l8.8-6.4H.6l8.8 6.4Z" strokeLinejoin="round" strokeWidth="1" fill={c} stroke={c} />
          </svg>
        );
      })}
    </span>
  );
}

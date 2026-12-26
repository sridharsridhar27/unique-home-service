import type { ReactNode } from "react";
import GoogleG from "@/components/sections/reviews/GoogleG";
import { GOOGLE_RATING, GOOGLE_REVIEWS_URL } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { FOCUS, JUSTDIAL_RATING, JUSTDIAL_URL } from "./config";

const pill = cn(
  "flex max-w-full items-center gap-2 rounded-[20px] bg-white/[0.07] py-1.5 pl-1.5 pr-3.5 text-[12.5px] ring-1 ring-cream-300/15 transition-colors hover:bg-white/[0.12]",
  FOCUS
);

function Pill({ href, badge, score, count, label }: { href: string; badge: ReactNode; score: number; count: number; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${score} ★ · ${count} ${label}`} className={pill}>
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-white">
        {badge}
      </span>
      <span aria-hidden className="font-extrabold">
        {score}
      </span>
      <span aria-hidden className="shrink-0 text-[#FBBC05] max-[339px]:hidden lg:max-xl:hidden">
        ★★★★★
      </span>
      <span aria-hidden className="min-w-0 leading-tight text-cream-100/60">
        {count} {label}
      </span>
    </a>
  );
}

/** Google + Justdial rating pills */
export default function Ratings({ googleLabel, justdialLabel }: { googleLabel: string; justdialLabel: string }) {
  return (
    <div className="mt-5 flex flex-col items-start gap-2">
      <Pill href={GOOGLE_REVIEWS_URL} badge={<GoogleG className="size-4" />} score={GOOGLE_RATING.score} count={GOOGLE_RATING.count} label={googleLabel} />
      <Pill
        href={JUSTDIAL_URL}
        badge={<span className="font-display text-[11px] font-black text-[#0f6bd8]">Jd</span>}
        score={JUSTDIAL_RATING.score}
        count={JUSTDIAL_RATING.count}
        label={justdialLabel}
      />
    </div>
  );
}

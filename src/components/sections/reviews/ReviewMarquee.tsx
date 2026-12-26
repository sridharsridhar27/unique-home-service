"use client";

import { memo, type CSSProperties } from "react";
import type { Review } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import ReviewCard from "./ReviewCard";
import { reviewKey } from "./utils";

const SECONDS_PER_REVIEW = 8;

type Props = { reviews: readonly Review[]; onOpen: (r: Review) => void; paused?: boolean; reverse?: boolean };

/**
 * One endless row (CSS animation): the list is rendered twice and slid by half its width.
 * The second copy is `inert` — not focusable and hidden from screen readers.
 * Pauses on hover / keyboard focus / while a review is open; a scrollable row for reduced motion.
 */
function ReviewMarquee({ reviews, onOpen, paused, reverse }: Props) {
  return (
    <div className={cn("rv-row -mx-4 overflow-hidden py-3 min-[360px]:-mx-5 sm:-mx-8", paused && "rv-paused")}>
      <div
        className="rv-track flex w-max gap-4 pr-4 sm:gap-5 sm:pr-5"
        style={{ "--rv-dur": `${reviews.length * SECONDS_PER_REVIEW}s`, "--rv-dir": reverse ? "reverse" : "normal" } as CSSProperties}
      >
        <ul className="contents">
          {reviews.map((r) => (
            <li key={reviewKey(r)} className="flex">
              <ReviewCard review={r} onOpen={onOpen} />
            </li>
          ))}
        </ul>
        <div inert className="contents motion-reduce:hidden">
          {reviews.map((r) => (
            <div key={reviewKey(r)} className="flex">
              <ReviewCard review={r} onOpen={onOpen} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default memo(ReviewMarquee);

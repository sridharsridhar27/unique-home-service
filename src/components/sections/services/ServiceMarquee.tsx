import type { CSSProperties } from "react";
import Link from "next/link";
import type { CategoryLink } from "./useCategories";

const SECONDS_PER_LINK = 4.5;

/**
 * A slowly scrolling strip of a category's services. The list is rendered twice so the
 * CSS loop is seamless; the copy is `inert` (not focusable, hidden from screen readers).
 * Pauses on hover; a static wrapped list for reduced motion.
 */
export default function ServiceMarquee({ links }: { links: readonly CategoryLink[] }) {
  return (
    <div className="group/mq -mx-1 mt-4 overflow-hidden py-1 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)] motion-reduce:[mask-image:none]">
      <div
        className="flex w-max gap-1.5 px-1 motion-safe:animate-[ov-marquee_var(--d)_linear_infinite] group-hover/mq:[animation-play-state:paused] group-focus-within/mq:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:flex-wrap"
        style={{ "--d": `${links.length * SECONDS_PER_LINK}s` } as CSSProperties}
      >
        <Chips links={links} />
        <span inert className="contents motion-reduce:hidden">
          <Chips links={links} />
        </span>
      </div>
    </div>
  );
}

function Chips({ links }: { links: readonly CategoryLink[] }) {
  return links.map(({ href, label, Icon }) => (
    <Link
      key={href}
      href={href}
      className="flex shrink-0 items-center gap-1.5 rounded-full bg-cream-50 px-3 py-1.5 text-[12.5px] font-semibold text-ink outline-none ring-1 ring-brand-500/10 transition-colors hover:bg-cream-200/70 focus-visible:ring-2 focus-visible:ring-sage-600/50 ta:text-[11.5px]"
    >
      <Icon aria-hidden className="size-3.5 text-sage-600" />
      {label}
    </Link>
  ));
}

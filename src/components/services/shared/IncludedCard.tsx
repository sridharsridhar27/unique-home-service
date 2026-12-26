import type { ComponentType } from "react";
import { Check } from "lucide-react";

type Props = {
  Icon: ComponentType<{ className?: string }>;
  title: string;
  tagline: string;
  includedTitle: string;
  points: readonly string[];
};

/** Service name + tagline + "What's included" checklist, under a 3D stage */
export default function IncludedCard({ Icon, title, tagline, includedTitle, points }: Props) {
  return (
    <div className="rounded-[28px] bg-canvas p-5 ring-1 ring-brand-500/10 sm:p-7">
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow">
          <Icon className="size-5" />
        </span>
        <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">{title}</h2>
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-soft sm:text-[15.5px] ta:text-[13px]">{tagline}</p>
      <h3 className="mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{includedTitle}</h3>
      <ul className="mt-3 grid gap-2.5">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2 text-[13.5px] font-medium leading-snug text-ink sm:text-[14.5px] ta:text-[12.5px]">
            <span aria-hidden className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500">
              <Check className="size-3" />
            </span>
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

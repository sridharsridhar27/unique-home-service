"use client";

import { Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { TechId } from "./config";

type Props = { id: TechId; problem: number | null; onToggleProblem: (index: number) => void };

/** Name + tagline, common problems (pick one to replay the repair for it), what's included, WhatsApp booking */
export default function ServiceDetails({ id, problem, onToggleProblem }: Props) {
  const { t } = useLanguage();
  const tx = t.tech;
  const item = tx.items[id];
  const Icon = SERVICE_ICON[id];
  const picked = problem === null ? null : item.problems[problem];
  const message = picked ? `${item.message} ${tx.problemPrefix} ${picked.label}.` : item.message;

  return (
    <div className="mt-4 grid gap-4 rounded-[24px] bg-canvas p-4 ring-1 ring-brand-500/10 sm:rounded-[28px] sm:p-6 lg:grid-cols-[1.2fr_1fr] lg:gap-8">
      <div>
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow">
            <Icon className="size-5" />
          </span>
          <h2 aria-live="polite" className="text-[22px] font-bold leading-tight text-ink sm:text-[28px] ta:text-[19px] ta:sm:text-[22px]">
            {t.serviceNames[id]}
          </h2>
        </div>
        <p className="mt-2 text-[14px] leading-snug text-ink-soft sm:text-[15.5px] ta:text-[13px]">{item.tagline}</p>

        <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{tx.problemsTitle}</h3>
        <p className="mt-1 text-[12.5px] text-ink-soft ta:text-[11.5px]">{tx.problemsHint}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {item.problems.map((pb, i) => (
            <li key={`${id}-${i}`}>
              <button
                type="button"
                onClick={() => onToggleProblem(i)}
                aria-pressed={problem === i}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[13px] font-semibold outline-none transition-all focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 active:scale-[0.97] ta:text-[12px]",
                  problem === i
                    ? "bg-[#f0a23a] text-[#2b1a05] shadow-[0_8px_24px_-8px_rgb(240_162_58/0.8)]"
                    : "bg-cream-50 text-ink ring-1 ring-brand-500/15 hover:bg-cream-200/60",
                )}
              >
                {pb.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{tx.includedTitle}</h3>
        <ul className="mt-3 grid gap-2">
          {item.points.map((p) => (
            <li key={p} className="flex items-start gap-2 text-[13.5px] font-medium leading-snug text-ink sm:text-[14.5px] ta:text-[12.5px]">
              <span aria-hidden className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500">
                <Check className="size-3" />
              </span>
              {p}
            </li>
          ))}
        </ul>
        <div className="min-h-5 flex-1" />
        <a
          href={whatsappLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand-500 px-6 py-2 text-center text-[14px] font-bold leading-tight text-cream-100 shadow-glow outline-none transition-all hover:-translate-y-0.5 hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 active:scale-[0.98] ta:text-[13px]"
        >
          <FaWhatsapp aria-hidden className="size-5 shrink-0 text-whatsapp" />
          {item.cta}
        </a>
        {picked && (
          <p className="mt-2 text-center text-[12px] text-ink-soft ta:text-[11px]">
            {tx.problemPrefix} <span className="font-semibold text-ink">{picked.label}</span>
          </p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useCallback } from "react";
import { useLenis } from "lenis/react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";
import { DEVELOPER, FOCUS, INSTAGRAM_URL } from "./config";

/** Areas we serve, then © + website credit · Instagram · Back to top */
export default function FooterBottom({ year }: { year: number | null }) {
  const { t } = useLanguage();
  const f = t.footer;
  const lenis = useLenis();

  const toTop = useCallback(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis) lenis.scrollTo(0, { immediate: reduce });
    else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    // keyboard users land at the top of the page, not back in the footer
    const skipTarget = document.querySelector<HTMLElement>("header a, header button");
    skipTarget?.focus({ preventScroll: true });
  }, [lenis]);

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center gap-2">
        <h2 className="mr-1 text-[12px] font-bold uppercase tracking-[0.18em] text-cream-300 ta:text-[12.5px] ta:tracking-normal">{f.areas}</h2>
        <ul className="contents">
          {f.areaList.map((a) => (
            <li key={a} className="rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-semibold text-cream-100/85 ring-1 ring-cream-300/15 ta:text-[12px]">
              {a}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex flex-col-reverse items-center justify-between gap-4 border-t border-cream-300/15 pt-6 text-[12.5px] text-cream-100/60 sm:flex-row ta:text-[12px]">
        <div className="space-y-1.5 text-center sm:text-left">
          <p>
            © {year ?? ""} {SITE.name}. {f.rights}
          </p>
          <p className="text-cream-100/50">
            {f.credit}{" "}
            <a
              href={DEVELOPER.url}
              target="_blank"
              rel="noopener"
              aria-label={f.creditLink}
              className={cn(
                "inline-flex items-center gap-0.5 rounded font-semibold text-cream-100/75 underline-offset-4 transition-colors hover:text-cream-100 hover:underline",
                FOCUS
              )}
            >
              {DEVELOPER.name}
              <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          </p>
        </div>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={f.instagram}
          className={cn(
            "grid size-11 place-items-center rounded-xl bg-white/[0.08] text-cream-100 ring-1 ring-cream-300/15 transition-colors hover:bg-[linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)]",
            FOCUS
          )}
        >
          <FaInstagram aria-hidden className="size-[18px]" />
        </a>
        <button
          type="button"
          onClick={toTop}
          className={cn(
            "group flex min-h-11 items-center gap-2 rounded-full bg-white/[0.08] px-4 py-2 font-semibold text-cream-100/85 ring-1 ring-cream-300/15 transition-colors hover:bg-cream-100 hover:text-brand-500 md:mr-20",
            FOCUS
          )}
        >
          {f.backToTop}
          <ArrowUp aria-hidden className="size-4 transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none" />
        </button>
      </div>
    </>
  );
}

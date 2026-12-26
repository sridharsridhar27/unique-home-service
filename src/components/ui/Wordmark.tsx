"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const LOOP_MS = 4000; // the squeegee sweeps again every 7 seconds

type Props = {
  /** light text for dark backgrounds (open menu) */
  inverted?: boolean;
  /** hide the tagline (navbar after scrolling) */
  collapsed?: boolean;
  className?: string;
};

function Name({ inverted }: { inverted: boolean }) {
  return (
    <>
      <span className={inverted ? "text-cream-100" : "text-ink"}>Unique </span>
      <span className={cn("wm-home relative", inverted ? "text-cream-300" : "text-sage-600")}>Home</span>
      <span className={inverted ? "text-cream-100" : "text-ink"}> Service</span>
    </>
  );
}

export default function Wordmark({ inverted = false, collapsed = false, className }: Props) {
  const { t, lang } = useLanguage();
  // 0 = first reveal (foggy → crisp); 1, 2, 3… = repeat sweeps while the page is open
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.visibilityState === "visible" && !reduced) setCycle((c) => c + 1);
    }, LOOP_MS);
    return () => clearInterval(id);
  }, []);

  const first = cycle === 0;
  // index of the first word on each tagline line (for the stagger delay)
  const lineStart = t.brand.tagline.map((_, li) =>
    t.brand.tagline.slice(0, li).reduce((n, l) => n + l.split(" ").length, 0)
  );

  return (
    <span className={cn("wordmark flex min-w-0 flex-col", className)}>
      {/* ── Name: foggy → squeegee wipes it crisp ── */}
      <span className="relative inline-flex self-start whitespace-nowrap font-brand text-[15px] font-extrabold leading-6 tracking-tight min-[360px]:text-[17px] sm:text-lg">
        <span className="sr-only">{SITE.name}</span>

        {/* misted copy underneath (first reveal only) */}
        {first && (
          <span aria-hidden className="wm-fog pointer-events-none absolute inset-0">
            <Name inverted={inverted} />
          </span>
        )}

        {/* crisp copy — wiped in on the first reveal, then stays */}
        <span aria-hidden className={cn("relative", first && "wm-crisp")}>
          <Name inverted={inverted} />
        </span>

        {/* white shine that follows the squeegee on every repeat sweep */}
        {!first && (
          <span key={`shine-${cycle}`} aria-hidden className="wm-shine pointer-events-none absolute inset-0">
            Unique Home Service
          </span>
        )}

        {/* the squeegee line — key={cycle} replays it */}
        <span
          key={`squeegee-${cycle}`}
          aria-hidden
          className={cn(
            "pointer-events-none absolute -inset-y-1 inset-x-0",
            first ? "wm-squeegee" : "wm-squeegee-loop"
          )}
        >
          <span className="absolute right-0 top-0 h-full w-[3px] rounded-full bg-brand-400 shadow-[0_0_14px_3px_rgb(141_191_159/0.75)]" />
        </span>

        {/* idle soap bubbles */}
        {[0, 1].map((i) => (
          <span
            key={i}
            aria-hidden
            className={cn(
              "wm-bubble pointer-events-none absolute rounded-full ring-1",
              i === 0 ? "-right-2.5 bottom-1 size-2" : "-right-4 bottom-2.5 size-1.5",
              inverted ? "bg-white/15 ring-cream-300/80" : "bg-white/60 ring-sage-600/50"
            )}
            style={{ "--b": 2200 + i * 900 } as CSSProperties}
          />
        ))}
      </span>

      {/* ── Tagline: words slide up one by one. Collapses on scroll ── */}
      <span
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-500 ease-out",
          collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
        )}
      >
        {/* clip only vertically (for the collapse); a long Tamil line may use the spare room on the right */}
        <span className="overflow-x-visible overflow-y-clip">
          {/* key replays the word animation on language change and on every repeat sweep */}
          <span
            key={`${lang}-${cycle}`}
            className="mt-0.5 flex items-start gap-1.5"
            style={{ "--wm-base": first ? "1250ms" : "450ms" } as CSSProperties}
          >
            <span
              aria-hidden
              className={cn(
                "mt-[5px] hidden h-[2px] w-3 shrink-0 rounded-full bg-brand-400 sm:block",
                first && "wm-dash"
              )}
            />
            <span
              className={cn(
                "text-[9px] font-bold uppercase leading-[12px] tracking-[0.1em] min-[360px]:tracking-[0.14em] sm:text-[10px] sm:leading-[14px]",
                "ta:text-[8.5px] ta:font-semibold ta:normal-case ta:tracking-normal min-[360px]:ta:text-[9px] sm:ta:text-[10px]",
                inverted ? "text-cream-100/70" : "text-ink-soft"
              )}
            >
              {t.brand.tagline.map((line, li) => (
                <span key={li} className={cn("block whitespace-nowrap sm:inline", li > 0 && "sm:ml-[0.4em]")}>
                  {line.split(" ").map((word, wi) => {
                    const j = lineStart[li] + wi;
                    return (
                      <span key={wi}>
                        {wi > 0 && " "}
                        <span className="wm-word-mask">
                          <span className="wm-word" style={{ "--j": j } as CSSProperties}>
                            {word}
                          </span>
                        </span>
                      </span>
                    );
                  })}
                </span>
              ))}
            </span>
          </span>
        </span>
      </span>
    </span>
  );
}

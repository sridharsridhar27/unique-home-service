"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  variant?: "light" | "dark";
  compact?: boolean; // single square button for small phones
};

export default function LanguageToggle({ className, variant = "light", compact = false }: Props) {
  const { lang, setLang, toggleLang, t } = useLanguage();
  const light = variant === "light";

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleLang}
        aria-label={t.actions.language}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold leading-none transition-colors",
          light ? "bg-cream-50 text-brand-500 shadow-sm ring-1 ring-brand-500/15" : "bg-white/10 text-cream-100 ring-1 ring-white/15",
          className
        )}
      >
        {lang === "en" ? <span className="font-tamil text-base">த</span> : "EN"}
      </button>
    );
  }

  const options = [
    { code: "en", label: "EN" },
    { code: "ta", label: "தமிழ்" },
  ] as const;

  return (
    <div
      role="group"
      aria-label={t.actions.language}
      className={cn(
        "relative flex h-11 shrink-0 items-center rounded-xl p-1",
        light ? "bg-cream-50 shadow-sm ring-1 ring-brand-500/15" : "bg-white/10 ring-1 ring-white/15",
        className
      )}
    >
      {/* sliding indicator */}
      <span
        aria-hidden
        className={cn(
          "absolute bottom-1 left-1 top-1 w-[calc(50%-0.25rem)] rounded-lg transition-transform duration-300 ease-out",
          light ? "bg-brand-500" : "bg-cream-100",
          lang === "ta" && "translate-x-full"
        )}
      />
      {options.map((o) => {
        const active = lang === o.code;
        return (
          <button
            key={o.code}
            type="button"
            onClick={() => setLang(o.code)}
            aria-pressed={active}
            className={cn(
              "relative z-10 flex h-9 w-14 items-center justify-center rounded-lg text-[13px] font-semibold leading-none transition-colors",
              o.code === "ta" && "font-tamil",
              active
                ? light ? "text-cream-100" : "text-brand-500"
                : light ? "text-ink-soft hover:text-brand-500" : "text-cream-100/60 hover:text-cream-100"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

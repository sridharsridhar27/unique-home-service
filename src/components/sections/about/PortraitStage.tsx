"use client";

import { useId, type RefObject } from "react";
import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";
import { FOUNDER_PHOTO } from "./data";

const ARCH_PATH = "M2 398V150A148 148 0 0 1 298 150V398";

/** Founder portrait in an architectural arch, with doors that open on reveal (animated by useAboutMotion) */
export default function PortraitStage({ stageRef }: { stageRef: RefObject<HTMLDivElement | null> }) {
  const { t, lang } = useLanguage();
  const a = t.about;
  const ringId = useId();

  return (
    <div className="relative mx-auto w-[min(74vw,360px)] sm:w-[380px] lg:w-[min(100%,330px)] xl:w-[min(100%,350px)]">
      <div ref={stageRef} className="relative aspect-[3/4]">
        {/* Ambient radial glow */}
        <div aria-hidden className="ab-glow absolute -inset-[18%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.52),transparent)]" />

        {/* Outer & inner architectural arch contours */}
        <ArchLine className="-inset-3 size-[calc(100%+1.5rem)] sm:-inset-4 sm:size-[calc(100%+2rem)]" d={`${ARCH_PATH}Z`} stroke="#3e7a5c" width={1.35} />
        <ArchLine className="-inset-7 size-[calc(100%+3.5rem)] opacity-75 sm:-inset-9 sm:size-[calc(100%+4.5rem)]" d={ARCH_PATH} stroke="#8dbf9f" width={1} />

        {/* Arch sheen */}
        <div aria-hidden className="ab-sheen absolute -inset-[3px] rounded-b-[31px] rounded-t-[999px]" />

        {/* Framed arch window */}
        <div className="absolute inset-0 overflow-hidden rounded-b-[28px] rounded-t-[999px] bg-brand-500 shadow-[0_44px_90px_-28px_rgb(23_61_50/0.6)] ring-1 ring-brand-500/15">
          <div className="ab-parallax absolute inset-x-0 -inset-y-[6%]">
            <div className="ab-photo relative size-full">
              <Image
                src={FOUNDER_PHOTO}
                alt={a.photoAlt}
                fill
                sizes="(min-width: 1280px) 350px, (min-width: 1024px) 330px, (min-width: 640px) 380px, 74vw"
                className="object-cover object-[50%_20%]"
              />
            </div>
          </div>

          {/* Inner bezel & pointer glare */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-b-[28px] rounded-t-[999px] shadow-[inset_0_0_32px_rgb(23_61_50/0.24)] ring-1 ring-inset ring-white/25"
          />
          <div
            aria-hidden
            className="ab-glare pointer-events-none invisible absolute -inset-1/4 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.38),transparent_58%)] mix-blend-soft-light"
          />

          {/* Diagonal light sweep */}
          <div
            aria-hidden
            className="ab-sweep invisible absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-16deg] bg-gradient-to-r from-transparent via-cream-100/30 to-transparent"
          />

          {/* Twin doors + doorway light seam */}
          <Door side="l" />
          <Door side="r" />
          <div
            aria-hidden
            className="ab-seam invisible absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-gradient-to-b from-transparent via-cream-50 to-transparent shadow-[0_0_20px_3px_rgba(255,251,235,0.95)]"
          />
        </div>

        {/* Rotating experience medallion */}
        <div className="ab-pop absolute -right-5 top-[16%] grid size-[96px] place-items-center rounded-full bg-gradient-to-b from-brand-500 to-brand-600 shadow-[0_20px_40px_-10px_rgb(23_61_50/0.65)] ring-2 ring-cream-200/45 sm:-right-10 sm:size-[118px] lg:-right-8 lg:size-[100px]">
          <div aria-hidden className="absolute inset-1.5 rounded-full border border-dashed border-cream-300/30" />
          <svg aria-hidden viewBox="0 0 120 120" className="ab-spin absolute inset-0 size-full">
            <defs>
              <path id={ringId} d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
            </defs>
            <text className="fill-cream-300 text-[9.4px] font-semibold tracking-[0.18em] ta:text-[9px] ta:tracking-[0.04em]">
              <textPath key={lang} href={`#${ringId}`}>
                {a.ring}
              </textPath>
            </text>
          </svg>
          <p className="text-center leading-none">
            <span className="font-display text-[28px] font-extrabold text-cream-100 sm:text-[34px] lg:text-[28px]">8+</span>
            <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-cream-300 ta:text-[8px] ta:tracking-normal">
              {a.years}
            </span>
          </p>
        </div>

        {/* Nameplate */}
        <div className="ab-plate absolute inset-x-4 -bottom-6 rounded-2xl border border-white/60 bg-white/92 px-4 py-3 text-center shadow-[0_22px_46px_-14px_rgb(23_61_50/0.4)] ring-1 ring-brand-500/12 backdrop-blur-md sm:inset-x-8">
          <p className="flex items-center justify-center gap-1.5 font-display text-[16px] font-bold text-ink ta:font-tamil">
            <BadgeCheck aria-hidden className="size-4.5 shrink-0 text-sage-600" />
            {a.founder}
          </p>
          <p className="text-[12px] font-semibold tracking-wide text-sage-600">Unique Home Service</p>
        </div>
      </div>
    </div>
  );
}

function ArchLine({ className, d, stroke, width }: { className: string; d: string; stroke: string; width: number }) {
  return (
    <svg aria-hidden viewBox="0 0 300 400" preserveAspectRatio="none" className={cn("absolute overflow-visible", className)}>
      <path
        className="ab-line-path"
        pathLength={1}
        strokeDasharray="1"
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Ivory door leaf with recessed panels and a handle */
function Door({ side }: { side: "l" | "r" }) {
  const left = side === "l";
  return (
    <div
      aria-hidden
      className={cn(
        "ab-door invisible absolute inset-y-0 w-1/2 border-brand-500/20 bg-gradient-to-b from-cream-50 via-cream-100 to-cream-200 shadow-[inset_0_0_24px_rgb(23_61_50/0.06)]",
        left ? "ab-door-l left-0 origin-left border-r" : "ab-door-r right-0 origin-right border-l",
      )}
    >
      <div className="absolute inset-x-[16%] top-[30%] h-[28%] rounded-md bg-cream-50/40 shadow-[inset_0_1px_3px_rgb(23_61_50/0.08)] ring-1 ring-brand-500/12" />
      <div className="absolute inset-x-[16%] bottom-[8%] h-[26%] rounded-md bg-cream-50/40 shadow-[inset_0_1px_3px_rgb(23_61_50/0.08)] ring-1 ring-brand-500/12" />
      <div
        className={cn(
          "absolute top-[60%] h-10 w-1.5 rounded-full bg-gradient-to-b from-brand-400 to-brand-600 shadow-xs",
          left ? "right-3" : "left-3",
        )}
      />
    </div>
  );
}

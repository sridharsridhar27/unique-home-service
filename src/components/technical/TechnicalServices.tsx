"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";
import { Check, ChevronRight, Sparkles } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { TECH_SERVICE_IDS, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { TECH, type TechId } from "./config";
import ServiceBay from "./ServiceBay";

const isTechId = (v: string): v is TechId => (TECH_SERVICE_IDS as readonly string[]).includes(v);

/* the URL hash (#cctv, #laptop …) chooses the service, so menu links open the right one */
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

/*
 * /services/technical — "Technician X-ray"
 * Pick a service (list, swipe strip or #hash link) → the bay swaps the appliance and replays the repair story.
 */
export default function TechnicalServices() {
  const { t, lang } = useLanguage();
  const tx = t.tech;
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<TechId | null>(null);
  const id: TechId = picked ?? (isTechId(hash) ? hash : "acRo");
  const item = tx.items[id];
  const cfg = TECH[id];
  // a problem belongs to one service; switching service clears it
  const [problemState, setProblemState] = useState<{ id: TechId; index: number } | null>(null);
  const problem = problemState?.id === id ? problemState.index : null;
  const [replay, setReplay] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const bay = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const arrived = useRef(false);

  // bring the 3D bay (the animation) into view, just below the navbar
  const scrollToBay = useCallback(() => {
    const el = bay.current;
    if (!el) return;
    // layout position (ignores the intro slide-in animation that may still be running)
    let y = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    const top = y - 96;
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  }, [lenis]);

  // opened from a link like /services/technical#cctv → go straight to the animation
  useEffect(() => {
    if (arrived.current || !isTechId(readHash())) return;
    const timer = setTimeout(() => {
      arrived.current = true;
      scrollToBay();
    }, 350);
    return () => clearTimeout(timer);
  }, [scrollToBay]);

  // a menu link (#hash) chosen while already on this page wins over the last tapped service
  useEffect(() => {
    const onHash = () => {
      setPicked(null);
      setReplay((r) => r + 1);
      if (isTechId(readHash())) scrollToBay();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [scrollToBay]);

  // keep the active service visible in the mobile strip
  useEffect(() => {
    const el = strip.current;
    const active = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && active && el.scrollWidth > el.clientWidth) {
      el.scrollTo({ left: active.offsetLeft - 16, behavior: "smooth" });
    }
  }, [id]);

  const choose = (next: TechId) => {
    if (next === id) return;
    setPicked(next);
    setReplay((r) => r + 1);
    window.history.replaceState(null, "", `#${next}`);
    // on phones, bring the bay into view
    if (window.matchMedia("(max-width: 1023px)").matches) {
      bay.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".tp-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: ref }
  );

  const pick = (i: number) => {
    setProblemState(problem === i ? null : { id, index: i });
    setReplay((r) => r + 1);
  };

  const focus = problem === null ? cfg.defaultFocus : cfg.problemFocus[problem];
  const diagnosis = problem === null ? item.diagnosis : item.problems[problem].diagnosis;
  const message = problem === null ? item.message : `${item.message} ${tx.problemPrefix} ${item.problems[problem].label}.`;
  const Icon = SERVICE_ICON[id];

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        <section ref={ref} className="relative isolate overflow-x-clip bg-cream-50 pb-16 sm:pb-24">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            {/* breadcrumb */}
            <nav aria-label="Breadcrumb" className="tp-reveal flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]">
              <Link href="/" className="transition-colors hover:text-brand-500">
                {t.page.home}
              </Link>
              <ChevronRight className="size-3.5 opacity-50" />
              <span>{t.page.services}</span>
              <ChevronRight className="size-3.5 opacity-50" />
              <span className="font-semibold text-brand-500">{tx.eyebrow}</span>
            </nav>

            <span className="tp-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles className="size-3.5" />
              {tx.eyebrow} · {String(TECH_SERVICE_IDS.length).padStart(2, "0")}
            </span>
            <h1 className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25]">
              <span className="tp-reveal block">{tx.title[0]}</span>
              <span className="tp-reveal block text-sage-600">{tx.title[1]}</span>
            </h1>
            <p className="tp-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">
              {tx.subtitle}
            </p>

            {/* ── workspace ── */}
            <div className="tp-reveal mt-8 grid gap-4 sm:mt-12 lg:grid-cols-[260px_1fr] lg:gap-6">
              {/* service list: horizontal strip on mobile, column on desktop */}
              <ul
                ref={strip}
                className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:px-5 sm:mx-0 sm:px-0 lg:sticky lg:top-28 lg:flex-col lg:self-start lg:overflow-visible">
                {TECH_SERVICE_IDS.map((sid, i) => {
                  const SIcon = SERVICE_ICON[sid];
                  const on = sid === id;
                  return (
                    <li key={sid} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => choose(sid)}
                        aria-current={on ? "true" : undefined}
                        className={cn(
                          "flex h-11 w-full items-center gap-2.5 rounded-2xl pl-1.5 pr-4 text-left text-[13px] font-semibold transition-all lg:h-12 ta:text-[12px]",
                          on
                            ? "bg-brand-500 text-cream-100 shadow-glow"
                            : "bg-canvas text-ink ring-1 ring-brand-500/10 hover:bg-cream-200/60 active:scale-[0.98]"
                        )}
                      >
                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", on ? "bg-cream-300/20 text-cream-300" : "bg-cream-200/60 text-brand-500")}>
                          <SIcon className="size-4" />
                        </span>
                        <span className="font-display text-[11px] opacity-60">{String(i + 1).padStart(2, "0")}</span>
                        <span className="whitespace-nowrap">{t.serviceNames[sid]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div ref={bay} className="min-w-0">
                <ServiceBay id={id} focus={focus} diagnosis={diagnosis} replayKey={replay} />

                {/* ── info ── */}
                <div className="mt-4 grid gap-4 rounded-[24px] bg-canvas p-4 ring-1 ring-brand-500/10 sm:rounded-[28px] sm:p-6 lg:grid-cols-[1.2fr_1fr] lg:gap-8">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-10 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow">
                        <Icon className="size-5" />
                      </span>
                      <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[28px] ta:text-[19px] ta:sm:text-[22px]">
                        {t.serviceNames[id]}
                      </h2>
                    </div>
                    <p className="mt-2 text-[14px] leading-snug text-ink-soft sm:text-[15.5px] ta:text-[13px]">{item.tagline}</p>

                    <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{tx.problemsTitle}</p>
                    <p className="mt-1 text-[12.5px] text-ink-soft ta:text-[11.5px]">{tx.problemsHint}</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {item.problems.map((pb, i) => (
                        <li key={`${id}-${i}`}>
                          <button
                            type="button"
                            onClick={() => pick(i)}
                            aria-pressed={problem === i}
                            className={cn(
                              "rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all active:scale-[0.97] ta:text-[12px]",
                              problem === i
                                ? "bg-[#f0a23a] text-[#2b1a05] shadow-[0_8px_24px_-8px_rgb(240_162_58/0.8)]"
                                : "bg-cream-50 text-ink ring-1 ring-brand-500/15 hover:bg-cream-200/60"
                            )}
                          >
                            {pb.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{tx.includedTitle}</p>
                    <ul className="mt-3 grid gap-2">
                      {item.points.map((p) => (
                        <li key={p} className="flex items-start gap-2 text-[13.5px] font-medium leading-snug text-ink sm:text-[14.5px] ta:text-[12.5px]">
                          <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500">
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
                      className="flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-brand-500 px-6 text-[14px] font-bold text-cream-100 shadow-glow transition-all hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98] ta:text-[13px]"
                    >
                      <FaWhatsapp className="size-5 text-whatsapp" />
                      {item.cta}
                    </a>
                    {problem !== null && (
                      <p className="mt-2 text-center text-[12px] text-ink-soft ta:text-[11px]">
                        {tx.problemPrefix} <span className="font-semibold text-ink">{item.problems[problem].label}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}

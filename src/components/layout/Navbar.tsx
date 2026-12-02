"use client";

import { useEffect, useState } from "react";
import { useLenis } from "lenis/react";
import { ArrowUpRight, Clock, MapPin, Menu, Phone, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import LanguageToggle from "@/components/ui/LanguageToggle";
import Wordmark from "@/components/ui/Wordmark";
import { NAV_SECTIONS, SITE, whatsappLink, type SectionId } from "@/lib/site";
import { cn } from "@/lib/utils";

const MENU_ORIGIN = "calc(100% - 2.25rem) 2.75rem"; // circle reveal starts at the menu button

export default function Navbar() {
  const { t } = useLanguage();
  const lenis = useLenis();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  // Glass background after scrolling + hide on scroll down / show on scroll up
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        if (Math.abs(y - lastY) > 8) {
          setHidden(y > lastY && y > 320);
          lastY = y;
        }
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock scroll + Escape key while the mobile menu is open
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, lenis]);

  // Auto-close the menu when resized to full desktop
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goTo = (target: SectionId | "top") => {
    setOpen(false);
    requestAnimationFrame(() => {
      if (lenis) {
        lenis.start();
        lenis.scrollTo(target === "top" ? 0 : `#${target}`, { offset: -88, duration: 1.2 });
      } else if (target === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });
      }
    });
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out",
          hidden && !open && "-translate-y-[120%]"
        )}
      >
        <div className="mx-auto max-w-7xl px-3 pt-3 md:px-6 md:pt-4">
          <nav
            className={cn(
              "flex h-16 items-center justify-between gap-3 rounded-2xl px-2 transition-[background-color,box-shadow] duration-500 sm:px-3",
              scrolled && !open ? "bg-cream-50/85 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-xl" : "bg-transparent"
            )}
          >
            {/* ── Brand wordmark ── */}
            <a
              href="#top"
              aria-label={SITE.name}
              onClick={(e) => {
                e.preventDefault();
                goTo("top");
              }}
              className="flex min-w-0 items-center"
            >
              <Wordmark collapsed={scrolled && !open} />
            </a>

            {/* ── Desktop links (≥1280px) ── */}
            <ul className="hidden items-center gap-1 xl:flex">
              {NAV_SECTIONS.map((id) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goTo(id);
                    }}
                    className="flex h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-medium leading-none text-ink-soft transition-colors hover:bg-cream-200/70 hover:text-brand-500 ta:px-3 ta:text-[13px]"
                  >
                    {t.nav[id]}
                  </a>
                </li>
              ))}
            </ul>

            {/* ── Right side actions ── */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <LanguageToggle className="hidden sm:flex" />
              <LanguageToggle compact className="sm:hidden" />
              <a
                href={`tel:${SITE.phone}`}
                className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-brand-500 px-4 text-sm font-bold leading-none text-cream-100 shadow-glow transition-colors hover:bg-brand-600 md:flex ta:text-[13px]"
              >
                <Phone className="size-4" />
                {t.actions.callNow}
              </a>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? t.actions.closeMenu : t.actions.openMenu}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors xl:hidden",
                  open ? "bg-cream-200 text-ink ring-1 ring-brand-500/15" : "bg-brand-500 text-cream-100"
                )}
              >
                {open ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* ── Mobile / tablet full-screen menu ── */}
      <div
        id="mobile-menu"
        inert={!open}
        className={cn(
          "fixed inset-0 z-40 overflow-hidden bg-canvas text-ink transition-[clip-path] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] xl:hidden",
          open ? "pointer-events-auto" : "pointer-events-none"
        )}
        style={{ clipPath: open ? `circle(150% at ${MENU_ORIGIN})` : `circle(0% at ${MENU_ORIGIN})` }}
      >
        {/* soft sage light + faint dot texture */}
        <div aria-hidden className="pointer-events-none absolute -right-32 top-1/4 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.35),transparent)]" />
        <div aria-hidden className="pointer-events-none absolute -left-32 bottom-0 size-[380px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.6),transparent)]" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.07)_1px,transparent_1px)] bg-size-[22px_22px] mask-[linear-gradient(to_bottom,black,transparent_60%)]"
        />
        {/* hairline under the header */}
        <div aria-hidden className="pointer-events-none absolute inset-x-6 top-[5.5rem] h-px bg-ink/10" />

        <div className="relative mx-auto flex h-full max-w-xl flex-col overflow-y-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-28">
          <ul>
            {NAV_SECTIONS.map((id, i) => (
              <li key={id} className="overflow-hidden">
                <a
                  href={`#${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    goTo(id);
                  }}
                  className={cn(
                    "group flex items-center gap-4 border-b border-ink/10 py-[1.1rem] transition-all duration-700 ease-out",
                    open ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
                  )}
                  style={{ transitionDelay: open ? `${200 + i * 70}ms` : "0ms" }}
                >
                  <span className="w-6 shrink-0 font-brand text-xs font-semibold text-sage-600">0{i + 1}</span>
                  <span className="min-w-0 flex-1 font-display text-[28px] font-semibold leading-tight tracking-tight transition-colors group-hover:text-sage-600 group-active:text-sage-600 ta:text-2xl">
                    {t.nav[id]}
                  </span>
                  <ArrowUpRight className="size-5 shrink-0 text-ink/30 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sage-600 group-active:text-sage-600" />
                </a>
              </li>
            ))}
          </ul>

          <div
            className={cn(
              "mt-auto pt-8 transition-all duration-700 ease-out",
              open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            )}
            style={{ transitionDelay: open ? "550ms" : "0ms" }}
          >
            {/* contact card */}
            <div className="rounded-2xl bg-white/70 p-4 shadow-soft ring-1 ring-brand-500/10 backdrop-blur">
              <p className="flex items-center gap-3 text-sm text-ink-soft">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-300/60">
                  <Clock className="size-4 text-brand-500" />
                </span>
                {t.info.hours}
              </p>
              <div className="my-3 h-px bg-ink/10" />
              <p className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-300/60">
                  <MapPin className="size-4 text-brand-500" />
                </span>
                {t.info.address}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={`tel:${SITE.phone}`}
                className="flex h-13 items-center justify-center gap-2 rounded-2xl bg-brand-500 text-sm font-bold text-cream-100 shadow-glow transition-transform active:scale-[0.98]"
              >
                <Phone className="size-4" />
                {t.actions.callNow}
              </a>
              <a
                href={whatsappLink(t.info.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-13 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-bold text-ink ring-1 ring-brand-500/15 transition-transform active:scale-[0.98]"
              >
                <FaWhatsapp className="size-5 text-whatsapp" />
                {t.actions.whatsapp}
              </a>
            </div>
            <p className="mt-3 text-center font-brand text-sm tracking-wider text-ink-soft">{SITE.phoneDisplay}</p>
          </div>
        </div>
      </div>
    </>
  );
}

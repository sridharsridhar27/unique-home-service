"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { ArrowUpRight, ChevronDown, Clock, MapPin, Menu, Phone, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import LanguageToggle from "@/components/ui/LanguageToggle";
import Wordmark from "@/components/ui/Wordmark";
import { MENU_ICON } from "@/components/services/icons";
import {
  BUILD_IDS,
  BUILD_PATH,
  CLEANING_PATH,
  EVENT_IDS,
  EVENT_PATH,
  NAV_ITEMS,
  SERVICE_IDS,
  PEST_IDS,
  PEST_PATH,
  RENT_IDS,
  RENT_PATH,
  SHIFT_IDS,
  SHIFT_PATH,
  SITE,
  TECH_PATH,
  TECH_SERVICE_IDS,
  serviceAnchor,
  whatsappLink,
  type BuildId,
  type EventId,
  type NavItem,
  type ScrollTarget,
  type ServiceId,
  type PestId,
  type RentId,
  type ShiftId,
} from "@/lib/site";
import { cn } from "@/lib/utils";

const MENU_ORIGIN = "calc(100% - 2.25rem) 2.75rem"; // circle reveal starts at the menu button

/** the services listed under "Cleaning Services" / "Technical Services" (hover on desktop, expand on phones) */
type SubLink = { id: ServiceId | ShiftId | PestId | BuildId | RentId | EventId; href: string };
const SUB_LINKS: Partial<Record<NavItem["id"], SubLink[]>> = {
  cleaning: SERVICE_IDS.map((id) => ({ id, href: `${CLEANING_PATH}#${serviceAnchor(id)}` })),
  technical: TECH_SERVICE_IDS.map((id) => ({ id, href: `${TECH_PATH}#${id}` })),
  shifting: SHIFT_IDS.map((id) => ({ id, href: `${SHIFT_PATH}#${id}` })),
};

/** "Other Services": Pest Control, Construction, Rental and Events (2 × 2), each a heading (to its page) with its services below */
type Group = { key: "pestTitle" | "buildTitle" | "rentTitle" | "eventTitle"; href: string; links: SubLink[] };
const GROUPS: Partial<Record<NavItem["id"], Group[]>> = {
  more: [
    { key: "pestTitle", href: PEST_PATH, links: PEST_IDS.map((id) => ({ id, href: `${PEST_PATH}#${id}` })) },
    { key: "buildTitle", href: BUILD_PATH, links: BUILD_IDS.map((id) => ({ id, href: `${BUILD_PATH}#${id}` })) },
    { key: "rentTitle", href: RENT_PATH, links: RENT_IDS.map((id) => ({ id, href: `${RENT_PATH}#${id}` })) },
    { key: "eventTitle", href: EVENT_PATH, links: EVENT_IDS.map((id) => ({ id, href: `${EVENT_PATH}#${id}` })) },
  ],
};

export default function Navbar() {
  const { t } = useLanguage();
  const lenis = useLenis();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // phones: which service list is expanded in the full-screen menu
  const [expanded, setExpanded] = useState<NavItem["id"] | null>(null);
  const pathname = usePathname();
  const onHome = pathname === "/";

  // Glass background after scrolling
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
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

  const leavePage = () => setOpen(false);

  // About / Gallery smooth-scroll on the home page (normal navigation from other pages);
  // Cleaning / Technical open their own pages
  const hrefOf = (item: NavItem) => ("section" in item ? (onHome ? `#${item.section}` : `/#${item.section}`) : item.href);
  const onItemClick = (e: React.MouseEvent, item: NavItem) => {
    if (!("section" in item) || !onHome) return leavePage();
    e.preventDefault();
    goTo(item.section);
  };
  const isActive = (item: NavItem) =>
    "section" in item ? (GROUPS[item.id]?.some((g) => g.href === pathname) ?? false) : pathname === item.href;
  // a service link for the page we're already on: just change the #hash so the page
  // reacts (switches the service and scrolls to it) instead of a router navigation
  const onSubClick = (e: React.MouseEvent, href: string) => {
    const [path, hash] = href.split("#");
    if (path !== pathname || !hash) return;
    e.preventDefault();
    if (window.location.hash === `#${hash}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
    else window.location.hash = hash;
  };

  // Auto-close the menu when resized to full desktop
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goTo = (target: ScrollTarget | "top") => {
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
        // always visible: the navbar stays fixed on top while scrolling
        className="fixed inset-x-0 top-0 z-50"
      >
        <div className="mx-auto max-w-7xl px-3 pt-3 md:px-6 md:pt-4">
          <nav
            className={cn(
              "relative flex h-16 items-center justify-between gap-3 rounded-2xl px-2 transition-[background-color,box-shadow] duration-500 sm:px-3",
              scrolled && !open ? "bg-cream-50/85 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-xl" : "bg-transparent"
            )}
          >
            {/* ── Brand wordmark ── */}
            <Link
              href="/"
              aria-label={SITE.name}
              onClick={(e) => {
                if (!onHome) return leavePage();
                e.preventDefault();
                goTo("top");
              }}
              className="flex min-w-0 items-center gap-1.5 min-[380px]:gap-2 sm:gap-2.5"
            >
              <Image
                src="/logo-mark.svg"
                alt=""
                width={504}
                height={532}
                priority
                unoptimized
                className={cn(
                  "h-9 w-auto shrink-0 drop-shadow-[0_2px_3px_rgb(10_31_25/0.16)] transition-[height,transform] duration-500 ease-out hover:-translate-y-0.5 min-[380px]:h-11 sm:h-12",
                  scrolled && !open && "min-[380px]:h-9 sm:h-10"
                )}
              />
              <Wordmark collapsed={scrolled && !open} />
            </Link>

            {/* ── Desktop links (≥1280px) ── */}
            <ul className="hidden items-center gap-1 xl:flex">
              {NAV_ITEMS.map((item) => {
                const groups = GROUPS[item.id];
                const subs = SUB_LINKS[item.id] ?? (groups ? [] : undefined);
                return (
                  <li key={item.id} className="group/nav relative">
                    <Link
                      href={hrefOf(item)}
                      onClick={(e) => onItemClick(e, item)}
                      aria-current={isActive(item) ? "page" : undefined}
                      aria-haspopup={subs ? "true" : undefined}
                      className={cn(
                        "flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-4 text-sm font-medium leading-none transition-colors ta:px-3 ta:text-[13px]",
                        subs && "pr-3 ta:pr-2",
                        isActive(item)
                          ? "bg-cream-200/80 text-brand-500"
                          : "text-ink-soft hover:bg-cream-200/70 hover:text-brand-500 group-hover/nav:bg-cream-200/70 group-hover/nav:text-brand-500"
                      )}
                    >
                      {t.navShort[item.id]}
                      {subs && (
                        <ChevronDown className="size-3.5 opacity-60 transition-transform duration-300 group-hover/nav:rotate-180 group-focus-within/nav:rotate-180" />
                      )}
                    </Link>

                    {/* "Other Services": two groups side by side */}
                    {groups && (
                      <div
                        className={cn(
                          "invisible absolute right-0 top-full translate-y-2 pt-3 opacity-0 transition-all duration-300 ease-out",
                          "group-hover/nav:visible group-hover/nav:translate-y-0 group-hover/nav:opacity-100",
                          "group-focus-within/nav:visible group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100"
                        )}
                      >
                        <div className="grid w-[600px] grid-cols-2 items-start gap-2 rounded-[22px] bg-cream-50 p-2 shadow-[0_24px_60px_-20px_rgb(10_31_25/0.45)] ring-1 ring-brand-500/10">
                          {groups.map((g) => (
                            <div key={g.key} className="rounded-2xl bg-white/60 p-1.5 ring-1 ring-brand-500/5">
                              <Link
                                href={g.href}
                                onClick={(e) => (e.currentTarget as HTMLElement).blur()}
                                className="group/head mb-1 flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-cream-200/70"
                              >
                                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:text-[11.5px] ta:tracking-normal">{t.menu[g.key]}</span>
                                <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-ink-soft group-hover/head:text-brand-500">
                                  {t.menu.viewAll}
                                  <ArrowUpRight className="size-3.5" />
                                </span>
                              </Link>
                              <ul className="grid gap-0.5">
                                {g.links.map((sub, k) => {
                                  const Icon = MENU_ICON[sub.id];
                                  return (
                                    <li
                                      key={sub.id}
                                      className="translate-y-1 opacity-0 transition-all duration-300 group-hover/nav:translate-y-0 group-hover/nav:opacity-100 group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100"
                                      style={{ transitionDelay: `${40 + k * 30}ms` }}
                                    >
                                      <Link
                                        href={sub.href}
                                        onClick={(e) => {
                                          (e.currentTarget as HTMLElement).blur();
                                          onSubClick(e, sub.href);
                                        }}
                                        className="group/sub flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-cream-200/70 ta:text-[12.5px]"
                                      >
                                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-cream-200/70 text-brand-500 transition-colors group-hover/sub:bg-brand-500 group-hover/sub:text-cream-100">
                                          <Icon className="size-3.5" />
                                        </span>
                                        <span className="min-w-0 leading-tight">{t.serviceNames[sub.id]}</span>
                                      </Link>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* hover dropdown with every service in this group */}
                    {subs && subs.length > 0 && (
                      <div
                        className={cn(
                          "invisible absolute left-1/2 top-full -translate-x-1/2 translate-y-2 pt-3 opacity-0 transition-all duration-300 ease-out",
                          "group-hover/nav:visible group-hover/nav:translate-y-0 group-hover/nav:opacity-100",
                          "group-focus-within/nav:visible group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100"
                        )}
                      >
                        <ul
                          className={cn(
                            "grid gap-0.5 rounded-[22px] bg-cream-50 p-2 shadow-[0_24px_60px_-20px_rgb(10_31_25/0.45)] ring-1 ring-brand-500/10",
                            subs.length > 6 ? "w-[460px] grid-cols-2" : "w-[260px] grid-cols-1"
                          )}
                        >
                          {subs.map((sub, k) => {
                            const Icon = MENU_ICON[sub.id];
                            return (
                              <li
                                key={sub.id}
                                className="translate-y-1 opacity-0 transition-all duration-300 group-hover/nav:translate-y-0 group-hover/nav:opacity-100 group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100"
                                style={{ transitionDelay: `${40 + k * 30}ms` }}
                              >
                                <Link
                                  href={sub.href}
                                  onClick={(e) => {
                                    (e.currentTarget as HTMLElement).blur();
                                    onSubClick(e, sub.href);
                                  }}
                                  className="group/sub flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13.5px] font-semibold text-ink transition-colors hover:bg-cream-200/70 ta:text-[12.5px]"
                                >
                                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-cream-200/70 text-brand-500 transition-colors group-hover/sub:bg-brand-500 group-hover/sub:text-cream-100">
                                    <Icon className="size-4" />
                                  </span>
                                  <span className="min-w-0 leading-tight">{t.serviceNames[sub.id]}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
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
            {NAV_ITEMS.map((item, i) => {
              const groups = GROUPS[item.id];
              const subs = SUB_LINKS[item.id] ?? (groups ? [] : undefined);
              const isOpen = expanded === item.id;
              return (
                <li
                  key={item.id}
                  className={cn("overflow-hidden border-b border-ink/10 transition-all duration-700 ease-out", open ? "translate-y-0 opacity-100" : "translate-y-full opacity-0")}
                  style={{ transitionDelay: open ? `${200 + i * 70}ms` : "0ms" }}
                >
                  <div className="flex items-center gap-2">
                    <Link
                      href={hrefOf(item)}
                      onClick={(e) => onItemClick(e, item)}
                      aria-current={isActive(item) ? "page" : undefined}
                      className="group flex min-w-0 flex-1 items-center gap-4 py-[1.1rem]"
                    >
                      <span className="w-6 shrink-0 font-brand text-xs font-semibold text-sage-600">0{i + 1}</span>
                      <span
                        className={cn(
                          "min-w-0 flex-1 font-display text-[28px] font-semibold leading-tight tracking-tight transition-colors group-hover:text-sage-600 group-active:text-sage-600 ta:text-2xl",
                          isActive(item) && "text-sage-600"
                        )}
                      >
                        {t.nav[item.id]}
                      </span>
                      {!subs && (
                        <ArrowUpRight className="size-5 shrink-0 text-ink/30 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sage-600 group-active:text-sage-600" />
                      )}
                    </Link>
                    {subs && (
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        aria-label={t.nav[item.id]}
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full transition-all duration-300",
                          isOpen ? "rotate-180 bg-brand-500 text-cream-100" : "bg-cream-200/70 text-ink/60"
                        )}
                      >
                        <ChevronDown className="size-4" />
                      </button>
                    )}
                  </div>
                  {subs && (
                    <div
                      inert={!isOpen}
                      className={cn(
                        "grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        {groups?.map((g) => (
                          <div key={g.key} className="pb-4">
                            <Link
                              href={g.href}
                              onClick={leavePage}
                              className="mb-2 flex items-center justify-between rounded-xl px-1 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:text-[12.5px] ta:tracking-normal"
                            >
                              {t.menu[g.key]}
                              <span className="flex items-center gap-1 text-[12px] font-semibold normal-case tracking-normal text-ink-soft">
                                {t.menu.viewAll}
                                <ArrowUpRight className="size-3.5" />
                              </span>
                            </Link>
                            <ul className="grid grid-cols-2 gap-1.5">
                              {g.links.map((sub) => {
                                const Icon = MENU_ICON[sub.id];
                                return (
                                  <li key={sub.id}>
                                    <Link
                                      href={sub.href}
                                      onClick={(e) => {
                                        leavePage();
                                        onSubClick(e, sub.href);
                                      }}
                                      className="flex h-full min-h-12 items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2 text-[13px] font-semibold leading-tight text-ink ring-1 ring-brand-500/10 active:bg-cream-200 ta:text-[12px]"
                                    >
                                      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-cream-200/70 text-brand-500">
                                        <Icon className="size-3.5" />
                                      </span>
                                      <span className="min-w-0">{t.serviceNames[sub.id]}</span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                        <ul className={cn("grid grid-cols-2 gap-1.5 pb-4", groups && "hidden")}>
                          {subs.map((sub) => {
                            const Icon = MENU_ICON[sub.id];
                            return (
                              <li key={sub.id}>
                                <Link
                                  href={sub.href}
                                  onClick={(e) => {
                                    leavePage();
                                    onSubClick(e, sub.href);
                                  }}
                                  className="flex h-full min-h-12 items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2 text-[13px] font-semibold leading-tight text-ink ring-1 ring-brand-500/10 active:bg-cream-200 ta:text-[12px]"
                                >
                                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-cream-200/70 text-brand-500">
                                    <Icon className="size-3.5" />
                                  </span>
                                  <span className="min-w-0">{t.serviceNames[sub.id]}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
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

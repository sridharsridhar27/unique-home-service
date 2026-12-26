"use client";

import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Clock, MapPin, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { NAV_ITEMS, SITE, whatsappLink, type NavItem } from "@/lib/site";
import { cn } from "@/lib/utils";
import { GROUPS, MENU_ORIGIN, SUB_LINKS, isItemActive, itemHref, type NavId, type SubLink } from "./config";
import { MenuTile } from "./ServiceLink";

export const MOBILE_MENU_ID = "mobile-menu";

type Props = {
  open: boolean;
  pathname: string;
  onHome: boolean;
  onClose: () => void;
  onItemClick: (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => void;
  onSubClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
};

/**
 * Full-screen menu for phones and tablets (< 1280px).
 * Mounted lazily by the navbar (never on desktop), revealed with a circle clip-path
 * that grows out of the menu button.
 */
function MobileMenu({ open, pathname, onHome, onClose, onItemClick, onSubClick }: Props) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  // phones: which service list is expanded
  const [expanded, setExpanded] = useState<NavId | null>(null);
  // first paint happens in the closed state so the very first open still animates
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  const shown = open && entered;

  // Move keyboard focus into the menu when it opens
  useEffect(() => {
    if (!shown) return;
    const id = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true }), 350);
    return () => window.clearTimeout(id);
  }, [shown]);

  const subClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    onClose();
    onSubClick(e, href);
  };

  return (
    <div
      id={MOBILE_MENU_ID}
      role="dialog"
      aria-modal="true"
      aria-label={t.actions.openMenu}
      inert={!shown}
      className={cn(
        "fixed inset-0 z-40 overflow-hidden bg-canvas text-ink transition-[clip-path] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:duration-200 xl:hidden",
        shown ? "pointer-events-auto" : "pointer-events-none",
      )}
      style={{ clipPath: `circle(${shown ? "150%" : "0%"} at ${MENU_ORIGIN})` }}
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

      <div
        ref={panelRef}
        className="relative mx-auto flex h-full max-w-xl flex-col overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-28 short:pt-24"
      >
        <ul>
          {NAV_ITEMS.map((item, i) => {
            const groups = GROUPS[item.id];
            const subs = SUB_LINKS[item.id];
            const hasMenu = Boolean(groups || subs);
            const isOpen = expanded === item.id;
            const active = isItemActive(item, pathname);
            const listId = `mobile-sub-${item.id}`;

            return (
              <li
                key={item.id}
                className={cn(
                  "overflow-hidden border-b border-ink/10 transition-all duration-700 ease-out motion-reduce:transition-none",
                  shown ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
                )}
                style={{ transitionDelay: shown ? `${200 + i * 70}ms` : "0ms" }}
              >
                <div className="flex items-center gap-2">
                  <Link
                    href={itemHref(item, onHome)}
                    onClick={(e) => onItemClick(e, item)}
                    aria-current={active ? "page" : undefined}
                    className="group flex min-w-0 flex-1 items-center gap-4 rounded-lg py-[1.1rem] outline-none focus-visible:ring-2 focus-visible:ring-sage-600/40 short:py-3"
                  >
                    <span className="w-6 shrink-0 font-brand text-xs font-semibold text-sage-600">0{i + 1}</span>
                    <span
                      className={cn(
                        "min-w-0 flex-1 font-display text-[28px] font-semibold leading-tight tracking-tight transition-colors group-hover:text-sage-600 group-active:text-sage-600 max-[359px]:text-2xl ta:text-xl min-[420px]:ta:text-2xl",
                        active && "text-sage-600",
                      )}
                    >
                      {t.nav[item.id]}
                    </span>
                    {!hasMenu && (
                      <ArrowUpRight
                        aria-hidden
                        className="size-5 shrink-0 text-ink/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sage-600 group-active:text-sage-600"
                      />
                    )}
                  </Link>
                  {hasMenu && (
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      aria-controls={listId}
                      aria-label={t.nav[item.id]}
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-sage-600/50",
                        isOpen ? "rotate-180 bg-brand-500 text-cream-100" : "bg-cream-200/70 text-ink/60",
                      )}
                    >
                      <ChevronDown aria-hidden className="size-4" />
                    </button>
                  )}
                </div>

                {hasMenu && (
                  <div
                    id={listId}
                    inert={!isOpen}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      {groups?.map((g) => (
                        <div key={g.key} className="pb-4">
                          <Link
                            href={g.href}
                            onClick={onClose}
                            className="mb-2 flex items-center justify-between rounded-xl px-1 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-sage-600 outline-none focus-visible:ring-2 focus-visible:ring-sage-600/40 ta:text-[12.5px] ta:tracking-normal"
                          >
                            {t.menu[g.key]}
                            <span className="flex items-center gap-1 text-[12px] font-semibold normal-case tracking-normal text-ink-soft">
                              {t.menu.viewAll}
                              <ArrowUpRight aria-hidden className="size-3.5" />
                            </span>
                          </Link>
                          <TileGrid links={g.links} onClick={subClick} />
                        </div>
                      ))}
                      {subs && (
                        <div className="pb-4">
                          <TileGrid links={subs} onClick={subClick} />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div
          className={cn(
            "mt-auto pt-8 transition-all duration-700 ease-out motion-reduce:transition-none",
            shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
          )}
          style={{ transitionDelay: shown ? "550ms" : "0ms" }}
        >
          {/* contact card */}
          <div className="rounded-2xl bg-white/70 p-4 shadow-soft ring-1 ring-brand-500/10 backdrop-blur">
            <p className="flex items-center gap-3 text-sm text-ink-soft">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-300/60">
                <Clock aria-hidden className="size-4 text-brand-500" />
              </span>
              {t.info.hours}
            </p>
            <div className="my-3 h-px bg-ink/10" />
            <p className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-300/60">
                <MapPin aria-hidden className="size-4 text-brand-500" />
              </span>
              {t.info.address}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <a
              href={`tel:${SITE.phone}`}
              className="flex h-13 items-center justify-center gap-2 rounded-2xl bg-brand-500 text-sm font-bold text-cream-100 shadow-glow outline-none transition-transform focus-visible:ring-2 focus-visible:ring-sage-600/50 active:scale-[0.98] ta:text-[13px]"
            >
              <Phone aria-hidden className="size-4" />
              {t.actions.callNow}
            </a>
            <a
              href={whatsappLink(t.info.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-13 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-bold text-ink outline-none ring-1 ring-brand-500/15 transition-transform focus-visible:ring-2 focus-visible:ring-sage-600/50 active:scale-[0.98] ta:text-[13px]"
            >
              <FaWhatsapp aria-hidden className="size-5 text-whatsapp" />
              {t.actions.whatsapp}
            </a>
          </div>
          <p className="mt-3 text-center font-brand text-sm tracking-wider text-ink-soft">{SITE.phoneDisplay}</p>
        </div>
      </div>
    </div>
  );
}

function TileGrid({ links, onClick }: { links: readonly SubLink[]; onClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-1.5">
      {links.map((link) => (
        <MenuTile key={link.id} link={link} onClick={onClick} />
      ))}
    </ul>
  );
}

export default memo(MobileMenu);

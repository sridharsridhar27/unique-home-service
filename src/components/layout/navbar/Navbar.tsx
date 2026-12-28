"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import LanguageToggle from "@/components/ui/LanguageToggle";
import Wordmark from "@/components/ui/Wordmark";
import { SITE, type NavItem } from "@/lib/site";
import { cn } from "@/lib/utils";
import { DESKTOP_QUERY, SCROLLED_AT } from "./config";
import DesktopNav from "./DesktopNav";
import MobileMenu, { MOBILE_MENU_ID } from "./MobileMenu";
import { handleSamePageHash, useOnDesktop, useScrollLock, useScrolled, useScrollTo } from "./hooks";

/**
 * Site header: brand, desktop links (≥ 1280px), language toggle, call button and
 * the full-screen menu for phones / tablets. Fixed on top; turns to glass after scrolling.
 */
export default function Navbar() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const onHome = pathname === "/";
  const scrolled = useScrolled(SCROLLED_AT);
  const scrollTo = useScrollTo();
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  // The mobile menu is mounted on demand: idle time on phones/tablets, or the first
  // touch / hover / focus of the menu button. Desktop never pays for it.
  const [menuMounted, setMenuMounted] = useState(false);
  const mountMenu = useCallback(() => setMenuMounted(true), []);

  useEffect(() => {
    if (window.matchMedia(DESKTOP_QUERY).matches) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(mountMenu);
    return () => cancel(id);
  }, [mountMenu]);

  const close = useCallback(() => setOpen(false), []);
  useScrollLock(open, close);
  useOnDesktop(close);

  // Return keyboard focus to the menu button when the menu closes from inside it
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open && document.getElementById(MOBILE_MENU_ID)?.contains(document.activeElement)) {
      toggleRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open]);

  /** About / Other Services smooth-scroll on the home page; every other item navigates */
  const onItemClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => {
      setOpen(false);
      if (!("section" in item) || !onHome) return;
      e.preventDefault();
      scrollTo(item.section);
    },
    [onHome, scrollTo],
  );

  const onSubClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      handleSamePageHash(e, href, pathname);
    },
    [pathname],
  );

  const onBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    if (!onHome) return;
    e.preventDefault();
    scrollTo("top");
  };

  const glass = scrolled && !open;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="mx-auto max-w-7xl px-3 pt-3 md:px-6 md:pt-4">
          <nav
            aria-label={SITE.name}
            className={cn(
              "relative flex h-16 items-center justify-between gap-3 rounded-2xl px-2 transition-[background-color,box-shadow] duration-500 sm:px-3",
              glass ? "bg-cream-50/85 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-xl" : "bg-transparent",
            )}
          >
            {/* ── Brand ── */}
            <Link
              href="/"
              aria-label={SITE.name}
              onClick={onBrandClick}
              className="flex min-w-0 items-center gap-1.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-sage-600/40 min-[380px]:gap-2 sm:gap-2.5"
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
                  glass && "min-[380px]:h-9 sm:h-10",
                )}
              />
              {/* the tagline stays visible after scrolling too */}
              <Wordmark />
            </Link>

            {/* ── Desktop links (≥ 1280px) ── */}
            <DesktopNav pathname={pathname} onHome={onHome} onItemClick={onItemClick} onSubClick={onSubClick} />

            {/* ── Actions ── */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <LanguageToggle className="hidden sm:flex" />
              <LanguageToggle compact className="sm:hidden" />
              <a
                href={`tel:${SITE.phone}`}
                className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-brand-500 px-4 text-sm font-bold leading-none text-cream-100 shadow-glow outline-none transition-colors hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 md:flex ta:text-[13px]"
              >
                <Phone aria-hidden className="size-4" />
                {t.actions.callNow}
              </a>
              <button
                ref={toggleRef}
                type="button"
                onClick={() => {
                  mountMenu();
                  setOpen((v) => !v);
                }}
                onPointerEnter={mountMenu}
                onPointerDown={mountMenu}
                onFocus={mountMenu}
                aria-expanded={open}
                aria-controls={MOBILE_MENU_ID}
                aria-label={open ? t.actions.closeMenu : t.actions.openMenu}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 xl:hidden",
                  open ? "bg-cream-200 text-ink ring-1 ring-brand-500/15" : "bg-brand-500 text-cream-100",
                )}
              >
                {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
              </button>
            </div>
          </nav>
        </div>
      </header>

      {menuMounted && (
        <MobileMenu
          open={open}
          pathname={pathname}
          onHome={onHome}
          onClose={close}
          onItemClick={onItemClick}
          onSubClick={onSubClick}
        />
      )}
    </>
  );
}

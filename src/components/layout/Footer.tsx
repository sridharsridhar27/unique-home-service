"use client";

import { useEffect, useState, type ComponentType } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLenis } from "lenis/react";
import { ArrowUp, Bug, CalendarDays, Clock, HardHat, KeyRound, MapPin, Navigation, PartyPopper, Phone, Sparkles, Truck, Wrench } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { GOOGLE_RATING, GOOGLE_REVIEWS_URL } from "@/lib/reviews";
import {
  BUILD_PATH,
  CLEANING_PATH,
  EVENT_PATH,
  PEST_PATH,
  RENT_PATH,
  SHIFT_PATH,
  SITE,
  TECH_PATH,
  whatsappLink,
} from "@/lib/site";
import { cn } from "@/lib/utils";

const JUSTDIAL_URL =
  "https://www.justdial.com/Tirupattur/Unique-Home-Service-Near-By-Idbi-Bank-Tirupattur/9999PX416-X416-250220063337-M5S1_BZDET/reviews";
const INSTAGRAM_URL = "https://www.instagram.com/uniquehomeservice_tiruppattur/";
/** the shop on Google Maps (Pudupet Rd, near IDBI Bank) */
const MAP_EMBED = "https://maps.google.com/maps?q=Unique%20Home%20Service%2C%20Pudupet%20Rd%2C%20Tirupathur%2C%20Tamil%20Nadu%20635601&z=16&hl=en&output=embed";
const MAP_DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=12.4916746,78.5629737";
const OPEN_HOUR = 8; // 8 AM – 9 PM, all 7 days (India time)
const CLOSE_HOUR = 21;

function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** open / closed right now, in India time — worked out after mount so server and browser agree */
function useOpenNow() {
  const [state, setState] = useState<{ open: boolean; year: number } | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(now));
      setState({ open: hour >= OPEN_HOUR && hour < CLOSE_HOUR, year: now.getFullYear() });
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return state;
}

type LinkItem = { href: string; label: string; Icon?: ComponentType<{ className?: string }> };

function ServiceList({ items }: { items: LinkItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1 md:grid-cols-1">
      {items.map(({ href, label, Icon }) => (
        <li key={href}>
          <Link
            href={href}
            className="group/l -mx-2 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[14px] text-cream-100/85 transition-colors hover:bg-white/[0.07] hover:text-white ta:text-[13px]"
          >
            {Icon && (
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-cream-300/12 text-cream-300 ring-1 ring-cream-300/15 transition-colors group-hover/l:bg-cream-100 group-hover/l:text-brand-500">
                <Icon className="size-3.5" />
              </span>
            )}
            <span className="min-w-0 leading-snug">{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer() {
  const { t } = useLanguage();
  const f = t.footer;
  const m = t.menu;
  const lenis = useLenis();
  const now = useOpenNow();

  const categories: LinkItem[] = [
    { href: CLEANING_PATH, label: m.cleaningTitle, Icon: Sparkles },
    { href: TECH_PATH, label: m.technicalTitle, Icon: Wrench },
    { href: SHIFT_PATH, label: m.shiftingTitle, Icon: Truck },
    { href: PEST_PATH, label: m.pestTitle, Icon: Bug },
    { href: BUILD_PATH, label: m.buildTitle, Icon: HardHat },
    { href: RENT_PATH, label: m.rentTitle, Icon: KeyRound },
    { href: EVENT_PATH, label: m.eventTitle, Icon: PartyPopper },
  ];

  const toTop = () => (lenis ? lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: "smooth" }));

  return (
    <footer className="relative bg-canvas pt-8 sm:pt-12">
      {/* ── deep green panel with one big sweeping curve at the top-left ── */}
      <div className="relative isolate overflow-hidden rounded-tl-[72px] bg-[linear-gradient(125deg,#0f3329_0%,#14463a_42%,#1b5e4a_78%,#226d55_100%)] pb-28 text-cream-100 sm:rounded-tl-[120px] md:pb-0 lg:rounded-tl-[180px]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-32 -top-40 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.22),transparent)]" />
          <div className="absolute -bottom-48 left-[10%] size-[560px] rounded-full bg-[radial-gradient(closest-side,rgb(8_30_24/0.55),transparent)]" />
          {/* thin sweeping lines */}
          <svg viewBox="0 0 1440 520" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none" stroke="rgb(199 217 203 / 0.09)" strokeWidth="1.5">
            <path d="M-40 420 C 320 260, 620 520, 980 300 S 1400 120, 1500 200" />
            <path d="M-40 470 C 360 330, 700 560, 1040 360 S 1420 210, 1500 260" />
            <path d="M600 -20 C 760 120, 1100 60, 1500 180" />
          </svg>
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-8 pt-20 min-[360px]:px-5 sm:px-8 sm:pt-24 lg:pl-14 lg:pt-20">
          {/* ── one row: brand · services · contact & hours · map ── */}
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-[1.15fr_0.85fr_1.05fr_1.15fr] lg:gap-x-7">
            {/* brand */}
            <div>
              <Link href="/" className="inline-flex items-center gap-3">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-cream-50 p-1.5 shadow-[0_12px_28px_-14px_rgb(0_0_0/0.6)] ring-4 ring-white/10">
                  <Image src="/logo-mark.svg" alt="" width={504} height={532} unoptimized className="h-11 w-auto" />
                </span>
                <span>
                  <span className="block font-brand text-[20px] font-extrabold leading-tight tracking-tight">
                    Unique <span className="text-cream-300">Home</span> Service
                  </span>
                  <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-cream-300/90 ta:text-[11px] ta:normal-case ta:tracking-normal">
                    {t.brand.tagline.join(" ")}
                  </span>
                </span>
              </Link>
              <p className="mt-5 text-[14px] leading-relaxed text-cream-100/70 ta:text-[13px]">{f.about}</p>
              <div className="mt-5 grid gap-2">
                <a
                  href={GOOGLE_REVIEWS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-fit items-center gap-2 rounded-full bg-white/[0.07] py-1.5 pl-1.5 pr-3.5 text-[12.5px] ring-1 ring-cream-300/15 transition-colors hover:bg-white/[0.12]"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-white">
                    <GoogleG className="size-4" />
                  </span>
                  <span className="font-extrabold">{GOOGLE_RATING.score}</span>
                  <span className="text-[#FBBC05]">★★★★★</span>
                  <span className="text-cream-100/60">
                    {GOOGLE_RATING.count} {f.reviewsOnGoogle}
                  </span>
                </a>
                <a
                  href={JUSTDIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-fit items-center gap-2 rounded-full bg-white/[0.07] py-1.5 pl-1.5 pr-3.5 text-[12.5px] ring-1 ring-cream-300/15 transition-colors hover:bg-white/[0.12]"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-white font-display text-[11px] font-black text-[#0f6bd8]">Jd</span>
                  <span className="font-extrabold">4.8</span>
                  <span className="text-[#FBBC05]">★★★★★</span>
                  <span className="text-cream-100/60">209 {f.ratingsOnJustdial}</span>
                </a>
              </div>
            </div>

            {/* services */}
            <div>
              <h3 className="mb-4 text-[12px] font-bold uppercase tracking-[0.18em] text-cream-300 ta:text-[12.5px] ta:tracking-normal">{f.services}</h3>
              <ServiceList items={categories} />
            </div>

            {/* contact + hours */}
            <div className="rounded-[26px] bg-white/[0.06] p-5 ring-1 ring-cream-300/15 backdrop-blur-sm sm:p-6">
              <span className="inline-flex rounded-full bg-cream-300/15 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-300 ta:text-[11px] ta:normal-case ta:tracking-normal">
                {f.office}
              </span>
              <p className="mt-3.5 flex gap-2.5 text-[14px] leading-relaxed text-cream-100/85 ta:text-[13px]">
                <MapPin className="mt-1 size-4 shrink-0 text-cream-300" />
                {t.info.address}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={`tel:${SITE.phone}`}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-cream-100 text-[13px] font-bold text-brand-500 transition-transform hover:-translate-y-0.5 ta:text-[12px]"
                >
                  <Phone className="size-4" />
                  {f.callShort}
                </a>
                <a
                  href={whatsappLink(t.info.whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-whatsapp text-[13px] font-bold text-brand-900 transition-transform hover:-translate-y-0.5"
                >
                  <FaWhatsapp className="size-4" />
                  WhatsApp
                </a>
              </div>
              <a href={`tel:${SITE.phone}`} className="mt-2.5 block text-center text-[13px] font-semibold tracking-wide text-cream-100/75 hover:text-white">
                {SITE.phoneDisplay}
              </a>

              <div className="mt-4 border-t border-cream-300/15 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-cream-300 ta:text-[12px] ta:normal-case ta:tracking-normal">{f.hoursTitle}</h4>
                  {now && (
                    <span className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold", now.open ? "bg-[#dcf5e4] text-[#1c7a43]" : "bg-amber-100 text-amber-800")}>
                      <span className="relative flex size-1.5">
                        {now.open && <span className="absolute inset-0 animate-ping rounded-full bg-[#22a95a] opacity-70" />}
                        <span className={cn("relative size-1.5 rounded-full", now.open ? "bg-[#22a95a]" : "bg-amber-500")} />
                      </span>
                      {now.open ? f.openNow : f.closedNow}
                    </span>
                  )}
                </div>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-cream-100/85 ta:text-[12.5px]">
                  <CalendarDays className="size-4 shrink-0 text-cream-300" />
                  {f.days}
                  <span className="text-cream-300/50">·</span>
                  <Clock className="size-4 shrink-0 text-cream-300" />
                  <span className="font-bold">{f.time}</span>
                </p>
              </div>
            </div>

            {/* map */}
            <div className="relative min-h-[300px] overflow-hidden rounded-[26px] bg-[#dfe7df] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/15">
              <iframe
                title={f.mapTitle}
                src={MAP_EMBED}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 size-full border-0"
              />
              <a
                href={MAP_DIRECTIONS}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute inset-x-3 bottom-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-500 text-[13.5px] font-bold text-cream-100 shadow-lg transition-colors hover:bg-brand-600 ta:text-[12.5px]"
              >
                <Navigation className="size-4" />
                {f.directions}
              </a>
            </div>
          </div>

          {/* areas */}
          <div className="mt-10 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12px] font-bold uppercase tracking-[0.18em] text-cream-300 ta:text-[12.5px] ta:tracking-normal">{f.areas}</span>
            {f.areaList.map((a) => (
              <span key={a} className="rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-semibold text-cream-100/85 ring-1 ring-cream-300/15 ta:text-[12px]">
                {a}
              </span>
            ))}
          </div>

          {/* bottom bar */}
          <div className="mt-8 flex flex-col-reverse items-center justify-between gap-4 border-t border-cream-300/15 pt-6 text-[12.5px] text-cream-100/60 sm:flex-row ta:text-[12px]">
            <p>
              © {now?.year ?? ""} {SITE.name}. {f.rights}
            </p>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={f.instagram}
              className="grid size-10 place-items-center rounded-xl bg-white/[0.08] text-cream-100 ring-1 ring-cream-300/15 transition-colors hover:bg-[linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)]"
            >
              <FaInstagram className="size-[18px]" />
            </a>
            <button
              type="button"
              onClick={toTop}
              className="group flex items-center gap-2 rounded-full bg-white/[0.08] px-4 py-2 font-semibold text-cream-100/85 ring-1 ring-cream-300/15 transition-colors hover:bg-cream-100 hover:text-brand-500 md:mr-20"
            >
              {f.backToTop}
              <ArrowUp className="size-4 transition-transform group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

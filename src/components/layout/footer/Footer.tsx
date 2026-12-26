"use client";

import ContactCard from "./ContactCard";
import FooterBottom from "./FooterBottom";
import FooterBrand from "./FooterBrand";
import FooterServices from "./FooterServices";
import MapCard from "./MapCard";
import { useOpenNow } from "./useOpenNow";

/** Decorative glows + thin sweeping lines behind the green panel (static, no animation) */
function PanelDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -right-32 -top-40 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.22),transparent)]" />
      <div className="absolute -bottom-48 left-[10%] size-[560px] rounded-full bg-[radial-gradient(closest-side,rgb(8_30_24/0.55),transparent)]" />
      <svg viewBox="0 0 1440 520" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none" stroke="rgb(199 217 203 / 0.09)" strokeWidth="1.5">
        <path d="M-40 420 C 320 260, 620 520, 980 300 S 1400 120, 1500 200" />
        <path d="M-40 470 C 360 330, 700 560, 1040 360 S 1420 210, 1500 260" />
        <path d="M600 -20 C 760 120, 1100 60, 1500 180" />
      </svg>
    </div>
  );
}

/** Site footer: brand · services · contact & hours · map, then areas and the bottom bar */
export default function Footer() {
  const now = useOpenNow();

  return (
    <footer className="relative bg-canvas pt-8 sm:pt-12">
      <div className="relative isolate overflow-hidden rounded-tl-[72px] bg-[linear-gradient(125deg,#0f3329_0%,#14463a_42%,#1b5e4a_78%,#226d55_100%)] pb-28 text-cream-100 sm:rounded-tl-[120px] md:pb-0 lg:rounded-tl-[180px]">
        <PanelDecor />

        <div className="mx-auto max-w-7xl px-4 pb-8 pt-20 min-[360px]:px-5 sm:px-8 sm:pt-24 lg:pl-14 lg:pt-20">
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-[1.15fr_0.85fr_1.05fr_1.15fr] lg:gap-x-7">
            <FooterBrand />
            <FooterServices />
            <ContactCard open={now?.open ?? null} />
            <MapCard />
          </div>
          <FooterBottom year={now?.year ?? null} />
        </div>
      </div>
    </footer>
  );
}

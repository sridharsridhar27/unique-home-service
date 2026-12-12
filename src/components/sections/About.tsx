"use client";

import Image from "next/image";
import { useRef } from "react";
import { Award, BadgeCheck, MapPin, MessageCircle, Phone, Sparkles, Star, Wrench } from "lucide-react";
import Link from "next/link";
import { SERVICE_ICON, SHIFT_ICON } from "@/components/services/icons";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { gsap, useGSAP } from "@/lib/gsap";
import { CLEANING_PATH, SHIFT_PATH, SITE, TECH_PATH, whatsappLink } from "@/lib/site";

/*
 * Home page → About.
 * "The door opens": an arch outline draws itself, two ivory doors swing open in 3D
 * and Rajesh steps out of the light. His name fills in with ink, the stats count up,
 * and on desktop the whole portrait tilts gently toward the cursor.
 */
const PHOTO = "/RajeshUniqueHomeService-4k.jpg";

/** the three service areas Rajesh leads (links to their pages) */
const LEADS = [
  { key: "cleaning", href: CLEANING_PATH, Icon: SERVICE_ICON.house },
  { key: "technical", href: TECH_PATH, Icon: Wrench },
  { key: "shifting", href: SHIFT_PATH, Icon: SHIFT_ICON.home },
] as const;
/** icons for: years · services · reviews · towns */
const STAT_ICONS = [Award, Sparkles, Star, MapPin];

export default function About() {
  const { t, lang } = useLanguage();
  const a = t.about;
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        /* ── portrait: outline → doors → light ── */
        gsap.set(".ab-door", { autoAlpha: 1, rotateY: 0, transformPerspective: 1100 });
        const tl = gsap.timeline({
          scrollTrigger: { trigger: stageRef.current, start: "top 72%", once: true },
          defaults: { ease: "power3.out" },
        });
        tl.from(".ab-glow", { scale: 0.4, autoAlpha: 0, duration: 1.4 }, 0)
          .fromTo(".ab-line-path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut", stagger: 0.15 }, 0)
          .to(".ab-door-l", { rotateY: -112, duration: 1.4, ease: "power3.inOut" }, 0.9)
          .to(".ab-door-r", { rotateY: 112, duration: 1.4, ease: "power3.inOut" }, 0.9)
          .to(".ab-door", { autoAlpha: 0, duration: 0.35 }, 1.95)
          .fromTo(".ab-photo", { scale: 1.22 }, { scale: 1, duration: 2, ease: "power2.out" }, 0.95)
          .fromTo(".ab-sweep", { xPercent: -130, autoAlpha: 1 }, { xPercent: 360, duration: 1.4, ease: "power2.inOut" }, 1.7)
          .set(".ab-sweep", { autoAlpha: 0 }, 3.1)
          .from(".ab-pop", { scale: 0.5, autoAlpha: 0, duration: 0.8, ease: "back.out(1.8)", stagger: 0.14 }, 1.8)
          .from(".ab-plate", { y: 24, autoAlpha: 0, duration: 0.8 }, 2.0);

        // slow parallax of the photo inside the arch
        gsap.fromTo(
          ".ab-parallax",
          { yPercent: -5 },
          { yPercent: 5, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } }
        );

        /* ── copy: masked lines → ink name → counters ── */
        const copy = gsap.timeline({
          scrollTrigger: { trigger: ".ab-copy", start: "top 78%", once: true },
          defaults: { ease: "power3.out" },
        });
        copy
          .from(".ab-eyebrow", { y: 16, autoAlpha: 0, duration: 0.6 })
          .from(".ab-title-line", { yPercent: 110, duration: 1, stagger: 0.12, ease: "power4.out" }, 0.1)
          .fromTo(".ab-ink", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "power2.inOut" }, 0.5)
          .from(".ab-fade", { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 0.8)
          .from(".ab-rule", { scaleX: 0, transformOrigin: "left center", duration: 0.9, stagger: 0.1, ease: "power2.inOut" }, 1);

        gsap.utils.toArray<HTMLElement>(".ab-count").forEach((el, i) => {
          const to = Number(el.dataset.to);
          const n = { v: 0 };
          el.textContent = "0";
          copy.to(n, { v: to, duration: 1.6, ease: "power2.out", onUpdate: () => { el.textContent = String(Math.round(n.v)); } }, 1 + i * 0.1);
        });
      });

      /* ── cursor tilt (desktop pointers only) ── */
      mm.add("(prefers-reduced-motion: no-preference) and (pointer: fine) and (min-width: 1024px)", () => {
        const stage = stageRef.current;
        if (!stage) return;
        // animate plain numbers, then write the transform — quickTo can't reset 3D rotations directly
        const tilt = { x: 0, y: 0 };
        const apply = () => gsap.set(stage, { rotateX: tilt.x, rotateY: tilt.y, transformPerspective: 1200 });
        const rx = gsap.quickTo(tilt, "x", { duration: 0.8, ease: "power3.out", onUpdate: apply });
        const ry = gsap.quickTo(tilt, "y", { duration: 0.8, ease: "power3.out", onUpdate: apply });
        const move = (e: PointerEvent) => {
          const r = stage.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 9);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
        };
        const leave = () => { rx(0); ry(0); };
        stage.addEventListener("pointermove", move);
        stage.addEventListener("pointerleave", leave);
        return () => {
          stage.removeEventListener("pointermove", move);
          stage.removeEventListener("pointerleave", leave);
        };
      });
    },
    { scope: ref }
  );

  return (
    <section
      ref={ref}
      id="about"
      aria-labelledby="about-title"
      className="relative isolate overflow-clip bg-canvas py-20 text-ink sm:py-24 lg:flex lg:min-h-[calc(100svh-88px)] lg:flex-col lg:justify-center lg:py-8"
    >
      {/* backdrop: forest glow + fine grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-10 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.75),transparent)] lg:size-[760px]" />
        <div className="absolute -right-40 bottom-0 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.28),transparent)] lg:size-[620px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(23_61_50/0.045)_1px,transparent_1px),linear-gradient(90deg,rgb(23_61_50/0.045)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-16 px-4 min-[360px]:px-5 sm:px-8 lg:max-w-6xl lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        {/* ── Portrait ── */}
        <div className="relative mx-auto w-[min(74vw,360px)] sm:w-[380px] lg:w-[min(100%,330px)] xl:w-[min(100%,350px)]">
          <div ref={stageRef} className="relative aspect-[3/4]">
            <div className="ab-glow absolute -inset-[18%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.45),transparent)]" />

            {/* arch outlines */}
            <svg aria-hidden viewBox="0 0 300 400" preserveAspectRatio="none" className="absolute -inset-3 size-[calc(100%+1.5rem)] overflow-visible sm:-inset-4 sm:size-[calc(100%+2rem)]">
              <path className="ab-line-path" pathLength={1} strokeDasharray="1" d="M2 398V150A148 148 0 0 1 298 150V398Z" fill="none" stroke="#3e7a5c" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
            </svg>
            <svg aria-hidden viewBox="0 0 300 400" preserveAspectRatio="none" className="absolute -inset-7 size-[calc(100%+3.5rem)] overflow-visible opacity-70 sm:-inset-9 sm:size-[calc(100%+4.5rem)]">
              <path className="ab-line-path" pathLength={1} strokeDasharray="1" d="M2 398V150A148 148 0 0 1 298 150V398" fill="none" stroke="#8dbf9f" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            </svg>

            {/* a slow light running around the arch */}
            <div aria-hidden className="ab-sheen absolute -inset-[3px] rounded-t-[999px] rounded-b-[31px]" />

            {/* the arch window */}
            <div className="absolute inset-0 overflow-hidden rounded-t-[999px] rounded-b-[28px] bg-brand-500 shadow-[0_40px_80px_-30px_rgb(23_61_50/0.55)] ring-1 ring-brand-500/10">
              <div className="ab-parallax absolute inset-x-0 -inset-y-[6%]">
                <div className="ab-photo relative size-full">
                  <Image
                    src={PHOTO}
                    alt={a.photoAlt}
                    fill
                    sizes="(min-width: 1024px) 350px, (min-width: 640px) 380px, 74vw"
                    className="object-cover object-[50%_20%]"
                  />
                </div>
              </div>
              {/* light sweep */}
              <div aria-hidden className="ab-sweep invisible absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-16deg] bg-gradient-to-r from-transparent via-cream-100/25 to-transparent" />
              {/* doors */}
              <Door side="l" />
              <Door side="r" />
            </div>

            {/* rotating years ring */}
            <div className="ab-pop absolute -right-5 top-[16%] grid size-[96px] place-items-center rounded-full bg-brand-500 shadow-xl ring-1 ring-cream-300/30 sm:-right-10 sm:size-[118px] lg:-right-8 lg:size-[100px]">
              <svg aria-hidden viewBox="0 0 120 120" className="ab-spin absolute inset-0 size-full">
                <defs>
                  <path id="ab-ring" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
                </defs>
                <text className="fill-cream-300 text-[9.4px] font-semibold tracking-[0.18em] ta:text-[9px] ta:tracking-[0.04em]">
                  <textPath key={lang} href="#ab-ring">{a.ring}</textPath>
                </text>
              </svg>
              <div className="text-center leading-none">
                <span className="font-display text-[28px] font-extrabold text-cream-100 sm:text-[34px] lg:text-[28px]">8+</span>
                <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-cream-300 ta:text-[8px] ta:tracking-normal">{a.years}</span>
              </div>
            </div>

            {/* name plate */}
            <div className="ab-plate absolute inset-x-4 -bottom-6 rounded-2xl bg-white/90 px-4 py-3 text-center shadow-[0_18px_40px_-16px_rgb(23_61_50/0.4)] ring-1 ring-brand-500/10 backdrop-blur-md sm:inset-x-8">
              <p className="flex items-center justify-center gap-1.5 font-display text-[16px] font-bold text-ink ta:font-tamil">
                <BadgeCheck className="size-4.5 text-sage-600" />
                {a.founder}
              </p>
              <p className="text-[12px] font-semibold text-sage-600">Unique Home Service</p>
            </div>
          </div>
        </div>

        {/* ── Copy ── */}
        <div key={lang} className="ab-copy">
          <span className="ab-eyebrow inline-flex items-center gap-2 rounded-full bg-cream-50 px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
            <span className="size-1.5 rounded-full bg-sage-600" />
            {a.eyebrow}
          </span>

          <h2 id="about-title" className="mt-5 lg:mt-3 text-[clamp(1.9rem,8vw,3.6rem)] font-bold leading-[1.08] lg:text-[2.25rem] ta:text-[clamp(1.45rem,6vw,2.7rem)] ta:leading-[1.35] ta:lg:text-[1.75rem]">
            {a.title.map((line, i) => (
              <span key={i} className="block overflow-hidden pb-1">
                <span className={i === 1 ? "ab-title-line block text-sage-600" : "ab-title-line block"}>{line}</span>
              </span>
            ))}
          </h2>

          {/* name in ink */}
          <div className="relative mt-6 inline-block font-display text-[clamp(3.2rem,15vw,6rem)] lg:mt-2 lg:text-[3.5rem] font-extrabold leading-[1.18] tracking-tight ta:text-[clamp(2.4rem,11vw,4.4rem)] ta:font-tamil ta:leading-[1.45] ta:lg:text-[2.6rem]">
            <span aria-hidden className="text-transparent [-webkit-text-stroke:1.25px_rgb(62_122_92/0.45)]">{a.name}</span>
            <span className="ab-ink absolute inset-0 bg-gradient-to-r from-brand-500 via-sage-600 to-brand-400 bg-clip-text text-transparent">{a.name}</span>
          </div>
          <p className="ab-fade mt-2 text-sm font-semibold text-sage-600">
            {a.degree} · {a.role}
          </p>

          <p className="ab-fade mt-6 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base lg:mt-3 lg:text-[14.5px] ta:text-[14.5px] ta:lg:text-[14px] ta:leading-[1.9]">{a.bio}</p>


          {/* the services he leads */}
          <div className="ab-fade mt-6 flex flex-wrap items-center gap-2 lg:mt-4">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:text-[11.5px] ta:tracking-normal">{a.leads}</span>
            {LEADS.map(({ key, href, Icon }) => (
              <Link
                key={key}
                href={href}
                className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-ink shadow-soft ring-1 ring-brand-500/10 transition hover:-translate-y-0.5 hover:ring-brand-500/25 ta:text-[12px]"
              >
                <Icon className="size-3.5 text-sage-600" />
                {a.leadsItems[key]}
              </Link>
            ))}
          </div>

          {/* stats */}
          <dl className="ab-fade mt-7 grid grid-cols-2 overflow-hidden rounded-[22px] bg-white/75 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md sm:grid-cols-4 lg:mt-5">
            {a.stats.map((s, i) => {
              const Icon = STAT_ICONS[i];
              return (
                <div
                  key={s.label}
                  className={`relative flex flex-col px-4 py-4 sm:px-5 lg:py-3 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""} border-brand-500/10`}
                >
                  <span className="ab-rule absolute left-4 top-0 h-0.5 w-8 rounded-full bg-sage-600 sm:left-5" />
                  <Icon className="size-4 text-sage-600" />
                  <dd className="mt-2 font-display text-[clamp(1.7rem,7vw,2.2rem)] font-extrabold leading-none text-ink lg:text-[1.75rem]">
                    <span className="ab-count" data-to={s.value}>{s.value}</span>
                    <span className="text-sage-600">{s.suffix}</span>
                  </dd>
                  <dt className="order-last mt-1.5 text-[12.5px] font-medium leading-tight text-ink-soft ta:text-[11.5px]">{s.label}</dt>
                </div>
              );
            })}
          </dl>

          {/* talk / call */}
          <div className="ab-fade mt-7 flex flex-wrap gap-3 lg:mt-5">
            <a
              href={whatsappLink(a.message)}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-brand-500 px-6 text-sm font-bold text-cream-100 shadow-lg shadow-brand-500/25 transition-colors hover:bg-brand-600 ta:text-[13px]"
            >
              <MessageCircle className="size-4.5" />
              {a.cta}
              <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
            </a>
            <a
              href={`tel:${SITE.phone}`}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-brand-500 shadow-soft ring-1 ring-brand-500/15 transition hover:ring-brand-500/30 ta:text-[13px]"
            >
              <Phone className="size-4" />
              {t.actions.callNow}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** An ivory door panel that swings open on its outer hinge. Hidden until JS animates it. */
function Door({ side }: { side: "l" | "r" }) {
  const left = side === "l";
  return (
    <div
      aria-hidden
      className={`ab-door ab-door-${side} invisible absolute inset-y-0 w-1/2 bg-gradient-to-b from-cream-50 to-cream-200 ${
        left ? "left-0 origin-left border-r" : "right-0 origin-right border-l"
      } border-brand-500/15`}
    >
      {/* panel insets */}
      <div className="absolute inset-x-[16%] top-[30%] h-[28%] rounded-md ring-1 ring-brand-500/10" />
      <div className="absolute inset-x-[16%] bottom-[8%] h-[26%] rounded-md ring-1 ring-brand-500/10" />
      {/* handle */}
      <div className={`absolute top-[60%] h-10 w-1.5 rounded-full bg-brand-500/50 ${left ? "right-3" : "left-3"}`} />
    </div>
  );
}

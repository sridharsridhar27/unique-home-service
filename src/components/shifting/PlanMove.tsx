"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { whatsappLink, type ShiftId } from "@/lib/site";
import { cn } from "@/lib/utils";

/*
 * "Plan my move": a short form that turns into a ready-to-send WhatsApp message.
 * No prices are shown — Rajesh replies with a quote for the exact move.
 */
export default function PlanMove({ cargo }: { cargo: ShiftId }) {
  const { t, lang } = useLanguage();
  const pl = t.shift.plan;
  const what = pl.what[cargo];
  const multi = cargo === "appliances";

  // answers are kept per cargo type, so switching House ↔ Goods doesn't mix them up
  const [picks, setPicks] = useState<Record<ShiftId, number[]>>({ home: [1], appliances: [], goods: [0] });
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [floor, setFloor] = useState(0);
  const [lift, setLift] = useState<boolean | null>(null);

  const chosen = picks[cargo];
  const toggle = (i: number) =>
    setPicks((p) => ({
      ...p,
      [cargo]: multi ? (p[cargo].includes(i) ? p[cargo].filter((x) => x !== i) : [...p[cargo], i]) : [i],
    }));

  const ready = from.trim().length > 1 && to.trim().length > 1;
  const niceDate = date
    ? new Date(`${date}T00:00`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";

  const message = [
    pl.msgIntro,
    `${pl.msgWhat}: ${t.shift.items[cargo].label}${chosen.length ? ` — ${chosen.map((i) => what.options[i]).join(", ")}` : ""}`,
    `${pl.from}: ${from.trim()}`,
    `${pl.to}: ${to.trim()}`,
    niceDate && `${pl.date}: ${niceDate}`,
    `${pl.floor}: ${pl.floors[floor]}${lift === null ? "" : ` · ${pl.msgLift}: ${lift ? pl.yes : pl.no}`}`,
  ]
    .filter(Boolean)
    .join("\n");

  const chip = (on: boolean) =>
    cn(
      "rounded-xl px-3 py-2 text-[13px] font-semibold outline-none transition-all focus-visible:ring-2 focus-visible:ring-sage-600/50 active:scale-[0.97] ta:text-[12px]",
      on ? "bg-brand-500 text-cream-100 shadow-glow" : "bg-cream-50 text-ink ring-1 ring-brand-500/12 hover:bg-cream-200/60"
    );
  const label = "text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:text-[11.5px] ta:tracking-normal";
  const input =
    "h-11 w-full rounded-xl bg-cream-50 pl-9 pr-3 text-[16px] font-medium text-ink ring-1 ring-brand-500/12 outline-none transition placeholder:text-ink-soft/50 focus:ring-2 focus:ring-sage-600 sm:text-[14px] ta:sm:text-[13px]"; // 16px on phones: stops iOS zooming in on tap

  return (
    <div className="rounded-[28px] bg-white p-5 shadow-soft ring-1 ring-brand-500/10 sm:p-7">
      <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">{pl.title}</h2>
      <p className="mt-1.5 text-[13.5px] leading-snug text-ink-soft sm:text-[14.5px] ta:text-[12.5px]">{pl.subtitle}</p>

      {/* 1 · what */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">01</span>
          {what.label}
        </legend>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {what.options.map((o, i) => (
            <button key={o} type="button" aria-pressed={chosen.includes(i)} onClick={() => toggle(i)} className={chip(chosen.includes(i))}>
              {o}
            </button>
          ))}
        </div>
      </fieldset>

      {/* 2 · from → to */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">02</span>
          {pl.from} → {pl.to}
        </legend>
        <div className="mt-2.5 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
          <label className="relative block">
            <span className="sr-only">{pl.from}</span>
            <MapPin aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sage-600" />
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder={pl.fromPlaceholder} autoComplete="address-level2" className={input} />
          </label>
          <ArrowRight aria-hidden className="mx-auto hidden size-4 text-ink-soft/50 sm:block" />
          <label className="relative block">
            <span className="sr-only">{pl.to}</span>
            <MapPin aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-500" />
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder={pl.toPlaceholder} autoComplete="address-level2" className={input} />
          </label>
        </div>
      </fieldset>

      {/* 3 · when + floor */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">03</span>
          {pl.date} · {pl.floor}
        </legend>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-[minmax(0,180px)_1fr]">
          <label className="relative block">
            <span className="sr-only">{pl.date}</span>
            <CalendarDays aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sage-600" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              // past dates can't be picked; "today" is read on tap, not while the page is pre-rendered
              onFocus={(e) => {
                e.currentTarget.min = new Date().toISOString().slice(0, 10);
              }}
              className={input}
            />
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {pl.floors.map((f, i) => (
              <button key={f} type="button" aria-pressed={floor === i} onClick={() => setFloor(i)} className={chip(floor === i)}>
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-ink ta:text-[12px]">{pl.lift}</span>
          {[true, false].map((v) => (
            <button key={String(v)} type="button" aria-pressed={lift === v} onClick={() => setLift(lift === v ? null : v)} className={chip(lift === v)}>
              {v ? pl.yes : pl.no}
            </button>
          ))}
        </div>
      </fieldset>

      <a
        href={ready ? whatsappLink(message) : undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!ready}
        aria-describedby={ready ? undefined : "plan-hint"}
        onClick={(e) => !ready && e.preventDefault()}
        className={cn(
          "mt-6 flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-2 text-center text-[14px] font-bold leading-tight outline-none transition-all focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 ta:text-[13px]",
          ready
            ? "bg-brand-500 text-cream-100 shadow-glow hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98]"
            : "cursor-not-allowed bg-brand-500/30 text-cream-100"
        )}
      >
        <FaWhatsapp aria-hidden className={cn("size-5 shrink-0", ready ? "text-whatsapp" : "text-cream-100/80")} />
        {pl.send}
      </a>
      {!ready && <p id="plan-hint" className="mt-2 text-center text-[12px] text-ink-soft ta:text-[11px]">{pl.hint}</p>}
    </div>
  );
}

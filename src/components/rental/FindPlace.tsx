"use client";

import { useState } from "react";
import { CalendarDays, IndianRupee, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { RENT_ICON } from "@/components/services/icons";
import { RENT_IDS, whatsappLink, type RentId } from "@/lib/site";
import { cn } from "@/lib/utils";

/*
 * "Find me a place": what the visitor is looking for, turned into a ready-to-send WhatsApp message.
 * Sizes follow the kind of place (BHK for a house, sq.ft for a shop or office). No prices of ours anywhere —
 * the budget is the visitor's own.
 */
export default function FindPlace({ type: initial }: { type: RentId }) {
  const { t, lang } = useLanguage();
  const f = t.rent.form;
  const items = t.rent.items;

  const [type, setType] = useState<RentId | null>(initial);
  const [size, setSize] = useState<number | null>(null);
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");

  const sizes = type === "residential" ? f.houseSizes : type ? f.spaceSizes : [];
  const pick = (id: RentId) => {
    setType(type === id ? null : id);
    setSize(null); // sizes differ per kind of place
  };
  const ready = type !== null && area.trim().length > 1;
  const niceDate = date
    ? new Date(`${date}T00:00`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";

  const message = [
    f.msgIntro,
    type && `${f.type}: ${t.serviceNames[type]}${size !== null && sizes[size] ? ` · ${sizes[size]}` : ""}`,
    `${f.area}: ${area.trim()}`,
    budget.trim() && `${f.budget}: ${budget.trim()}`,
    niceDate && `${f.date}: ${niceDate}`,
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
      <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">{f.title}</h2>
      <p className="mt-1.5 text-[13.5px] leading-snug text-ink-soft sm:text-[14.5px] ta:text-[12.5px]">{f.subtitle}</p>

      {/* 1 · what kind of place, and how big */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">01</span>
          {f.type} · {f.size}
        </legend>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {RENT_IDS.map((id) => {
            const Icon = RENT_ICON[id];
            return (
              <button key={id} type="button" aria-pressed={type === id} onClick={() => pick(id)} className={cn(chip(type === id), "flex items-center justify-center gap-1.5 px-2")}>
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{items[id].label}</span>
              </button>
            );
          })}
        </div>
        {sizes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sizes.map((o, i) => (
              <button key={o} type="button" aria-pressed={size === i} onClick={() => setSize(size === i ? null : i)} className={chip(size === i)}>
                {o}
              </button>
            ))}
          </div>
        )}
      </fieldset>

      {/* 2 · where + budget */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">02</span>
          {f.area} · {f.budget}
        </legend>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[1.4fr_1fr]">
          <label className="relative block">
            <span className="sr-only">{f.area}</span>
            <MapPin aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sage-600" />
            <input value={area} onChange={(e) => setArea(e.target.value)} placeholder={f.areaPlaceholder} autoComplete="address-level2" className={input} />
          </label>
          <label className="relative block">
            <span className="sr-only">{f.budget}</span>
            <IndianRupee aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sage-600" />
            <input value={budget} onChange={(e) => setBudget(e.target.value)} placeholder={f.budgetPlaceholder} inputMode="numeric" className={input} />
          </label>
        </div>
      </fieldset>

      {/* 3 · when */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">03</span>
          {f.date}
        </legend>
        <label className="relative mt-2.5 block sm:max-w-[220px]">
          <span className="sr-only">{f.date}</span>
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
      </fieldset>

      <a
        href={ready ? whatsappLink(message) : undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!ready}
        aria-describedby={ready ? undefined : "find-place-hint"}
        onClick={(e) => !ready && e.preventDefault()}
        className={cn(
          "mt-6 flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-2 text-center text-[14px] font-bold leading-tight outline-none transition-all focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 ta:text-[13px]",
          ready
            ? "bg-brand-500 text-cream-100 shadow-glow hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98]"
            : "cursor-not-allowed bg-brand-500/30 text-cream-100"
        )}
      >
        <FaWhatsapp aria-hidden className={cn("size-5 shrink-0", ready ? "text-whatsapp" : "text-cream-100/80")} />
        {f.send}
      </a>
      {!ready && <p id="find-place-hint" className="mt-2 text-center text-[12px] text-ink-soft ta:text-[11px]">{f.hint}</p>}
    </div>
  );
}

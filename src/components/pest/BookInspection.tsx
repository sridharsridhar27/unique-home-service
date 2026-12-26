"use client";

import { useState } from "react";
import { Building2, CalendarDays, Ellipsis, Factory, House, MapPin, Phone, Store, UtensilsCrossed, Warehouse, type LucideIcon } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { PEST_ICON } from "@/components/services/icons";
import { PEST_IDS, SITE, whatsappLink, type PestId } from "@/lib/site";
import { cn } from "@/lib/utils";

/** the types of place, in the same order as `form.places` in the copy */
const PLACE_ICON: LucideIcon[] = [House, Store, Building2, UtensilsCrossed, Warehouse, Factory, Ellipsis];
/** which size question each type of place gets: BHK for homes, sq.ft for shops & offices, bigger sq.ft for godowns & factories */
const SIZE_SCALE = ["home", "small", "small", "small", "big", "big", "none"] as const;
const OTHER = 6;

/*
 * "Book an inspection": a short form that turns into a ready-to-send WhatsApp message.
 * Works for every kind of place — homes, shops, offices, restaurants, godowns, factories — and asks for the size in
 * units that fit it. No prices — Rajesh replies to fix a time. Snake rescue gets a "call now" box first, since a call is quicker.
 */
export default function BookInspection({ pest }: { pest: PestId }) {
  const { t, lang } = useLanguage();
  const f = t.pest.form;
  const items = t.pest.items;

  const [pests, setPests] = useState<PestId[]>([pest]);
  const [place, setPlace] = useState<number | null>(null);
  const [other, setOther] = useState("");
  const [size, setSize] = useState<number | null>(null);
  const [area, setArea] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState<number | null>(null);

  const toggle = (id: PestId) => setPests((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const snake = pests.includes("snake");
  const onlySnake = snake && pests.length === 1;

  const scale = place === null ? "none" : SIZE_SCALE[place];
  const sizes = scale === "home" ? f.homeSizes : scale === "small" ? f.smallSizes : scale === "big" ? f.bigSizes : [];
  const pickPlace = (i: number) => {
    setPlace(place === i ? null : i);
    setSize(null); // sizes differ per type of place
  };

  const ready = pests.length > 0 && place !== null && area.trim().length > 1;
  const niceDate = date
    ? new Date(`${date}T00:00`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";

  const message = [
    onlySnake ? f.msgSnake : f.msgIntro,
    `${f.msgPests}: ${PEST_IDS.filter((id) => pests.includes(id))
      .map((id) => t.serviceNames[id])
      .join(", ")}`,
    place !== null &&
      `${f.place}: ${f.places[place]}${place === OTHER && other.trim() ? ` (${other.trim()})` : ""}${!onlySnake && size !== null && sizes[size] ? ` · ${sizes[size]}` : ""}`,
    `${f.area}: ${area.trim()}`,
    niceDate && `${f.date}: ${niceDate}`,
    time !== null && `${f.time}: ${f.times[time]}`,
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

      {/* snake: call first */}
      {snake && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-brand-500 p-4 text-cream-100 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[15px] font-bold leading-tight ta:text-[13.5px]">{f.snakeTitle}</p>
            <p className="mt-1 text-[12.5px] leading-snug text-cream-100/80 ta:text-[11.5px]">{f.snakeText}</p>
          </div>
          <a
            href={`tel:${SITE.phone}`}
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-cream-100 px-5 text-[14px] font-bold text-brand-500 outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-cream-100/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-500 ta:text-[12.5px]"
          >
            <Phone aria-hidden className="size-4" />
            {f.call}
          </a>
        </div>
      )}

      {/* 1 · which pests */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">01</span>
          {f.pests}
          <span className="ml-2 font-semibold normal-case tracking-normal text-ink-soft/70">· {f.pestsHint}</span>
        </legend>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 min-[420px]:grid-cols-3">
          {PEST_IDS.map((id) => {
            const Icon = PEST_ICON[id];
            const on = pests.includes(id);
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => toggle(id)} className={cn(chip(on), "flex items-center justify-center gap-1.5 px-2")}>
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{items[id].label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 2 · type of place, its size, and the area */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">02</span>
          {f.place} · {f.area}
        </legend>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 min-[420px]:grid-cols-3">
          {f.places.map((o, i) => {
            const Icon = PLACE_ICON[i];
            return (
              <button
                key={o}
                type="button"
                aria-pressed={place === i}
                onClick={() => pickPlace(i)}
                className={cn(chip(place === i), "flex items-center gap-1.5 px-2.5 text-left leading-tight")}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="min-w-0">{o}</span>
              </button>
            );
          })}
        </div>

        {/* "Other": say what kind of place */}
        {place === OTHER && (
          <label className="relative mt-2.5 block">
            <span className="sr-only">{f.other}</span>
            <Building2 aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sage-600" />
            <input value={other} onChange={(e) => setOther(e.target.value)} placeholder={f.otherPlaceholder} className={input} />
          </label>
        )}

        {/* size, in the units that fit the place (not needed for a snake call-out) */}
        {!onlySnake && sizes.length > 0 && (
          <div className="mt-3">
            <p className="text-[12px] font-semibold text-ink-soft ta:text-[11.5px]">{f.size}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {sizes.map((o, i) => (
                <button key={o} type="button" aria-pressed={size === i} onClick={() => setSize(size === i ? null : i)} className={chip(size === i)}>
                  {o}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="relative mt-3 block">
          <span className="sr-only">{f.area}</span>
          <MapPin aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-sage-600" />
          <input value={area} onChange={(e) => setArea(e.target.value)} placeholder={f.areaPlaceholder} autoComplete="address-level2" className={input} />
        </label>
      </fieldset>

      {/* 3 · when */}
      <fieldset className="mt-5">
        <legend className={label}>
          <span className="mr-1.5 text-ink-soft/60">03</span>
          {f.date} · {f.time}
        </legend>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-[minmax(0,180px)_1fr]">
          <label className="relative block">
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
          <div className="flex flex-wrap items-center gap-1.5">
            {f.times.map((o, i) => (
              <button key={o} type="button" aria-pressed={time === i} onClick={() => setTime(time === i ? null : i)} className={chip(time === i)}>
                {o}
              </button>
            ))}
          </div>
        </div>
      </fieldset>

      <a
        href={ready ? whatsappLink(message) : undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!ready}
        aria-describedby={ready ? undefined : "inspection-hint"}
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
      {!ready && <p id="inspection-hint" className="mt-2 text-center text-[12px] text-ink-soft ta:text-[11px]">{f.hint}</p>}
    </div>
  );
}

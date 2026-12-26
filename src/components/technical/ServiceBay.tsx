"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useInView } from "@/hooks/useInView";
import { usePauseOffscreen } from "@/hooks/usePauseOffscreen";
import { cn } from "@/lib/utils";
import { TECH, type TechId } from "./config";
import type { PartKey } from "./parts";
import { DURATION, PHASES, clamp01, ease, useBayTimeline, type Clock } from "./timeline";

// The 3D canvas runs only in the browser. One shared import starts as soon as this module is
// evaluated (in parallel with hydration), so the bay mounts the moment hydration ends.
type CanvasComponent = typeof import("./BayCanvas").default;
const canvasPromise = typeof window !== "undefined" ? import("./BayCanvas") : null;

const STATUS_COLOR = ["bg-[#ff6a55]", "bg-cream-300", "bg-[#f0a23a]", "bg-[#f0a23a]", "bg-[#5fd38d]"];

/** The three on-screen steps and the story phases each one covers: Inspect = fault+scan, Diagnose, Repair & test */
const STEP_SPANS = [
  [0, 1],
  [2, 2],
  [3, 3],
] as const;
const STEP_TOTAL = STEP_SPANS.map(([a, b]) => DURATION.slice(a, b + 1).reduce((x, y) => x + y, 0));

/** value of a reading at the current moment of the story */
function readingAt(c: Clock, from: number, to: number, time: number) {
  if (c.phase === 3) return from + (to - from) * ease(c.p);
  if (c.phase === 4) return to;
  // a faulty reading wobbles a little (towards the healthy value, so it never crosses zero)
  return from + Math.sign(to - from) * Math.abs(Math.sin(time * 5)) * (Math.abs(from - to) * 0.02);
}

/** progress (0–1) of on-screen step i */
function stepProgress(c: Clock, i: number) {
  const [a, b] = STEP_SPANS[i];
  if (c.phase > b) return 1;
  if (c.phase < a) return 0;
  const done = DURATION.slice(a, c.phase).reduce((x, y) => x + y, 0) + c.t;
  return clamp01(done / STEP_TOTAL[i]);
}

/*
 * The service bay: 3D appliance + the technician's screen (status, readings, steps, diagnosis).
 * One clock drives both; readings and step bars update every frame without re-rendering React.
 */
export default function ServiceBay({
  id,
  focus,
  diagnosis,
  replayKey,
}: {
  id: TechId;
  focus: PartKey[];
  diagnosis: string;
  replayKey: number;
}) {
  const { t } = useLanguage();
  const tx = t.tech;
  const item = tx.items[id];
  const READINGS = TECH[id].readings;

  const ref = useRef<HTMLDivElement>(null);
  const active = useInView(ref, "80px", false); // on screen and tab visible
  usePauseOffscreen(ref); // the status ping is a CSS loop

  const [Canvas, setCanvas] = useState<CanvasComponent | null>(null);
  useEffect(() => {
    let mounted = true;
    canvasPromise?.then((m) => mounted && setCanvas(() => m.default));
    return () => {
      mounted = false;
    };
  }, []);

  const values = useRef<(HTMLSpanElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const steps = useRef<(HTMLSpanElement | null)[]>([]);

  const paintHud = useCallback(
    (c: Clock, now: number) => {
      const time = now / 1000;
      READINGS.forEach((r, i) => {
        const v = readingAt(c, r.from, r.to, time);
        const el = values.current[i];
        if (el) el.textContent = v.toFixed(r.decimals);
        const bar = bars.current[i];
        if (bar) bar.style.transform = `scaleX(${clamp01(1 - (v - r.to) / (r.from - r.to)) * 0.85 + 0.15})`;
      });
      steps.current.forEach((el, i) => {
        if (el) el.style.transform = `scaleX(${stepProgress(c, i)})`;
      });
    },
    [READINGS],
  );

  const { clock, phase, restart } = useBayTimeline(active, paintHud);

  // a new service or problem → play the repair story again
  const lastReplay = useRef(replayKey);
  useEffect(() => {
    if (lastReplay.current === replayKey) return;
    lastReplay.current = replayKey;
    restart();
  }, [replayKey, restart]);

  const status = tx.status[PHASES[phase]];
  const stepDone = (i: number) => (i === 0 ? phase >= 2 : i === 1 ? phase >= 3 : phase >= 4);

  return (
    <div
      ref={ref}
      className="relative h-[clamp(430px,124vw,540px)] overflow-hidden rounded-[24px] bg-[radial-gradient(ellipse_at_50%_30%,#1d4a3c,#0b231c_70%)] sm:h-[clamp(440px,70vw,560px)] sm:rounded-[28px] lg:h-[min(600px,calc(100svh-9rem))]"
    >
      {Canvas && <Canvas id={id} clock={clock} focus={focus} active={active} />}

      {/* ── HUD: status (top-left) ── */}
      <div role="status" className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/35 py-1.5 pl-2.5 pr-3.5 text-[12px] font-bold uppercase tracking-[0.12em] text-cream-100 ring-1 ring-white/10 backdrop-blur ta:tracking-normal sm:left-4 sm:top-4">
        <span className={cn("relative size-2.5 rounded-full transition-colors duration-500", STATUS_COLOR[phase])}>
          <span className={cn("absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping", STATUS_COLOR[phase])} />
        </span>
        {status}
      </div>

      {/* ── HUD: readings (top-right) — decorative live numbers, hidden from screen readers ── */}
      <div aria-hidden className="pointer-events-none absolute inset-x-3 top-[3.25rem] grid grid-cols-2 gap-1.5 sm:inset-x-auto sm:right-4 sm:top-4 sm:grid-cols-1">
        {READINGS.map((r, i) => (
          <div key={i} className="min-w-0 rounded-xl bg-black/35 px-3 py-1.5 ring-1 ring-white/10 backdrop-blur sm:w-[170px] sm:py-2">
            <p className="truncate text-[9.5px] font-bold uppercase tracking-normal text-cream-100/60 min-[360px]:tracking-[0.04em] min-[400px]:tracking-[0.12em] sm:tracking-[0.06em] ta:tracking-normal max-[359px]:line-clamp-2 max-[359px]:whitespace-normal max-[359px]:leading-tight max-[399px]:ta:line-clamp-2 max-[399px]:ta:whitespace-normal max-[399px]:ta:leading-tight sm:text-[10.5px]">
              {item.readings[i]}
            </p>
            <p className="flex items-baseline gap-1 font-display text-cream-100">
              <span
                ref={(el) => {
                  values.current[i] = el;
                }}
                className="text-lg font-bold tabular-nums sm:text-2xl"
              >
                {r.from}
              </span>
              <span className="text-[11px] font-semibold text-cream-100/70">{r.unit}</span>
              <span className="ml-auto text-[10px] font-semibold text-[#8fe8b0]">
                → {r.to}
              </span>
            </p>
            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10">
              <span
                ref={(el) => {
                  bars.current[i] = el;
                }}
                className="block h-full origin-left rounded-full bg-linear-to-r from-[#f0a23a] to-[#5fd38d]"
              />
            </span>
          </div>
        ))}
      </div>

      {/* ── HUD: diagnosis callout ── */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-3 bottom-[86px] mx-auto min-[400px]:bottom-[74px] w-max max-w-[calc(100%-1.5rem)] rounded-full bg-[#f0a23a] px-3.5 py-1.5 text-center text-[12px] font-bold text-[#2b1a05] shadow-[0_8px_30px_-6px_rgb(240_162_58/0.7)] transition-all duration-500 sm:text-[13px]",
          phase === 2 || phase === 3 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        )}
      >
        {tx.found}: {diagnosis}
      </div>

      {/* ── HUD: steps (bottom) ── */}
      <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-2xl bg-black/35 p-2 ring-1 ring-white/10 backdrop-blur sm:inset-x-4 sm:bottom-4">
        <ol className="grid flex-1 grid-cols-3 gap-2">
          {tx.steps.map((s, i) => (
            <li key={s} className="min-w-0">
              <p className={cn("flex items-center gap-1 text-[11px] font-bold leading-tight min-[400px]:truncate text-cream-100/60 transition-colors sm:text-[12.5px] ta:text-[9.5px] sm:ta:text-[10.5px]", stepDone(i) && "text-[#8fe8b0]")}>
                <span className={cn("grid size-4 shrink-0 place-items-center rounded-full bg-white/10 transition-colors max-[359px]:hidden max-[399px]:ta:hidden", stepDone(i) && "bg-[#5fd38d] text-[#0b231c]")}>
                  {stepDone(i) ? <Check className="size-2.5" /> : <span className="text-[9px]">{i + 1}</span>}
                </span>
                {/* tiny phones: the label may wrap to two lines instead of being cut off */}
                <span className="line-clamp-2 min-w-0 min-[400px]:truncate">{s}</span>
              </p>
              <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/10">
                <span
                  ref={(el) => {
                    steps.current[i] = el;
                  }}
                  className="block h-full origin-left scale-x-0 rounded-full bg-[#5fd38d]"
                />
              </span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={restart}
          aria-label={tx.replay}
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-cream-100 outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-cream-300/70"
        >
          <RotateCcw aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}

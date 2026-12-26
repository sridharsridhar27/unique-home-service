"use client";

import { useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useInView } from "@/hooks/useInView";
import { cn } from "@/lib/utils";
import { FOCUS, MAP_DIRECTIONS, MAP_EMBED } from "./config";

/**
 * Google Maps embed + "Get directions".
 * The map iframe pulls in ~1 MB of Google scripts, so it is only created once the footer is
 * about a screen away (and then kept); until it has loaded, a light placeholder with a pin shows.
 */
export default function MapCard() {
  const { t } = useLanguage();
  const f = t.footer;
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, "600px 0px", false);
  const [mounted, setMounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (near && !mounted) setMounted(true);

  return (
    <div
      ref={box}
      className="relative min-h-[300px] min-w-0 overflow-hidden rounded-[26px] bg-[#dfe7df] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/15"
    >
      {/* placeholder: soft street grid + pin */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 grid place-items-center bg-[linear-gradient(rgb(255_255_255/0.55)_2px,transparent_2px),linear-gradient(90deg,rgb(255_255_255/0.55)_2px,transparent_2px)] bg-[size:56px_56px] transition-opacity duration-500",
          loaded && "opacity-0"
        )}
      >
        <MapPin className="mb-12 size-10 fill-brand-500 text-cream-50 drop-shadow-md" />
      </div>
      {mounted && (
        <iframe
          title={f.mapTitle}
          src={MAP_EMBED}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={() => setLoaded(true)}
          className={cn("absolute inset-0 size-full border-0 transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
      <a
        href={MAP_DIRECTIONS}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "absolute inset-x-3 bottom-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-500 text-[13.5px] font-bold text-cream-100 shadow-lg transition-colors hover:bg-brand-600 ta:text-[12.5px]",
          FOCUS
        )}
      >
        <Navigation aria-hidden className="size-4" />
        {f.directions}
      </a>
    </div>
  );
}

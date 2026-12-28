"use client";

import Image from "next/image";
import { useMemo, useState, type ComponentType, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/*
 * The two stacked layers of a before / after wipe.
 *
 *  Real photos (optional): put them in /public/services/ as
 *      <id>-after.webp   (clean)
 *      <id>-before.webp  (dirty)
 *  e.g. house-after.webp + house-before.webp.
 *  The illustration is always drawn underneath; the photos fade in on top only when BOTH
 *  have loaded. If a file is missing, the illustration simply stays — nothing breaks.
 */
const STAR = "M0 -14 C2 -4 4 -2 14 0 C4 2 2 4 0 14 C-2 4 -4 2 -14 0 C-4 -2 -2 -4 0 -14Z";
// sparkle positions over a photo: [left %, top %, size px, delay s]
const SPARKS = [
  [22, 24, 26, 0], [70, 18, 20, 0.6], [48, 58, 30, 1.1], [82, 66, 22, 0.3], [14, 74, 20, 1.6], [60, 36, 16, 2],
] as const;

export const photoPath = (id: string, kind: "before" | "after") => `/services/${id}-${kind}.webp`;
/** services shown as an illustration only, until their photos are added (then remove them from here) */
const NO_PHOTOS = new Set<string>([]);

type Props = {
  id: string;
  Scene: ComponentType<{ dirty?: boolean }>;
  /** responsive image sizes hint for next/image */
  sizes?: string;
  /** describe the photos for search engines and screen readers; leave out where the preview is decorative */
  alt?: { before: string; after: string };
};

export default function WipeLayers({ id, Scene, sizes = "(min-width: 1024px) 60vw, 100vw", alt }: Props) {
  const [loaded, setLoaded] = useState({ before: false, after: false });
  const [failed, setFailed] = useState(NO_PHOTOS.has(id));
  const ready = loaded.before && loaded.after && !failed;
  // the illustrations are large SVGs: create them once so photo-load state changes don't re-render them
  const cleanArt = useMemo(() => <Scene />, [Scene]);
  const dirtyArt = useMemo(() => <Scene dirty />, [Scene]);

  const photo = (kind: "before" | "after") => (
    <Image
      src={photoPath(id, kind)}
      alt={alt?.[kind] ?? ""}
      fill
      draggable={false}
      sizes={sizes}
      className={cn(
        "pointer-events-none select-none object-cover transition-opacity duration-700",
        ready ? "opacity-100" : "opacity-0"
      )}
      onLoad={() => setLoaded((l) => ({ ...l, [kind]: true }))}
      onError={() => setFailed(true)}
    />
  );

  return (
    <>
      {/* clean (after) */}
      <div className="absolute inset-0">
        {/* once the photos are in, the art fades out and stops painting (invisible) */}
        <div className={cn("absolute inset-0 transition-[opacity,visibility] duration-700", ready && "invisible opacity-0")}>
          {cleanArt}
        </div>
        {!failed && photo("after")}
        {/* once spotless: a light glint sweeps across the photo + sparkles twinkle */}
        {ready && (
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="svc-photo-glint absolute inset-y-0 -left-1/3 w-1/3" />
            {SPARKS.map(([x, y, size, delay], i) => (
              <svg
                key={i}
                viewBox="-16 -16 32 32"
                className="svc-spark absolute"
                style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, "--sd": `${delay}s` } as CSSProperties}
              >
                <path d={STAR} fill="#fff" />
              </svg>
            ))}
          </div>
        )}
      </div>

      {/* dirty (before), clipped by --wipe */}
      <div className="svc-dirty absolute inset-0">
        <div className={cn("svc-dirty-art absolute inset-0 transition-[opacity,visibility] duration-700", ready && "invisible opacity-0")}>
          {dirtyArt}
        </div>
        {!failed && photo("before")}
      </div>
    </>
  );
}

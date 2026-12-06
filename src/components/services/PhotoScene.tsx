"use client";

/*
 * Simple stand-in for services that use real photos only:
 * a soft clean / dirty gradient shown for the split second before the photos load.
 */
export default function PhotoScene({ dirty = false }: { dirty?: boolean }) {
  return (
    <div
      aria-hidden
      className={
        dirty
          ? "absolute inset-0 bg-[radial-gradient(ellipse_at_40%_40%,#8a8068,#5d5544)]"
          : "absolute inset-0 bg-[radial-gradient(ellipse_at_40%_40%,#f5f2e9,#c7d9cb)]"
      }
    />
  );
}

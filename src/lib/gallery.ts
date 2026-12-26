"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/content/en";

export const GALLERY_CATEGORIES = ["cleaning", "technical", "shifting", "pest", "build", "rental", "events"] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export type GalleryItem = {
  id: string;
  category: GalleryCategory;
  serviceId: string | null;
  titleEn: string;
  titleTa: string | null;
  location: string | null;
  beforeUrl: string;
  afterUrl: string;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
};

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

type GalleryState = { status: "loading" | "ready" | "error"; items: GalleryItem[] };

/**
 * One request per list size, shared by every component that asks for it and kept for a minute,
 * so the home section and the /gallery page don't fetch the same list again while you browse.
 */
const CACHE_MS = 60_000;
const cache = new Map<number, { at: number; promise: Promise<GalleryItem[]> }>();

function loadGallery(limit: number): Promise<GalleryItem[]> {
  const hit = cache.get(limit);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.promise;
  const promise = fetch(`${API}/api/gallery?limit=${limit}`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((d: { items: GalleryItem[] }) => d.items);
  promise.catch(() => cache.delete(limit)); // a failed request is retried next time
  cache.set(limit, { at: Date.now(), promise });
  return promise;
}

/**
 * Published gallery items from the API (loaded in the browser).
 * Pass `enabled: false` to wait — e.g. until the section is about to scroll into view.
 */
export function useGallery(limit = 60, { enabled = true }: { enabled?: boolean } = {}) {
  const [state, setState] = useState<GalleryState>({ status: "loading", items: [] });

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadGallery(limit).then(
      (items) => alive && setState({ status: "ready", items }),
      () => alive && setState({ status: "error", items: [] }),
    );
    return () => {
      alive = false;
    };
  }, [limit, enabled]);

  return state;
}

const CATEGORY_KEY = {
  cleaning: "cleaningTitle",
  technical: "technicalTitle",
  shifting: "shiftingTitle",
  pest: "pestTitle",
  build: "buildTitle",
  rental: "rentTitle",
  events: "eventTitle",
} as const satisfies Record<GalleryCategory, keyof Dictionary["menu"]>;

export const categoryLabel = (t: Dictionary, c: GalleryCategory) => t.menu[CATEGORY_KEY[c]];

export const serviceName = (t: Dictionary, id: string | null) =>
  id ? ((t.serviceNames as Record<string, string>)[id] ?? null) : null;

export const titleOf = (item: GalleryItem, lang: string) => (lang === "ta" && item.titleTa ? item.titleTa : item.titleEn);
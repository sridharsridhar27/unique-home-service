"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { dictionaries, type Lang } from "@/content";
import type { Dictionary } from "@/content/en";
import { ScrollTrigger } from "@/lib/gsap";

type LanguageContextValue = {
  lang: Lang;
  t: Dictionary;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "uhs-lang";

/* ── Tiny external store: localStorage + in-memory fallback ── */
let memoryLang: Lang = "en";
const listeners = new Set<() => void>();

function readLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "ta") return saved;
  } catch {}
  return memoryLang;
}

function writeLang(next: Lang) {
  memoryLang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify); // sync across tabs
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

const getServerLang = (): Lang => "en";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Server + first hydration render use "en", then the saved language is applied
  const lang = useSyncExternalStore(subscribe, readLang, getServerLang);

  // Sync <html lang> (switches Tamil font + `ta:` styles) and recalc scroll animations
  useEffect(() => {
    document.documentElement.lang = lang;
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [lang]);

  const setLang = useCallback((next: Lang) => writeLang(next), []);
  const toggleLang = useCallback(() => writeLang(readLang() === "en" ? "ta" : "en"), []);

  return (
    <LanguageContext.Provider value={{ lang, t: dictionaries[lang], setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}

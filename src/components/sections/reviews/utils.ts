/** Reviews longer than this (characters) get "Read more", which opens the full text */
export const LONG_REVIEW = 230;

/** Avatar tints, picked from the reviewer's name so each person always keeps their colour */
const TINTS = [
  "bg-brand-500 text-cream-100",
  "bg-sage-600 text-white",
  "bg-brand-300 text-brand-500",
  "bg-[#2f9466] text-white",
  "bg-[#0e6b4c] text-cream-100",
];
export const tintOf = (name: string) => TINTS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length];

export const initialOf = (name: string) => name.trim()[0] ?? "?";

/** Stable id for a review (used as a React key) */
export const reviewKey = (r: { name: string; text: string }) => `${r.name}-${r.text.length}`;

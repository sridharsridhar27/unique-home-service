import { joinAreas } from "@/lib/utils";

/*
 * Helpers shared by the one-page-per-service pages (cleaning, shifting, …).
 */

type QA = { q: string; a: string };
/** the four questions every service page answers, with {service} and {areas} placeholders */
export type SharedFaq = { areasQ: string; areasA: string; costQ: string; costA: string; bookQ: string; bookA: string; hoursQ: string; hoursA: string };

/** the service's name as it reads inside a sentence ("water tank cleaning"); acronyms ("AC & RO", "CCTV") and Tamil unchanged */
export const inSentence = (name: string, lang: string) =>
  lang === "en" && !/^[A-Z]{2}/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;

/** service-specific questions first, then where / cost / booking / hours, with the placeholders filled in */
export function subPageFaq({
  specific,
  shared,
  name,
  areas,
  lang,
  omit = [],
}: {
  specific: readonly QA[];
  shared: SharedFaq;
  name: string;
  areas: readonly string[];
  lang: string;
  /** shared questions that don't fit this service (e.g. snake rescue has no "book an inspection") */
  omit?: readonly ("areas" | "cost" | "book" | "hours")[];
}) {
  const service = inSentence(name, lang);
  const fill = (s: string) => s.replaceAll("{service}", service).replace("{areas}", joinAreas(areas, lang));
  const common = (
    [
      ["areas", { q: shared.areasQ, a: shared.areasA }],
      ["cost", { q: shared.costQ, a: shared.costA }],
      ["book", { q: shared.bookQ, a: shared.bookA }],
      ["hours", { q: shared.hoursQ, a: shared.hoursA }],
    ] as const
  )
    .filter(([key]) => !omit.includes(key))
    .map(([, qa]) => qa);
  return [...specific, ...common].map(({ q, a }) => ({ q: fill(q), a: fill(a) }));
}

/** find the id whose slug matches */
export const idFromSlug = <T extends string>(slugs: Record<T, string>, slug: string) => (Object.keys(slugs) as T[]).find((id) => slugs[id] === slug);

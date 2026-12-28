import type { Dictionary } from "@/content/en";
import { PEST_SLUGS, type PestId } from "@/lib/site";
import { idFromSlug, subPageFaq } from "@/lib/subPages";

/*
 * The six pest-control pages (/services/pest-control/<slug>): Google title + description, and the full FAQ.
 * Used by the page and its structured data, so both say the same thing.
 */

export const pestIdFromSlug = (slug: string) => idFromSlug<PestId>(PEST_SLUGS, slug);

export const PEST_META: Record<PestId, { title: string; description: string }> = {
  cockroach: {
    title: "Cockroach Control in Tirupattur | Gel Bait Treatment",
    description:
      "Cockroach control in Tirupattur and nearby towns: kitchen, bathroom and drain inspection, gel bait in cracks and hiding spots, cabinets and appliances covered.",
  },
  termite: {
    title: "Termite Control in Tirupattur | Anti-Termite Treatment",
    description:
      "Termite control in Tirupattur and nearby towns: wood, walls and floors inspected, tunnels found, affected woodwork treated, treatment barrier along the walls.",
  },
  bedbug: {
    title: "Bed Bug Control in Tirupattur | Mattress & Bedroom Treatment",
    description:
      "Bed bug control in Tirupattur and nearby towns: mattress, cot and furniture inspected, seams, joints and cracks treated, the whole bedroom covered.",
  },
  ant: {
    title: "Ant Control in Tirupattur | Nest Treatment at the Source",
    description:
      "Ant control in Tirupattur and nearby towns: the trail traced back to the nest, bait and barrier treatment, kitchen and entry points covered.",
  },
  snake: {
    title: "Snake Rescue in Tirupattur | Safe Snake Catching & Release",
    description:
      "Snake rescue in Tirupattur and nearby towns: call us, keep a safe distance, and we catch the snake safely with proper tools and release it far from homes.",
  },
  mosquito: {
    title: "Mosquito Control in Tirupattur | Fogging & Breeding Spot Treatment",
    description:
      "Mosquito control in Tirupattur and nearby towns: breeding spots found and treated, fogging for indoor and outdoor areas, balconies, gardens and water storage.",
  },
};

/** snake rescue is a phone call, not a booked inspection, so it skips the cost / booking questions */
export function pestFaq(t: Dictionary, id: PestId, lang: string) {
  return subPageFaq({
    specific: t.pest.pages.items[id].faq,
    shared: t.pest.pages.common.faq,
    name: t.serviceNames[id],
    areas: t.footer.areaList,
    lang,
    omit: id === "snake" ? ["cost", "book"] : [],
  });
}

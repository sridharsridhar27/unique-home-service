import type { Dictionary } from "@/content/en";
import { CLEANING_SLUGS, SERVICE_IDS } from "@/lib/site";
import { idFromSlug, subPageFaq } from "@/lib/subPages";

/*
 * The seven cleaning-service pages (/services/cleaning/<slug>): their Google title and description,
 * and the full FAQ (service-specific questions first, then the shared ones). Used by the page itself
 * and by its structured data, so the two always say the same thing.
 */

export type CleaningId = (typeof SERVICE_IDS)[number];

export const cleaningIdFromSlug = (slug: string) => idFromSlug<CleaningId>(CLEANING_SLUGS, slug);

/** Google title + description (English, the indexed language) */
export const CLEANING_META: Record<CleaningId, { title: string; description: string }> = {
  house: {
    title: "House Cleaning in Tirupattur | Full Home Deep Cleaning",
    description:
      "Full house deep cleaning in Tirupattur and nearby towns: every room, the kitchen and sofa, fans, shelves, floors, windows and grills. Open 7 days, 8 AM – 9 PM.",
  },
  bathroom: {
    title: "Bathroom Cleaning in Tirupattur | Stain Removal & Disinfection",
    description:
      "Bathroom deep cleaning in Tirupattur and nearby towns: tiles and grout scrubbed, hard-water stains removed, toilet, basin and taps descaled and disinfected.",
  },
  garden: {
    title: "Garden Cleaning in Tirupattur | Weeds, Leaves & Hedge Trimming",
    description:
      "Garden cleaning in Tirupattur and nearby towns: weeds, dry leaves and debris cleared, hedges trimmed, plant beds tidied, pathways and compound wall washed.",
  },
  waterTank: {
    title: "Water Tank Cleaning in Tirupattur | Sludge Removal & Disinfection",
    description:
      "Water tank cleaning in Tirupattur and nearby towns: tank drained, sludge and sediment removed, algae scrubbed off, disinfected and rinsed before refill.",
  },
  sump: {
    title: "Sump Cleaning in Tirupattur | Underground Water Tank Cleaning",
    description:
      "Sump cleaning in Tirupattur and nearby towns: water and sludge pumped out, walls and floor scrubbed, moss removed, disinfected with the inlet and cover cleaned.",
  },
  septic: {
    title: "Septic Tank Cleaning in Tirupattur | Vacuum Truck Service",
    description:
      "Septic tank cleaning in Tirupattur and nearby towns: sludge emptied with vacuum suction, tank and outlet checked for blockages, area washed, odour controlled.",
  },
  glassRoof: {
    title: "Glass Roof Cleaning in Tirupattur | Skylights & Glass Canopies",
    description:
      "Glass roof, skylight and canopy cleaning in Tirupattur and nearby towns: dust, bird droppings and algae removed, frames and gutters cleaned, streak-free rinse.",
  },
};

export { inSentence } from "@/lib/subPages";

/** service-specific questions, then where / cost / booking / hours */
export function cleaningFaq(t: Dictionary, id: CleaningId, lang: string) {
  return subPageFaq({ specific: t.services.pages.items[id].faq, shared: t.services.pages.common.faq, name: t.serviceNames[id], areas: t.footer.areaList, lang });
}

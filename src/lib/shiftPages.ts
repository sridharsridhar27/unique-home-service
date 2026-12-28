import type { Dictionary } from "@/content/en";
import { SHIFT_SLUGS, type ShiftId } from "@/lib/site";
import { idFromSlug, subPageFaq } from "@/lib/subPages";

/*
 * The three Packing & Movers pages (/services/shifting/<slug>): Google title + description, and the full FAQ.
 * Used by the page and its structured data, so both say the same thing.
 */

export const shiftIdFromSlug = (slug: string) => idFromSlug<ShiftId>(SHIFT_SLUGS, slug);

export const SHIFT_META: Record<ShiftId, { title: string; description: string }> = {
  home: {
    title: "House Shifting in Tirupattur | Packers and Movers for Your Home",
    description:
      "House shifting from Tirupattur and nearby towns to anywhere in India: packed with our own material, cots and wardrobes dismantled and reassembled, the right vehicle.",
  },
  appliances: {
    title: "Appliance Shifting in Tirupattur | Fridge, Washing Machine, TV & AC",
    description:
      "Fridge, washing machine, TV and AC shifting in Tirupattur and nearby towns: each appliance wrapped and padded, loaded and strapped by our team, placed where you want it.",
  },
  goods: {
    title: "Goods Shifting in Tirupattur | From a Few Boxes to Full Loads",
    description:
      "Goods and item shifting from Tirupattur and nearby towns: boxes and packing material provided, single items to full loads, local trips or anywhere in India.",
  },
};

export function shiftFaq(t: Dictionary, id: ShiftId, lang: string) {
  return subPageFaq({ specific: t.shift.pages.items[id].faq, shared: t.shift.pages.common.faq, name: t.serviceNames[id], areas: t.footer.areaList, lang });
}

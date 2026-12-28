import type { Dictionary } from "@/content/en";
import { BUILD_SLUGS, EVENT_SLUGS, RENT_SLUGS, type BuildId, type EventId, type RentId } from "@/lib/site";
import { idFromSlug, subPageFaq } from "@/lib/subPages";

/*
 * Construction (7), rental (3) and events (3) pages: Google title + description per page, and the full FAQ.
 * Used by each page and its structured data, so both say the same thing.
 */

type Meta = { title: string; description: string };

export const buildIdFromSlug = (slug: string) => idFromSlug<BuildId>(BUILD_SLUGS, slug);
export const rentIdFromSlug = (slug: string) => idFromSlug<RentId>(RENT_SLUGS, slug);
export const eventIdFromSlug = (slug: string) => idFromSlug<EventId>(EVENT_SLUGS, slug);

export const BUILD_META: Record<BuildId, Meta> = {
  demolition: {
    title: "House Demolition in Tirupattur | Safe, Step-by-Step Demolition",
    description: "House demolition in Tirupattur and nearby towns: site barricaded, fittings removed, walls brought down from the top, debris cleared and the plot left level.",
  },
  renovation: {
    title: "House Renovation in Tirupattur | New Layout, Floors & Paint",
    description: "House renovation in Tirupattur and nearby towns: old finishes stripped back, a new layout planned with you, and walls, floors and paint redone.",
  },
  masonry: {
    title: "Masonry Work in Tirupattur | Brick Walls & Compound Walls",
    description: "Masonry work in Tirupattur and nearby towns: brick walls, partitions and compound walls, every course checked for line and level, smooth plaster finish.",
  },
  tiles: {
    title: "Tiles Fitting in Tirupattur | Floor & Wall Tiles",
    description: "Floor and wall tiles fitting in Tirupattur and nearby towns: surface levelled first, tiles set with spacers for even joints, grouted and cleaned.",
  },
  painting: {
    title: "Painting Work in Tirupattur | House Painting with Putty & Primer",
    description: "House painting in Tirupattur and nearby towns: putty and surface preparation, primer before the colour, and two even coats for a smooth, lasting finish.",
  },
  welding: {
    title: "Welding Work in Tirupattur | Gates, Grills & Steel Work",
    description: "Welding work in Tirupattur and nearby towns: gates, grills and steel work measured on site, cut to size, welded strong, ground smooth and primed.",
  },
  epoxy: {
    title: "Epoxy Flooring in Tirupattur | Homes, Shops & Garages",
    description: "Epoxy flooring in Tirupattur and nearby towns: floor ground and cracks filled, primer, epoxy coat rolled bubble-free and a glossy top coat.",
  },
};

export const RENT_META: Record<RentId, Meta> = {
  commercial: {
    title: "Shop for Rent in Tirupattur | Shops & Showrooms Found for You",
    description: "Looking for a shop or showroom for rent in Tirupattur or nearby towns? Tell us the size, location and budget; we shortlist the spaces that fit and show you.",
  },
  office: {
    title: "Office Space for Rent in Tirupattur | Offices Found for You",
    description: "Looking for office space for rent in Tirupattur or nearby towns? Tell us your team size, location and budget; we shortlist the offices that fit and show you.",
  },
  residential: {
    title: "House for Rent in Tirupattur | Homes from 1 BHK Found for You",
    description: "Looking for a house for rent in Tirupattur or nearby towns? Tell us the rooms, area and budget; we shortlist houses and apartments that fit and show you.",
  },
};

export const EVENT_META: Record<EventId, Meta> = {
  birthday: {
    title: "Birthday Decoration in Tirupattur | Balloons, Backdrop & Catering",
    description: "Birthday decoration in Tirupattur and nearby towns: balloon arch, themed backdrop and cake table for kids and adults, with photos, video and catering.",
  },
  wedding: {
    title: "Wedding Decoration in Tirupattur | Mandap, Stage, Catering & Photos",
    description: "Wedding and reception decoration in Tirupattur and nearby towns: flower mandap and stage, a veg and non-veg feast, and photos, video and drone coverage.",
  },
  housewarming: {
    title: "Housewarming Function in Tirupattur | Thoranam, Kolam & Catering",
    description: "Housewarming function in Tirupattur and nearby towns: mango-leaf thoranam, kolam, flowers and lamps, food for family and guests, photos and video.",
  },
};

export function buildFaq(t: Dictionary, id: BuildId, lang: string) {
  return subPageFaq({ specific: t.build.pages.items[id].faq, shared: t.build.pages.common.faq, name: t.serviceNames[id], areas: t.footer.areaList, lang });
}
/** rental has no cost question (fees aren't on the site) */
export function rentFaq(t: Dictionary, id: RentId, lang: string) {
  return subPageFaq({ specific: t.rent.pages.items[id].faq, shared: t.rent.pages.common.faq, name: t.serviceNames[id], areas: t.footer.areaList, lang, omit: ["cost"] });
}
export function eventFaq(t: Dictionary, id: EventId, lang: string) {
  return subPageFaq({ specific: t.event.pages.items[id].faq, shared: t.event.pages.common.faq, name: t.serviceNames[id], areas: t.footer.areaList, lang });
}

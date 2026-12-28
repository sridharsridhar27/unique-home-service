import type { Dictionary } from "@/content/en";
import { TECH_SLUGS, type TECH_SERVICE_IDS } from "@/lib/site";
import { idFromSlug, subPageFaq } from "@/lib/subPages";

/*
 * The nine technical-service pages (/services/technical/<slug>): Google title + description, and the full FAQ.
 * Used by the page and its structured data, so both say the same thing.
 */

export type TechId = (typeof TECH_SERVICE_IDS)[number];
export const techIdFromSlug = (slug: string) => idFromSlug<TechId>(TECH_SLUGS, slug);

export const TECH_META: Record<TechId, { title: string; description: string }> = {
  electrical: {
    title: "Electrician in Tirupattur | Wiring, MCB, Switch & Socket Repair",
    description:
      "Electrician in Tirupattur and nearby towns: power trips, sparking sockets, flickering lights fixed; wiring and DB inspected, MCBs replaced, earthing tested.",
  },
  plumbing: {
    title: "Plumber in Tirupattur | Leaks, Taps & Blocked Drains Fixed",
    description:
      "Plumber in Tirupattur and nearby towns: leaks traced to the source, joints resealed, taps, valves and fittings replaced, drains cleared and pressure tested.",
  },
  acRo: {
    title: "AC Service & RO Service in Tirupattur | At Your Home",
    description:
      "AC and RO service at home in Tirupattur and nearby towns: AC filter, coil and drain cleaned, gas checked and topped up; RO filters and membrane replaced, TDS tested.",
  },
  washingMachine: {
    title: "Washing Machine Repair in Tirupattur | Service at Home",
    description:
      "Washing machine repair at home in Tirupattur and nearby towns: not spinning, not draining or shaking fixed; drum, motor, belt and drain pump serviced, test wash run.",
  },
  fridge: {
    title: "Fridge Repair in Tirupattur | Cooling, Gas & Thermostat",
    description:
      "Fridge repair in Tirupattur and nearby towns: not cooling, frost or water leaks fixed; cooling system and gas checked, thermostat, gasket and defrost repaired.",
  },
  gasStove: {
    title: "Gas Stove Repair in Tirupattur | Burner Cleaning & Leak Check",
    description:
      "Gas stove repair in Tirupattur and nearby towns: burners and jets deep cleaned, hose, regulator and valves leak-tested, flame adjusted to a steady blue.",
  },
  chimney: {
    title: "Chimney Service in Tirupattur | Filter Cleaning & Motor Repair",
    description:
      "Kitchen chimney service in Tirupattur and nearby towns: baffle filters degreased, motor and blower serviced, duct cleared and suction tested.",
  },
  cctv: {
    title: "CCTV Camera Service in Tirupattur | Repair, DVR & Mobile View",
    description:
      "CCTV camera service in Tirupattur and nearby towns: cameras, cables and DVR checked, lenses cleaned, night vision tested, recording and mobile view set up.",
  },
  laptop: {
    title: "Laptop Repair in Tirupattur | SSD, RAM, Battery & Screen",
    description:
      "Laptop repair in Tirupattur and nearby towns: slow laptops, weak batteries and overheating fixed; SSD, RAM and battery upgrades, cleaning and data-safe repair.",
  },
};

export function techFaq(t: Dictionary, id: TechId, lang: string) {
  return subPageFaq({ specific: t.tech.pages.items[id].faq, shared: t.tech.pages.common.faq, name: t.serviceNames[id], areas: t.footer.areaList, lang });
}

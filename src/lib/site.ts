export const SITE = {
  name: "Unique Home Service",
  phone: "+917845031229",
  phoneDisplay: "+91 78450 31229",
  whatsapp: "917845031229",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Unique+Home+Service+Pudupet+Road+Tirupattur",
} as const;

/** Sections on the home page that the navbar scrolls to */
export const HOME_SECTIONS = ["about", "gallery"] as const;
export type SectionId = (typeof HOME_SECTIONS)[number];

/** Cleaning services */
export const SERVICE_IDS = ["house", "bathroom", "garden", "waterTank", "sump", "septic"] as const;
/** Technical services */
export const TECH_SERVICE_IDS = [
  "electrical",
  "plumbing",
  "acRo",
  "washingMachine",
  "fridge",
  "gasStove",
  "chimney",
  "cctv",
  "laptop",
] as const;
/** Shifting services — one page, three kinds of cargo */
export const SHIFT_IDS = ["home", "appliances", "goods"] as const;
export type ShiftId = (typeof SHIFT_IDS)[number];
export const ALL_SERVICE_IDS = [...SERVICE_IDS, ...TECH_SERVICE_IDS] as const;
export type ServiceId = (typeof ALL_SERVICE_IDS)[number];

/** Dedicated page for the cleaning services */
export const CLEANING_PATH = "/services/cleaning";
/** Dedicated page for the technical services */
export const TECH_PATH = "/services/technical";
/** Dedicated page for the shifting services */
export const SHIFT_PATH = "/services/shifting";
export const serviceAnchor = (id: string) => `service-${id}`;

export const whatsappLink = (message: string) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;

/** Navbar items, in order: About · Cleaning · Technical · Shifting · Gallery */
export type NavItem =
  | { id: "about" | "gallery"; section: SectionId }
  | { id: "cleaning" | "technical" | "shifting"; href: string };
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "about", section: "about" },
  { id: "cleaning", href: CLEANING_PATH },
  { id: "technical", href: TECH_PATH },
  { id: "shifting", href: SHIFT_PATH },
  { id: "gallery", section: "gallery" },
];

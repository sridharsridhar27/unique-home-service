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
/** home sections the navbar can scroll to (adds the Services overview, which isn't a placeholder) */
export type ScrollTarget = SectionId | "services";

/** Cleaning services */
export const SERVICE_IDS = ["house", "bathroom", "garden", "waterTank", "sump", "septic", "glassRoof"] as const;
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
/** Pest control services — one page, six pests */
export const PEST_IDS = ["cockroach", "termite", "bedbug", "ant", "snake", "mosquito"] as const;
export type PestId = (typeof PEST_IDS)[number];
/** Construction services — one page, six trades */
export const BUILD_IDS = ["demolition", "renovation", "masonry", "tiles", "painting", "welding", "epoxy"] as const;
export type BuildId = (typeof BUILD_IDS)[number];
/** Rental services — Rajesh finds the right place for people looking to rent */
export const RENT_IDS = ["commercial", "office", "residential"] as const;
export type RentId = (typeof RENT_IDS)[number];
export const ALL_SERVICE_IDS = [...SERVICE_IDS, ...TECH_SERVICE_IDS] as const;
export type ServiceId = (typeof ALL_SERVICE_IDS)[number];

/** Dedicated page for the cleaning services */
export const CLEANING_PATH = "/services/cleaning";
/** One page per cleaning service (/services/cleaning/<slug>), worded the way people search for it */
export const CLEANING_SLUGS = {
  house: "house-cleaning",
  bathroom: "bathroom-cleaning",
  garden: "garden-cleaning",
  waterTank: "water-tank-cleaning",
  sump: "sump-cleaning",
  septic: "septic-tank-cleaning",
  glassRoof: "glass-roof-cleaning",
} as const satisfies Record<(typeof SERVICE_IDS)[number], string>;
export type CleaningSlug = (typeof CLEANING_SLUGS)[keyof typeof CLEANING_SLUGS];
export const cleaningPath = (id: keyof typeof CLEANING_SLUGS) => `${CLEANING_PATH}/${CLEANING_SLUGS[id]}`;
/** Dedicated page for the technical services */
export const TECH_PATH = "/services/technical";
/** One page per technical service (/services/technical/<slug>), named the way people search ("electrician", "plumber") */
export const TECH_SLUGS = {
  electrical: "electrician",
  plumbing: "plumber",
  acRo: "ac-ro-service",
  washingMachine: "washing-machine-repair",
  fridge: "fridge-repair",
  gasStove: "gas-stove-repair",
  chimney: "chimney-service",
  cctv: "cctv-camera-service",
  laptop: "laptop-repair",
} as const satisfies Record<(typeof TECH_SERVICE_IDS)[number], string>;
export const techPath = (id: keyof typeof TECH_SLUGS) => `${TECH_PATH}/${TECH_SLUGS[id]}`;
/** Dedicated page for the shifting services */
export const SHIFT_PATH = "/services/shifting";
/** One page per kind of move (/services/shifting/<slug>) */
export const SHIFT_SLUGS = {
  home: "house-shifting",
  appliances: "appliance-shifting",
  goods: "goods-shifting",
} as const satisfies Record<ShiftId, string>;
export const shiftPath = (id: ShiftId) => `${SHIFT_PATH}/${SHIFT_SLUGS[id]}`;
/** Dedicated page for the pest control services */
export const PEST_PATH = "/services/pest-control";
/** One page per pest (/services/pest-control/<slug>) */
export const PEST_SLUGS = {
  cockroach: "cockroach-control",
  termite: "termite-control",
  bedbug: "bed-bug-control",
  ant: "ant-control",
  snake: "snake-rescue",
  mosquito: "mosquito-control",
} as const satisfies Record<PestId, string>;
export const pestPath = (id: PestId) => `${PEST_PATH}/${PEST_SLUGS[id]}`;
/** Dedicated page for the construction services */
export const BUILD_PATH = "/services/construction";
/** One page per kind of construction work (/services/construction/<slug>) */
export const BUILD_SLUGS = {
  demolition: "house-demolition",
  renovation: "house-renovation",
  masonry: "masonry-work",
  tiles: "tiles-fitting",
  painting: "painting-work",
  welding: "welding-work",
  epoxy: "epoxy-flooring",
} as const satisfies Record<BuildId, string>;
export const buildPath = (id: BuildId) => `${BUILD_PATH}/${BUILD_SLUGS[id]}`;
/** Dedicated page for the rental services */
export const RENT_PATH = "/services/rental";
/** One page per kind of rental search (/services/rental/<slug>), named the way people search */
export const RENT_SLUGS = {
  commercial: "shop-for-rent",
  office: "office-space-for-rent",
  residential: "house-for-rent",
} as const satisfies Record<RentId, string>;
export const rentPath = (id: RentId) => `${RENT_PATH}/${RENT_SLUGS[id]}`;

export const GALLERY_PATH = "/gallery";

export const EVENT_IDS = ["birthday", "wedding", "housewarming"] as const;
export type EventId = (typeof EVENT_IDS)[number];
export const EVENT_PATH = "/services/events";
/** One page per occasion (/services/events/<slug>) */
export const EVENT_SLUGS = {
  birthday: "birthday-decoration",
  wedding: "wedding-decoration",
  housewarming: "housewarming-function",
} as const satisfies Record<EventId, string>;
export const eventPath = (id: EventId) => `${EVENT_PATH}/${EVENT_SLUGS[id]}`;
export const serviceAnchor = (id: string) => `service-${id}`;

export const whatsappLink = (message: string) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;

/** Navbar items, in order: About · Cleaning · Technical · Shifting · Other Services · Gallery
 *  ("Other Services" groups Pest Control and Construction; on its own it scrolls to the home Services section) */
/** Navbar items, in order: About · Cleaning · Technical · Shifting · Other Services · Gallery
 *  ("Other Services" groups Pest Control and Construction; on its own it scrolls to the home Services section) */
export type NavItem =
  | { id: "about" | "more"; section: ScrollTarget }
  | { id: "cleaning" | "technical" | "shifting" | "gallery"; href: string };
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "about", section: "about" },
  { id: "cleaning", href: CLEANING_PATH },
  { id: "technical", href: TECH_PATH },
  { id: "shifting", href: SHIFT_PATH },
  { id: "more", section: "services" },
  { id: "gallery", href: GALLERY_PATH },
];

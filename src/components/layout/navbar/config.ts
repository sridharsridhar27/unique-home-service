import {
  BUILD_IDS,
  BUILD_PATH,
  CLEANING_PATH,
  EVENT_IDS,
  EVENT_PATH,
  PEST_IDS,
  PEST_PATH,
  RENT_IDS,
  RENT_PATH,
  SERVICE_IDS,
  SHIFT_IDS,
  SHIFT_PATH,
  TECH_PATH,
  TECH_SERVICE_IDS,
  serviceAnchor,
  type BuildId,
  type EventId,
  type NavItem,
  type PestId,
  type RentId,
  type ServiceId,
  type ShiftId,
} from "@/lib/site";

/* ──────────────────────────────────────────────────────────────
 * Navbar data — built once at module load, shared by desktop + mobile.
 * ────────────────────────────────────────────────────────────── */

export type NavId = NavItem["id"];

/** A single service link inside a dropdown / mobile menu */
export type SubLink = { id: ServiceId | ShiftId | PestId | BuildId | RentId | EventId; href: string };

/** A titled group of services (used by "Other Services") */
export type NavGroup = {
  key: "pestTitle" | "buildTitle" | "rentTitle" | "eventTitle";
  href: string;
  links: readonly SubLink[];
};

const links = <T extends SubLink["id"]>(ids: readonly T[], href: (id: T) => string): SubLink[] =>
  ids.map((id) => ({ id, href: href(id) }));

/** Flat service lists: Cleaning / Technical / Shifting */
export const SUB_LINKS: Partial<Record<NavId, readonly SubLink[]>> = {
  cleaning: links(SERVICE_IDS, (id) => `${CLEANING_PATH}#${serviceAnchor(id)}`),
  technical: links(TECH_SERVICE_IDS, (id) => `${TECH_PATH}#${id}`),
  shifting: links(SHIFT_IDS, (id) => `${SHIFT_PATH}#${id}`),
};

/** Grouped lists: "Other Services" = Pest Control, Construction, Rental, Events (2 × 2) */
export const GROUPS: Partial<Record<NavId, readonly NavGroup[]>> = {
  more: [
    { key: "pestTitle", href: PEST_PATH, links: links(PEST_IDS, (id) => `${PEST_PATH}#${id}`) },
    { key: "buildTitle", href: BUILD_PATH, links: links(BUILD_IDS, (id) => `${BUILD_PATH}#${id}`) },
    { key: "rentTitle", href: RENT_PATH, links: links(RENT_IDS, (id) => `${RENT_PATH}#${id}`) },
    { key: "eventTitle", href: EVENT_PATH, links: links(EVENT_IDS, (id) => `${EVENT_PATH}#${id}`) },
  ],
};

/** true when the item opens a dropdown (desktop) / expandable list (mobile) */
export const hasSubmenu = (id: NavId) => Boolean(SUB_LINKS[id] || GROUPS[id]);

/** Section items smooth-scroll on the home page and link to `/#section` elsewhere */
export const itemHref = (item: NavItem, onHome: boolean) =>
  "section" in item ? (onHome ? `#${item.section}` : `/#${item.section}`) : item.href;

export const isItemActive = (item: NavItem, pathname: string) =>
  "section" in item ? (GROUPS[item.id]?.some((g) => g.href === pathname) ?? false) : pathname === item.href;

/** Navbar layout constants */
export const DESKTOP_QUERY = "(min-width: 1280px)"; // = Tailwind `xl`
export const SCROLLED_AT = 24; // px before the glass background appears
export const MENU_ORIGIN = "calc(100% - 2.25rem) 2.75rem"; // circle reveal starts at the menu button

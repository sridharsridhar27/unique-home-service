import type { ComponentType } from "react";
import { Bug, HardHat, KeyRound, PartyPopper, Sparkles, Truck, Wrench } from "lucide-react";
import type { Dictionary } from "@/content/en";
import { BUILD_PATH, CLEANING_PATH, EVENT_PATH, PEST_PATH, RENT_PATH, SHIFT_PATH, TECH_PATH } from "@/lib/site";

export const JUSTDIAL_URL =
  "https://www.justdial.com/Tirupattur/Unique-Home-Service-Near-By-Idbi-Bank-Tirupattur/9999PX416-X416-250220063337-M5S1_BZDET/reviews";
export const JUSTDIAL_RATING = { score: 4.8, count: 209 };
export const INSTAGRAM_URL = "https://www.instagram.com/uniquehomeservices/";

/** website credit in the footer's bottom row */
export const DEVELOPER = { name: "Sridhar S", url: "https://sridhar-s-portfolio.vercel.app" };

/** the shop on Google Maps (Pudupet Rd, near IDBI Bank) */
export const MAP_EMBED =
  "https://maps.google.com/maps?q=Unique%20Home%20Service%2C%20Pudupet%20Rd%2C%20Tirupathur%2C%20Tamil%20Nadu%20635601&z=16&hl=en&output=embed";
export const MAP_DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=12.4916746,78.5629737";

/** 8 AM – 9 PM, all 7 days, India time */
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 21;
export const SHOP_TIME_ZONE = "Asia/Kolkata";

export type FooterLink = { href: string; label: string; Icon: ComponentType<{ className?: string }> };

export const serviceLinks = (m: Dictionary["menu"]): FooterLink[] => [
  { href: CLEANING_PATH, label: m.cleaningTitle, Icon: Sparkles },
  { href: TECH_PATH, label: m.technicalTitle, Icon: Wrench },
  { href: SHIFT_PATH, label: m.shiftingTitle, Icon: Truck },
  { href: PEST_PATH, label: m.pestTitle, Icon: Bug },
  { href: BUILD_PATH, label: m.buildTitle, Icon: HardHat },
  { href: RENT_PATH, label: m.rentTitle, Icon: KeyRound },
  { href: EVENT_PATH, label: m.eventTitle, Icon: PartyPopper },
];

/** shared focus ring for links on the dark green panel */
export const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-cream-300 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900";

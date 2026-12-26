import { Award, MapPin, Sparkles, Star, Wrench } from "lucide-react";
import { BUILD_ICON, EVENT_ICON, PEST_ICON, RENT_ICON, SERVICE_ICON, SHIFT_ICON } from "@/components/services/icons";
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
} from "@/lib/site";

export const FOUNDER_PHOTO = "/RajeshUniqueHomeService-4k.jpg";

/** Service categories Rajesh leads — each links to its page */
export const LEADS = [
  { key: "cleaning", href: CLEANING_PATH, Icon: SERVICE_ICON.house },
  { key: "technical", href: TECH_PATH, Icon: Wrench },
  { key: "shifting", href: SHIFT_PATH, Icon: SHIFT_ICON.home },
  { key: "pest", href: PEST_PATH, Icon: PEST_ICON.cockroach },
  { key: "build", href: BUILD_PATH, Icon: BUILD_ICON.masonry },
  { key: "rental", href: RENT_PATH, Icon: RENT_ICON.office },
  { key: "events", href: EVENT_PATH, Icon: EVENT_ICON.birthday },
] as const;

/** Every service on the site (the "services" stat is always live) */
export const TOTAL_SERVICES = [SERVICE_IDS, TECH_SERVICE_IDS, SHIFT_IDS, PEST_IDS, BUILD_IDS, RENT_IDS, EVENT_IDS].reduce(
  (n, ids) => n + ids.length,
  0,
);

/** Icons for the 4 stats, in content order */
export const STAT_ICONS = [Award, Sparkles, Star, MapPin] as const;

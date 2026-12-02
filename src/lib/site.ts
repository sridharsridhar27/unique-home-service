export const SITE = {
  name: "Unique Home Service",
  phone: "+917845031229",
  phoneDisplay: "+91 78450 31229",
  whatsapp: "917845031229",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Unique+Home+Service+Pudupet+Road+Tirupattur",
} as const;

export const NAV_SECTIONS = ["services", "process", "why-us", "areas", "reviews"] as const;
export type SectionId = (typeof NAV_SECTIONS)[number];

export const SERVICE_IDS = ["house", "bathroom", "garden", "waterTank", "sump", "septic"] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export const whatsappLink = (message: string) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;

import type { Metadata } from "next";
import { en } from "@/content/en";
import { GOOGLE_REVIEWS_URL } from "@/lib/reviews";
import {
  BUILD_IDS,
  BUILD_PATH,
  CLEANING_PATH,
  EVENT_IDS,
  EVENT_PATH,
  GALLERY_PATH,
  PEST_IDS,
  PEST_PATH,
  RENT_IDS,
  RENT_PATH,
  SERVICE_IDS,
  SHIFT_IDS,
  SHIFT_PATH,
  SITE,
  TECH_PATH,
  TECH_SERVICE_IDS,
  cleaningPath,
  shiftPath,
  pestPath,
  techPath,
  buildPath,
  rentPath,
  eventPath,
} from "@/lib/site";

/*
 * Everything search engines read about the business, in one place:
 * the site address, the business details (must match the Google Business Profile exactly),
 * per-page metadata, and the structured data (JSON-LD) for the business, its services and breadcrumbs.
 */

/** Live address. Set NEXT_PUBLIC_SITE_URL to override (e.g. a staging URL); no trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://uniquehomeservice.in").replace(/\/+$/, "");
export const absolute = (path = "/") => `${SITE_URL}${path === "/" ? "" : path}`;

/** Exactly as on the Google Business Profile — keep these identical everywhere (site, Justdial, social). */
export const BUSINESS = {
  name: SITE.name,
  telephone: SITE.phone,
  street: "No. 58, Near IDBI Bank, Pudupet Road",
  locality: "Tirupattur",
  region: "Tamil Nadu",
  postalCode: "635601",
  country: "IN",
  geo: { latitude: 12.4916746, longitude: 78.5629737 },
  /** 8 AM – 9 PM, all 7 days */
  opens: "08:00",
  closes: "21:00",
  /** towns served — the same list as the footer's "We serve" */
  areas: en.footer.areaList as readonly string[],
  sameAs: [
    GOOGLE_REVIEWS_URL,
    "https://www.justdial.com/Tirupattur/Unique-Home-Service-Near-By-Idbi-Bank-Tirupattur/9999PX416-X416-250220063337-M5S1_BZDET",
    "https://www.instagram.com/uniquehomeservices/",
  ],
} as const;

const BUSINESS_ID = `${SITE_URL}/#business`;

/** The service pages, in priority order (cleaning → packing & movers → pest control → the rest). */
type Category = { path: string; name: string; serviceType: string; items: readonly string[]; priority: number };
const names = (ids: readonly string[]) => ids.map((id) => en.serviceNames[id as keyof typeof en.serviceNames]);
export const CATEGORIES: readonly Category[] = [
  { path: CLEANING_PATH, name: en.menu.cleaningTitle, serviceType: "Cleaning service", items: names(SERVICE_IDS), priority: 1 },
  { path: SHIFT_PATH, name: en.menu.shiftingTitle, serviceType: "Packers and movers", items: names(SHIFT_IDS), priority: 0.9 },
  { path: PEST_PATH, name: en.menu.pestTitle, serviceType: "Pest control service", items: names(PEST_IDS), priority: 0.9 },
  { path: TECH_PATH, name: en.menu.technicalTitle, serviceType: "Home appliance repair and maintenance", items: names(TECH_SERVICE_IDS), priority: 0.8 },
  { path: BUILD_PATH, name: en.menu.buildTitle, serviceType: "Construction and renovation", items: names(BUILD_IDS), priority: 0.8 },
  { path: RENT_PATH, name: en.menu.rentTitle, serviceType: "Rental property search", items: names(RENT_IDS), priority: 0.8 },
  { path: EVENT_PATH, name: en.menu.eventTitle, serviceType: "Event decoration and management", items: names(EVENT_IDS), priority: 0.8 },
];
export const categoryAt = (path: string) => {
  const c = CATEGORIES.find((x) => x.path === path);
  if (!c) throw new Error(`No SEO category for ${path}`);
  return c;
};

/* ───────────── metadata ───────────── */

const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name}, Tirupattur` };

/** Title, description, canonical URL and share previews (WhatsApp, Facebook, X) for one page. */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE.name,
      url: path,
      title,
      description,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

/* ───────────── structured data (JSON-LD) ───────────── */

const areaServed = () => BUSINESS.areas.map((name) => ({ "@type": "City", name }));
const catalog = (name: string, items: readonly string[]) => ({
  "@type": "OfferCatalog",
  name,
  itemListElement: items.map((item) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: item } })),
});

/** The business itself — on every page; the service entries point to it by @id. */
export function businessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": BUSINESS_ID,
    name: BUSINESS.name,
    url: absolute("/"),
    logo: absolute("/logo-mark-4k.png"),
    image: [absolute("/opengraph-image"), absolute("/logo-4k.png")],
    description: en.footer.about,
    telephone: BUSINESS.telephone,
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS.street,
      addressLocality: BUSINESS.locality,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: BUSINESS.country,
    },
    geo: { "@type": "GeoCoordinates", ...BUSINESS.geo },
    hasMap: GOOGLE_REVIEWS_URL,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: BUSINESS.opens,
        closes: BUSINESS.closes,
      },
    ],
    areaServed: areaServed(),
    sameAs: BUSINESS.sameAs,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Home services",
      itemListElement: CATEGORIES.map((c) => ({ ...catalog(c.name, c.items), url: absolute(c.path) })),
    },
  };
}

/** One service page: the service, who provides it, where, and what's included. */
export function serviceJsonLd(path: string, description: string) {
  const c = categoryAt(path);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absolute(path)}#service`,
    name: c.name,
    serviceType: c.serviceType,
    description,
    url: absolute(path),
    provider: { "@id": BUSINESS_ID },
    areaServed: areaServed(),
    hasOfferCatalog: catalog(c.name, c.items),
  };
}

/** Home › <page>, or Home › <parent> › <page> */
export function breadcrumbJsonLd(path: string, name: string, parent?: { path: string; name: string }) {
  const trail = [{ name: "Home", path: "/" }, ...(parent ? [parent] : []), { name, path }];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absolute(c.path) })),
  };
}

/** One specific service (e.g. water tank cleaning) with its own page, part of a category page. */
export function subServiceJsonLd({ path, name, description, image, category }: { path: string; name: string; description: string; image: string; category: string }) {
  const c = categoryAt(category);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absolute(path)}#service`,
    name,
    serviceType: name,
    description,
    url: absolute(path),
    image: absolute(image),
    provider: { "@id": BUSINESS_ID },
    areaServed: areaServed(),
    isRelatedTo: { "@id": `${absolute(c.path)}#service` },
  };
}

/** every indexable page, for the sitemap */
export const SITEMAP_PAGES: readonly { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  ...CATEGORIES.map((c) => ({ path: c.path, priority: c.priority })),
  ...SERVICE_IDS.map((id) => ({ path: cleaningPath(id), priority: 0.9 })),
  ...SHIFT_IDS.map((id) => ({ path: shiftPath(id), priority: 0.85 })),
  ...PEST_IDS.map((id) => ({ path: pestPath(id), priority: 0.85 })),
  ...TECH_SERVICE_IDS.map((id) => ({ path: techPath(id), priority: 0.8 })),
  ...BUILD_IDS.map((id) => ({ path: buildPath(id), priority: 0.7 })),
  ...RENT_IDS.map((id) => ({ path: rentPath(id), priority: 0.7 })),
  ...EVENT_IDS.map((id) => ({ path: eventPath(id), priority: 0.7 })),
  { path: GALLERY_PATH, priority: 0.6 },
];

/** Questions and answers shown on a page (the markup must match the visible text). */
export function faqJsonLd(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

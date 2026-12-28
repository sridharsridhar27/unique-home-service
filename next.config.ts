import type { NextConfig } from "next";

// Old Hostinger URLs, grouped by the new page they should open.
// ":town" matches any town, e.g. /electrician-in-salem
const oldUrls = {
  // Cleaning
  "/services/cleaning/house-cleaning": [
    "/full-house-cleaning",
    "/deep-cleaning",
    "/deep-cleaning-in-:town",
    "/home-cleaning-services-in-:town",
    "/housekeeping",
    "/recurring-cleaning",
    "/villa-cleaning",
    "/post-construction-cleaning",
  ],
  "/services/cleaning/bathroom-cleaning": [
    "/bathroom-cleaning",
    "/bathroom-cleaning-in-:town",
  ],
  "/services/cleaning/water-tank-cleaning": ["/sump-and-water-tank-cleaning"],
  "/services/cleaning": [
    "/cleaning-services",
    "/cleaning-services-in-:town",
    "/office-cleaning",
    "/sofa-cleaning",
    "/sofa-cleaning-in-:town",
    "/carpet-cleaning-in-:town",
    "/marble-polishing",
    "/swimming-pool-cleaning",
    "/drainage-blockage-cleaning",
    "/resort-and-homestay-cleaning-in-:town",
  ],

  // Pest control
  "/services/pest-control/snake-rescue": ["/snake-catching"],
  "/services/pest-control/cockroach-control": ["/cockroach-control"],
  "/services/pest-control/bed-bug-control": ["/bed-bug-control"],
  "/services/pest-control/mosquito-control": ["/mosquito-control"],
  "/services/pest-control/termite-control": [
    "/termite-control",
    "/termite-control-in-:town",
  ],
  "/services/pest-control": [
    "/pest-control",
    "/pest-control-in-:town",
    "/herbal-pest-control",
    "/commercial-pest-control",
    "/restaurant-pest-control",
    "/rat-and-rodent-control",
    "/fly-control",
    "/spider-control",
    "/lizard-control",
  ],

  // Technical
  "/services/technical/electrician": [
    "/electrician",
    "/electrician-in-:town",
    "/electrical-maintenance",
    "/house-wiring",
    "/commercial-wiring",
    "/inverter-installation",
    "/short-circuit-repair",
    "/fan-repair-and-installation",
  ],
  "/services/technical/plumber": [
    "/plumber",
    "/plumber-in-:town",
    "/toilet-repair-and-installation",
  ],
  "/services/technical/chimney-service": ["/kitchen-chimney-cleaning"],
  "/services/technical": ["/motor-pump-repair", "/geyser-installation"],

  // Packing & movers
  "/services/shifting/house-shifting": [
    "/house-shifting",
    "/house-shifting-in-:town",
  ],
  "/services/shifting/goods-shifting": ["/tempo-transport", "/bike-transport"],
  "/services/shifting": [
    "/office-shifting",
    "/packers-and-movers-charges",
    "/packers-and-movers-in-:town",
  ],

  // General pages
  "/#about": ["/about-us"],
  "/#services": ["/services"],
  "/": ["/contact-us", "/reviews", "/service-areas/:path*"],
};

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async redirects() {
    return Object.entries(oldUrls).flatMap(([destination, sources]) =>
      sources.map((source) => ({ source, destination, permanent: true }))
    );
  },
};

export default nextConfig;

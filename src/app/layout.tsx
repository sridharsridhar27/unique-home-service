import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { SITE_URL, businessJsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import "./globals.css";

// Fonts are stored in ./fonts (variable woff2 files from Fontsource, OFL licence), so dev and
// build never download from Google Fonts — they work offline and load from our own domain.

/** brand name ("Unique Home Service") — stays in Sora */
const sora = localFont({
  src: "./fonts/sora-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-sora",
  display: "swap",
});

/** headings */
const bricolage = localFont({
  src: "./fonts/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});

/** body text */
const instrument = localFont({
  src: "./fonts/instrument-sans-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--font-instrument",
  display: "swap",
});

/**
 * Tamil — headings and body. Two faces: the Tamil letters, then Anek's Latin letters for the
 * English words and numbers inside Tamil text. The Tamil face has no fallback of its own, so
 * characters it lacks go on to the Latin face (see --font-tamil in globals.css).
 */
const anekTamil = localFont({
  src: "./fonts/anek-tamil-tamil-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-anek-tamil",
  display: "swap",
  adjustFontFallback: false,
});

const anekTamilLatin = localFont({
  src: "./fonts/anek-tamil-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-anek-tamil-latin",
  display: "swap",
});

/** Site-wide defaults; each page sets its own title, description and canonical URL (see lib/seo.ts). */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE.name,
  title: "Unique Home Service | Home Services in Tirupattur",
  description: en.footer.about,
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  // phone numbers on the page are already real tel: links
  formatDetection: { telephone: false },
  category: "Home services",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#173d32",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${bricolage.variable} ${instrument.variable} ${anekTamil.variable} ${anekTamilLatin.variable}`}
    >
      <body>
        {/* the business (address, hours, areas, services) for Google — on every page */}
        <JsonLd data={businessJsonLd()} />
        <SmoothScroll>
          <LanguageProvider>{children}</LanguageProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
import type { Metadata, Viewport } from "next";
import { Sora, Bricolage_Grotesque, Instrument_Sans, Anek_Tamil } from "next/font/google";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { SITE_URL, businessJsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import "./globals.css";

/** brand name ("Unique Home Service") — stays in Sora */
const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

/** headings */
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

/** body text */
const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

/** Tamil — headings and body */
const anekTamil = Anek_Tamil({
  subsets: ["tamil", "latin"],
  variable: "--font-anek-tamil",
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
      className={`${sora.variable} ${bricolage.variable} ${instrument.variable} ${anekTamil.variable}`}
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
import type { Metadata, Viewport } from "next";
import { Sora, Bricolage_Grotesque, Instrument_Sans, Anek_Tamil } from "next/font/google";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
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

export const metadata: Metadata = {
  title: "Unique Home Service | Professional Cleaning Services in Tirupattur",
  description:
    "House, bathroom, garden, water tank, sump and septic tank cleaning in Tirupattur, Jolarpettai, Vaniyambadi, Bargur, Uthangarai and Bengaluru. Open 7 days, 8 AM – 9 PM.",
  keywords: [
    "cleaning service Tirupattur",
    "water tank cleaning Tirupattur",
    "sump cleaning",
    "septic tank cleaning",
    "bathroom cleaning",
    "Unique Home Service",
  ],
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
        <SmoothScroll>
          <LanguageProvider>{children}</LanguageProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
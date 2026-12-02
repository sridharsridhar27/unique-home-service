import type { Metadata, Viewport } from "next";
import { Sora, Manrope, Noto_Sans_Tamil } from "next/font/google";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-tamil",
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
      className={`${sora.variable} ${manrope.variable} ${notoTamil.variable}`}
    >
      <body>
        <SmoothScroll>
          <LanguageProvider>{children}</LanguageProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
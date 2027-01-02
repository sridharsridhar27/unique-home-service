import { pageMetadata } from "@/lib/seo";
import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import Services from "@/components/sections/Services";
import About from "@/components/sections/About";
import Reviews from "@/components/sections/Reviews";
import Gallery from "@/components/sections/Gallery";

export const metadata = pageMetadata({
  title: "Unique Home Service | Professional Cleaning Services in Tirupattur",
  description:
    "House, bathroom, garden, water tank, sump and septic tank cleaning in Tirupattur, Jolarpet, Yelagiri, Vaniyambadi, Ambur, Uthangarai, Mathur, Pochampalli, Harur, Bargur, Dharmapuri and Krishnagiri. Open 7 days, 8 AM – 9 PM.",
  path: "/",
});

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        <Hero />
        <About />
        <Services />
        <Reviews />
        <Gallery />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
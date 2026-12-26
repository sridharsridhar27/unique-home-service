"use client";

import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import Services from "@/components/sections/Services";
import About from "@/components/sections/About";
import Reviews from "@/components/sections/Reviews";
import Gallery from "@/components/sections/Gallery";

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
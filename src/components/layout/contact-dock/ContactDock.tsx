"use client";

import FloatingWhatsApp from "./FloatingWhatsApp";
import MobileDock from "./MobileDock";

/** Always-reachable contact: a Call / WhatsApp bar on phones, a floating WhatsApp button from md up */
export default function ContactDock() {
  return (
    <>
      <MobileDock />
      <FloatingWhatsApp />
    </>
  );
}

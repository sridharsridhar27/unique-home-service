import type { Metadata } from "next";
import EventServices from "@/components/events/EventServices";

export const metadata: Metadata = {
  title: "Event Services in Tirupattur — Decoration, Photography, Catering & Event Management | Unique Home Service",
  description:
    "Birthday and wedding decoration, photography with video and drone shots, veg and non-veg catering and complete event management — Unique Home Service plans, sets up and captures your occasion.",
};

export default function EventsPage() {
  return <EventServices />;
}

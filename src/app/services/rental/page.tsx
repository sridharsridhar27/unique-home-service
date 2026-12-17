import type { Metadata } from "next";
import RentalServices from "@/components/rental/RentalServices";

export const metadata: Metadata = {
  title: "Rental Services in Tirupattur — Commercial, Office & House Rentals | Unique Home Service",
  description:
    "Looking for a shop, an office or a house to rent? Tell us what you need — Unique Home Service searches, shortlists the places that fit and takes you to see them.",
};

export default function RentalPage() {
  return <RentalServices />;
}

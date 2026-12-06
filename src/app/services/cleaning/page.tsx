import type { Metadata } from "next";
import CleaningServices from "@/components/services/CleaningServices";

export const metadata: Metadata = {
  title: "Cleaning Services in Tirupattur | Unique Home Service",
  description:
    "House, bathroom, garden, water tank, sump and septic tank cleaning in Tirupattur, Jolarpettai, Vaniyambadi, Bargur, Uthangarai and Bengaluru. See the before & after.",
};

export default function CleaningPage() {
  return <CleaningServices />;
}

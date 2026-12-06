import type { Metadata } from "next";
import TechnicalServices from "@/components/technical/TechnicalServices";

export const metadata: Metadata = {
  title: "AC, RO, Electrical & Appliance Repair in Tirupattur | Unique Home Service",
  description:
    "Electrical, plumbing, AC & RO, washing machine, fridge, gas stove, chimney, CCTV and laptop service at your home in Tirupattur and nearby towns.",
};

export default function TechnicalPage() {
  return <TechnicalServices />;
}

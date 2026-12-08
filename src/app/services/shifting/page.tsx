import type { Metadata } from "next";
import ShiftingServices from "@/components/shifting/ShiftingServices";

export const metadata: Metadata = {
  title: "House, Appliance & Goods Shifting in Tirupattur | Unique Home Service",
  description:
    "House shifting, appliance shifting and goods shifting from Tirupattur to anywhere in India — packing material, furniture dismantling and reassembly, and the right vehicle for your load.",
};

export default function ShiftingPage() {
  return <ShiftingServices />;
}

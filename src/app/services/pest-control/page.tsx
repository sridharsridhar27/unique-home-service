import type { Metadata } from "next";
import PestServices from "@/components/pest/PestServices";

export const metadata: Metadata = {
  title: "Pest Control in Tirupattur — Cockroach, Termite, Bed Bug, Ant, Mosquito & Snake Rescue | Unique Home Service",
  description:
    "Pest control that starts with an inspection: cockroach, termite, bed bug, ant and mosquito control, plus safe snake rescue — from Unique Home Service, Tirupattur.",
};

export default function PestControlPage() {
  return <PestServices />;
}

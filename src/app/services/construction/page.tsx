import type { Metadata } from "next";
import BuildServices from "@/components/construction/BuildServices";

export const metadata: Metadata = {
  title: "Construction Services in Tirupattur — Demolition, Renovation, Masonry, Tiles, Painting & Welding | Unique Home Service",
  description:
    "House demolition, renovation, masonry, tiles fitting, painting and welding work — planned first, then built step by step by Unique Home Service, Tirupattur.",
};

export default function ConstructionPage() {
  return <BuildServices />;
}

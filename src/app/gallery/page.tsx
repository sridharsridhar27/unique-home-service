import type { Metadata } from "next";
import GalleryPage from "@/components/gallery/GalleryPage";

export const metadata: Metadata = {
  title: "Before & After Gallery | Unique Home Service, Tirupattur",
  description:
    "Before and after photos of our cleaning, repair, pest control and construction work in Tirupattur, Jolarpettai, Vaniyambadi, Bargur, Uthangarai and Bengaluru.",
};

export default function Page() {
  return <GalleryPage />;
}
import GalleryPage from "@/components/gallery/GalleryPage";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { GALLERY_PATH as PATH } from "@/lib/site";

const DESCRIPTION =
  "Before and after photos of our cleaning, repair, pest control and construction work in Tirupattur, Jolarpet, Yelagiri, Vaniyambadi, Ambur, Uthangarai, Mathur, Pochampalli, Harur, Bargur, Dharmapuri and Krishnagiri.";

export const metadata = pageMetadata({
  title: "Before & After Gallery | Unique Home Service, Tirupattur",
  description: DESCRIPTION,
  path: PATH,
});

export default function Page() {
  return (
    <>
      <JsonLd data={[breadcrumbJsonLd(PATH, "Gallery")]} />
      <GalleryPage />
    </>
  );
}

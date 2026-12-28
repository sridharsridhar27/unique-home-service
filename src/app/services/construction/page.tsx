import BuildServices from "@/components/construction/BuildServices";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, categoryAt, faqJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { BUILD_PATH as PATH } from "@/lib/site";
import { joinAreas } from "@/lib/utils";

const DESCRIPTION =
  "House demolition, renovation, masonry, tiles, painting, welding and epoxy flooring in Tirupattur and nearby towns. Every job is planned first, then built step by step.";

export const metadata = pageMetadata({
  title: "Construction Services in Tirupattur | Renovation, Painting, Tiles & Welding",
  description: DESCRIPTION,
  path: PATH,
});

/** the FAQ exactly as shown on the page (English) */
const FAQ = en.build.seo.faq.map(({ q, a }) => ({ q, a: a.replace("{areas}", joinAreas(en.footer.areaList, "en")) }));

export default function ConstructionPage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd(PATH, DESCRIPTION), breadcrumbJsonLd(PATH, categoryAt(PATH).name), faqJsonLd(FAQ)]} />
      <BuildServices />
    </>
  );
}

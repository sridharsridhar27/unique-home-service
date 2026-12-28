import CleaningServices from "@/components/services/CleaningServices";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, categoryAt, faqJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { CLEANING_PATH as PATH } from "@/lib/site";
import { joinAreas } from "@/lib/utils";

const DESCRIPTION =
  "House, bathroom, water tank, sump, septic tank, garden and glass roof cleaning in Tirupattur, Vaniyambadi, Ambur, Krishnagiri, Dharmapuri and nearby towns. Open 7 days, 8 AM – 9 PM.";

export const metadata = pageMetadata({
  title: "Cleaning Services in Tirupattur | Water Tank, Septic Tank & House Cleaning",
  description: DESCRIPTION,
  path: PATH,
});

/** the FAQ exactly as shown on the page (English) */
const FAQ = en.services.seo.faq.map(({ q, a }) => ({ q, a: a.replace("{areas}", joinAreas(en.footer.areaList, "en")) }));

export default function CleaningPage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd(PATH, DESCRIPTION), breadcrumbJsonLd(PATH, categoryAt(PATH).name), faqJsonLd(FAQ)]} />
      <CleaningServices />
    </>
  );
}

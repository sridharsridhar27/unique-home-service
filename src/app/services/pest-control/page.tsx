import PestServices from "@/components/pest/PestServices";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, categoryAt, faqJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { PEST_PATH as PATH } from "@/lib/site";
import { joinAreas } from "@/lib/utils";

const DESCRIPTION =
  "Pest control in Tirupattur and nearby towns: cockroach, termite, bed bug, ant and mosquito control, plus safe snake rescue. Every job starts with an inspection.";

export const metadata = pageMetadata({
  title: "Pest Control in Tirupattur | Cockroach, Termite, Bed Bug & Snake Rescue",
  description: DESCRIPTION,
  path: PATH,
});

/** the FAQ exactly as shown on the page (English) */
const FAQ = en.pest.seo.faq.map(({ q, a }) => ({ q, a: a.replace("{areas}", joinAreas(en.footer.areaList, "en")) }));

export default function PestControlPage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd(PATH, DESCRIPTION), breadcrumbJsonLd(PATH, categoryAt(PATH).name), faqJsonLd(FAQ)]} />
      <PestServices />
    </>
  );
}

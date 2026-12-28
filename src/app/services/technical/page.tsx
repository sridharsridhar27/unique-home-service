import TechnicalServices from "@/components/technical/TechnicalServices";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, categoryAt, faqJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { TECH_PATH as PATH } from "@/lib/site";
import { joinAreas } from "@/lib/utils";

const DESCRIPTION =
  "AC and RO service, electrician, plumber, washing machine, fridge, gas stove, chimney, CCTV and laptop repair at your home in Tirupattur and nearby towns. Tested before we leave.";

export const metadata = pageMetadata({
  title: "AC Service, RO, Electrician & Appliance Repair in Tirupattur",
  description: DESCRIPTION,
  path: PATH,
});

/** the FAQ exactly as shown on the page (English) */
const FAQ = en.tech.seo.faq.map(({ q, a }) => ({ q, a: a.replace("{areas}", joinAreas(en.footer.areaList, "en")) }));

export default function TechnicalPage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd(PATH, DESCRIPTION), breadcrumbJsonLd(PATH, categoryAt(PATH).name), faqJsonLd(FAQ)]} />
      <TechnicalServices />
    </>
  );
}

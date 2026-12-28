import ShiftingServices from "@/components/shifting/ShiftingServices";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, categoryAt, faqJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { SHIFT_PATH as PATH } from "@/lib/site";
import { joinAreas } from "@/lib/utils";

const DESCRIPTION =
  "Packers and movers in Tirupattur and nearby towns: house, appliance and goods shifting to anywhere in India, packed with our own material and set up again at your new place.";

export const metadata = pageMetadata({
  title: "Packers and Movers in Tirupattur | House, Appliance & Goods Shifting",
  description: DESCRIPTION,
  path: PATH,
});

/** the FAQ exactly as shown on the page (English) */
const FAQ = en.shift.seo.faq.map(({ q, a }) => ({ q, a: a.replace("{areas}", joinAreas(en.footer.areaList, "en")) }));

export default function ShiftingPage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd(PATH, DESCRIPTION), breadcrumbJsonLd(PATH, categoryAt(PATH).name), faqJsonLd(FAQ)]} />
      <ShiftingServices />
    </>
  );
}

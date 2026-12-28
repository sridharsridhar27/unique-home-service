import EventServices from "@/components/events/EventServices";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, categoryAt, faqJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { EVENT_PATH as PATH } from "@/lib/site";
import { joinAreas } from "@/lib/utils";

const DESCRIPTION =
  "Birthday, wedding and housewarming decoration, photography with video and drone shots, veg and non-veg catering and full event management in Tirupattur and nearby towns.";

export const metadata = pageMetadata({
  title: "Event Decoration in Tirupattur | Birthday, Wedding & Housewarming",
  description: DESCRIPTION,
  path: PATH,
});

/** the FAQ exactly as shown on the page (English) */
const FAQ = en.event.seo.faq.map(({ q, a }) => ({ q, a: a.replace("{areas}", joinAreas(en.footer.areaList, "en")) }));

export default function EventsPage() {
  return (
    <>
      <JsonLd data={[serviceJsonLd(PATH, DESCRIPTION), breadcrumbJsonLd(PATH, categoryAt(PATH).name), faqJsonLd(FAQ)]} />
      <EventServices />
    </>
  );
}

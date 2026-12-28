import { notFound } from "next/navigation";
import EventServicePage from "@/components/events/page/EventServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { EVENT_META, eventFaq, eventIdFromSlug } from "@/lib/morePages";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { EVENT_PATH, EVENT_SLUGS, eventPath } from "@/lib/site";

type Props = { params: Promise<{ service: string }> };

/** the pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(EVENT_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = eventIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...EVENT_META[id], path: eventPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function EventServiceRoute({ params }: Props) {
  const id = eventIdFromSlug((await params).service);
  if (!id) notFound();
  const path = eventPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: EVENT_META[id].description, image: "/opengraph-image", category: EVENT_PATH }),
          breadcrumbJsonLd(path, name, { path: EVENT_PATH, name: en.event.eyebrow }),
          faqJsonLd(eventFaq(en, id, "en")),
        ]}
      />
      <EventServicePage id={id} />
    </>
  );
}

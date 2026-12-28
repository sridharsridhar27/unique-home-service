import { notFound } from "next/navigation";
import CleaningServicePage from "@/components/services/cleaning/page/CleaningServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { CLEANING_META, cleaningFaq, cleaningIdFromSlug } from "@/lib/cleaningPages";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { CLEANING_PATH, CLEANING_SLUGS, cleaningPath } from "@/lib/site";

type Props = { params: Promise<{ service: string }> };

/** the seven pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(CLEANING_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = cleaningIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...CLEANING_META[id], path: cleaningPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the seven pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function CleaningServiceRoute({ params }: Props) {
  const id = cleaningIdFromSlug((await params).service);
  if (!id) notFound();
  const path = cleaningPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: CLEANING_META[id].description, image: `/services/${id}-after.webp`, category: CLEANING_PATH }),
          breadcrumbJsonLd(path, name, { path: CLEANING_PATH, name: en.menu.cleaningTitle }),
          faqJsonLd(cleaningFaq(en, id, "en")),
        ]}
      />
      <CleaningServicePage id={id} />
    </>
  );
}

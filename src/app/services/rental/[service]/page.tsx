import { notFound } from "next/navigation";
import RentServicePage from "@/components/rental/page/RentServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { RENT_META, rentFaq, rentIdFromSlug } from "@/lib/morePages";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { RENT_PATH, RENT_SLUGS, rentPath } from "@/lib/site";

type Props = { params: Promise<{ service: string }> };

/** the pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(RENT_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = rentIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...RENT_META[id], path: rentPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function RentServiceRoute({ params }: Props) {
  const id = rentIdFromSlug((await params).service);
  if (!id) notFound();
  const path = rentPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: RENT_META[id].description, image: "/opengraph-image", category: RENT_PATH }),
          breadcrumbJsonLd(path, name, { path: RENT_PATH, name: en.rent.eyebrow }),
          faqJsonLd(rentFaq(en, id, "en")),
        ]}
      />
      <RentServicePage id={id} />
    </>
  );
}

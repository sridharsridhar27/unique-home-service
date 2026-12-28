import { notFound } from "next/navigation";
import PestServicePage from "@/components/pest/page/PestServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { PEST_META, pestFaq, pestIdFromSlug } from "@/lib/pestPages";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { PEST_PATH, PEST_SLUGS, pestPath } from "@/lib/site";

type Props = { params: Promise<{ service: string }> };

/** the six pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(PEST_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = pestIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...PEST_META[id], path: pestPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the six pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function PestServiceRoute({ params }: Props) {
  const id = pestIdFromSlug((await params).service);
  if (!id) notFound();
  const path = pestPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: PEST_META[id].description, image: "/opengraph-image", category: PEST_PATH }),
          breadcrumbJsonLd(path, name, { path: PEST_PATH, name: en.pest.eyebrow }),
          faqJsonLd(pestFaq(en, id, "en")),
        ]}
      />
      <PestServicePage id={id} />
    </>
  );
}

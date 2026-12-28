import { notFound } from "next/navigation";
import TechServicePage from "@/components/technical/page/TechServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { TECH_PATH, TECH_SLUGS, techPath } from "@/lib/site";
import { TECH_META, techFaq, techIdFromSlug } from "@/lib/techPages";

type Props = { params: Promise<{ service: string }> };

/** the nine pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(TECH_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = techIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...TECH_META[id], path: techPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the nine pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function TechServiceRoute({ params }: Props) {
  const id = techIdFromSlug((await params).service);
  if (!id) notFound();
  const path = techPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: TECH_META[id].description, image: "/opengraph-image", category: TECH_PATH }),
          breadcrumbJsonLd(path, name, { path: TECH_PATH, name: en.tech.eyebrow }),
          faqJsonLd(techFaq(en, id, "en")),
        ]}
      />
      <TechServicePage id={id} />
    </>
  );
}

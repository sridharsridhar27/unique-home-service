import { notFound } from "next/navigation";
import ShiftServicePage from "@/components/shifting/page/ShiftServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { SHIFT_META, shiftFaq, shiftIdFromSlug } from "@/lib/shiftPages";
import { SHIFT_PATH, SHIFT_SLUGS, shiftPath } from "@/lib/site";

type Props = { params: Promise<{ service: string }> };

/** the three pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(SHIFT_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = shiftIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...SHIFT_META[id], path: shiftPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the three pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function ShiftServiceRoute({ params }: Props) {
  const id = shiftIdFromSlug((await params).service);
  if (!id) notFound();
  const path = shiftPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: SHIFT_META[id].description, image: "/opengraph-image", category: SHIFT_PATH }),
          breadcrumbJsonLd(path, name, { path: SHIFT_PATH, name: en.shift.eyebrow }),
          faqJsonLd(shiftFaq(en, id, "en")),
        ]}
      />
      <ShiftServicePage id={id} />
    </>
  );
}

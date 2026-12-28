import { notFound } from "next/navigation";
import BuildServicePage from "@/components/construction/page/BuildServicePage";
import JsonLd from "@/components/seo/JsonLd";
import { en } from "@/content/en";
import { BUILD_META, buildFaq, buildIdFromSlug } from "@/lib/morePages";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, subServiceJsonLd } from "@/lib/seo";
import { BUILD_PATH, BUILD_SLUGS, buildPath } from "@/lib/site";

type Props = { params: Promise<{ service: string }> };

/** the pages are built ahead of time; any other slug is a 404 (see notFound below) */
export function generateStaticParams() {
  return Object.values(BUILD_SLUGS).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const id = buildIdFromSlug((await params).service);
  if (!id) return {};
  return pageMetadata({ ...BUILD_META[id], path: buildPath(id) });
}

/**
 * Waits for the slug before sending anything, so an unknown slug gets a real 404 status.
 * `instant = false` tells Next this is intended; the pages are prerendered, so it costs nothing.
 */
export const instant = false;

export default async function BuildServiceRoute({ params }: Props) {
  const id = buildIdFromSlug((await params).service);
  if (!id) notFound();
  const path = buildPath(id);
  const name = en.serviceNames[id];

  return (
    <>
      <JsonLd
        data={[
          subServiceJsonLd({ path, name, description: BUILD_META[id].description, image: "/opengraph-image", category: BUILD_PATH }),
          breadcrumbJsonLd(path, name, { path: BUILD_PATH, name: en.build.eyebrow }),
          faqJsonLd(buildFaq(en, id, "en")),
        ]}
      />
      <BuildServicePage id={id} />
    </>
  );
}

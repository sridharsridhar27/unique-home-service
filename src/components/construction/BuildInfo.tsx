"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { BUILD_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { BUILD_IDS, buildPath } from "@/lib/site";

/** Construction page: towns served, links to each service's own page, and the FAQ */
export default function BuildInfo() {
  const { t } = useLanguage();
  const services = BUILD_IDS.map((id) => ({ key: id, href: buildPath(id), name: t.serviceNames[id], Icon: BUILD_ICON[id] }));
  return <ServiceSeoInfo idPrefix="build" seo={t.build.seo} services={services} className="pb-16 pt-6 sm:pb-24 sm:pt-8" />;
}

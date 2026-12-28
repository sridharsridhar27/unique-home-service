"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { SHIFT_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { SHIFT_IDS, shiftPath } from "@/lib/site";

/** Packing & Movers page: towns served, links to the house / appliance / goods shifting pages, and the FAQ */
export default function ShiftInfo() {
  const { t } = useLanguage();
  const services = SHIFT_IDS.map((id) => ({ key: id, href: shiftPath(id), name: t.serviceNames[id], Icon: SHIFT_ICON[id] }));
  return <ServiceSeoInfo idPrefix="shift" seo={t.shift.seo} services={services} className="pb-16 pt-6 sm:pb-24 sm:pt-8" />;
}

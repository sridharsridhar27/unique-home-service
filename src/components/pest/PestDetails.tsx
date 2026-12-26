"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import IncludedCard from "@/components/services/shared/IncludedCard";
import { PEST_ICON } from "@/components/services/icons";
import type { PestId } from "@/lib/site";

/** Name, tagline and what's included for the chosen pest */
export default function PestDetails({ pest }: { pest: PestId }) {
  const { t } = useLanguage();
  const item = t.pest.items[pest];
  return <IncludedCard Icon={PEST_ICON[pest]} title={t.serviceNames[pest]} tagline={item.tagline} includedTitle={t.pest.includedTitle} points={item.points} />;
}

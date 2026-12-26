"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import IncludedCard from "@/components/services/shared/IncludedCard";
import { SHIFT_ICON } from "@/components/services/icons";
import type { ShiftId } from "@/lib/site";

/** Name, tagline and what's included for the chosen cargo */
export default function CargoDetails({ cargo }: { cargo: ShiftId }) {
  const { t } = useLanguage();
  const item = t.shift.items[cargo];
  return <IncludedCard Icon={SHIFT_ICON[cargo]} title={t.serviceNames[cargo]} tagline={item.tagline} includedTitle={t.shift.includedTitle} points={item.points} />;
}

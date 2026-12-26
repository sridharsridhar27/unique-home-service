"use client";

import { memo } from "react";
import ChoiceSwitch from "@/components/services/shared/ChoiceSwitch";
import { PEST_ICON } from "@/components/services/icons";
import { PEST_IDS, type PestId } from "@/lib/site";

type Props = { label: string; pest: PestId; labels: Record<PestId, { label: string }>; onChoose: (id: PestId) => void };

/** The six pests, 3 × 2 — a toggle group */
function PestSwitch({ label, pest, labels, onChoose }: Props) {
  return <ChoiceSwitch label={label} ids={PEST_IDS} value={pest} labels={labels} icons={PEST_ICON} onChoose={onChoose} />;
}

export default memo(PestSwitch);

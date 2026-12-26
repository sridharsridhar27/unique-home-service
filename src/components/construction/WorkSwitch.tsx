"use client";

import { memo } from "react";
import ChoiceSwitch from "@/components/services/shared/ChoiceSwitch";
import { BUILD_ICON } from "@/components/services/icons";
import { BUILD_IDS, type BuildId } from "@/lib/site";

type Props = { label: string; work: BuildId; labels: Record<BuildId, { label: string }>; onChoose: (id: BuildId) => void };

/** The trades — a toggle group */
function WorkSwitch({ label, work, labels, onChoose }: Props) {
  return <ChoiceSwitch label={label} ids={BUILD_IDS} value={work} labels={labels} icons={BUILD_ICON} onChoose={onChoose} />;
}

export default memo(WorkSwitch);

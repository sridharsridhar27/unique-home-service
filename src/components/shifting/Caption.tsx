"use client";

import StepCaption from "@/components/services/shared/StepCaption";
import { MOMENT_RANGE } from "./config";

type Props = {
  n: number;
  title: string;
  text: string;
  label: string;
  anim?: string;
  onPrev?: () => void;
  onNext?: () => void;
  prevLabel?: string;
  nextLabel?: string;
};

/** "02 · Pack — Packed with our own material …" (phones: fixed height + ‹ › buttons) */
export default function Caption(props: Props) {
  const nav = props.onPrev && props.onNext;
  return <StepCaption {...props} total={MOMENT_RANGE.length} className={nav ? "min-h-[118px] ta:min-h-[136px]" : undefined} />;
}

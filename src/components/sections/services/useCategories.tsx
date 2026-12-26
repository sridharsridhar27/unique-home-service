"use client";

import { useMemo, type ComponentType, type ReactNode } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import HouseScene from "@/components/services/HouseScene";
import MiniWipe from "@/components/services/MiniWipe";
import { BUILD_ICON, EVENT_ICON, PEST_ICON, RENT_ICON, SERVICE_ICON, SHIFT_ICON } from "@/components/services/icons";
import {
  BUILD_IDS,
  BUILD_PATH,
  CLEANING_PATH,
  EVENT_IDS,
  EVENT_PATH,
  PEST_IDS,
  PEST_PATH,
  RENT_IDS,
  RENT_PATH,
  SERVICE_IDS,
  SHIFT_IDS,
  SHIFT_PATH,
  TECH_PATH,
  TECH_SERVICE_IDS,
  serviceAnchor,
} from "@/lib/site";
import { BlueprintStage, LensStage, MoveStage, PartyStage, ScanStage, ToLetStage } from "./stages";

export type CategoryLink = { href: string; label: string; Icon: ComponentType<{ className?: string }> };

export type Category = {
  key: "cleaning" | "technical" | "shifting" | "pest" | "build" | "rent" | "event";
  /** full-width feature card on laptops and wide screens */
  wide?: boolean;
  href: string;
  title: string;
  desc: string;
  cta: string;
  tag: string;
  links: readonly CategoryLink[];
  /** live preview shown in the card's dark "stage" */
  stage: ReactNode;
};

/** Every service on the site */
export const TOTAL_SERVICES = [SERVICE_IDS, TECH_SERVICE_IDS, SHIFT_IDS, PEST_IDS, BUILD_IDS, RENT_IDS, EVENT_IDS].reduce(
  (n, ids) => n + ids.length,
  0,
);

/** The seven category cards, in the current language. Rebuilt only when the language changes. */
export function useCategories(): Category[] {
  const { t } = useLanguage();

  return useMemo(() => {
    const m = t.menu;
    const o = t.overview;
    const links = <T extends string>(
      ids: readonly T[],
      href: (id: T) => string,
      icon: Record<T, CategoryLink["Icon"]>,
    ): CategoryLink[] =>
      ids.map((id) => ({ href: href(id), label: t.serviceNames[id as keyof typeof t.serviceNames], Icon: icon[id] }));

    return [
      {
        key: "cleaning",
        href: CLEANING_PATH,
        title: m.cleaningTitle,
        desc: m.cleaningDesc,
        cta: o.cleaningCta,
        tag: m.featureTitle,
        links: links(SERVICE_IDS, (id) => `${CLEANING_PATH}#${serviceAnchor(id)}`, SERVICE_ICON),
        stage: <MiniWipe id="house" Scene={HouseScene} className="absolute inset-0" />,
      },
      {
        key: "technical",
        href: TECH_PATH,
        title: m.technicalTitle,
        desc: m.technicalDesc,
        cta: o.technicalCta,
        tag: o.technicalTag,
        links: links(TECH_SERVICE_IDS, (id) => `${TECH_PATH}#${id}`, SERVICE_ICON),
        stage: <ScanStage />,
      },
      {
        key: "shifting",
        href: SHIFT_PATH,
        title: m.shiftingTitle,
        desc: m.shiftingDesc,
        cta: o.shiftingCta,
        tag: o.shiftingTag,
        links: links(SHIFT_IDS, (id) => `${SHIFT_PATH}#${id}`, SHIFT_ICON),
        stage: <MoveStage />,
      },
      {
        key: "pest",
        href: PEST_PATH,
        title: m.pestTitle,
        desc: m.pestDesc,
        cta: o.pestCta,
        tag: o.pestTag,
        links: links(PEST_IDS, (id) => `${PEST_PATH}#${id}`, PEST_ICON),
        stage: <LensStage />,
      },
      {
        key: "build",
        href: BUILD_PATH,
        title: m.buildTitle,
        desc: m.buildDesc,
        cta: o.buildCta,
        tag: o.buildTag,
        links: links(BUILD_IDS, (id) => `${BUILD_PATH}#${id}`, BUILD_ICON),
        stage: <BlueprintStage />,
      },
      {
        key: "rent",
        href: RENT_PATH,
        title: m.rentTitle,
        desc: m.rentDesc,
        cta: o.rentCta,
        tag: o.rentTag,
        links: links(RENT_IDS, (id) => `${RENT_PATH}#${id}`, RENT_ICON),
        stage: <ToLetStage />,
      },
      {
        key: "event",
        href: EVENT_PATH,
        title: m.eventTitle,
        desc: m.eventDesc,
        cta: o.eventCta,
        tag: o.eventTag,
        links: links(EVENT_IDS, (id) => `${EVENT_PATH}#${id}`, EVENT_ICON),
        stage: <PartyStage labels={EVENT_IDS.map((id) => t.event.items[id].label)} />,
        wide: true,
      },
    ];
  }, [t]);
}

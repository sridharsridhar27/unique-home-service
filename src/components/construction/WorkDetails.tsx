"use client";

import { HardHat } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import BookCard from "@/components/services/shared/BookCard";
import IncludedCard from "@/components/services/shared/IncludedCard";
import { BUILD_ICON } from "@/components/services/icons";
import type { BuildId } from "@/lib/site";

/** What's included for the chosen trade + "talk to us" card (WhatsApp / call) */
export default function WorkDetails({ work }: { work: BuildId }) {
  const { t } = useLanguage();
  const bx = t.build;
  const item = bx.items[work];
  return (
    <>
      <IncludedCard Icon={BUILD_ICON[work]} title={t.serviceNames[work]} tagline={item.tagline} includedTitle={bx.includedTitle} points={item.points} />
      <BookCard
        Icon={HardHat}
        text={bx.bookText}
        bookLabel={bx.book}
        message={item.message}
        decor={
          <>
            <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(127_227_255/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(127_227_255/0.07)_1px,transparent_1px)] bg-size-[24px_24px]" />
            <div aria-hidden className="absolute -right-16 -top-16 -z-10 size-56 rounded-full bg-[radial-gradient(closest-side,rgb(255_179_107/0.3),transparent)]" />
          </>
        }
      />
    </>
  );
}

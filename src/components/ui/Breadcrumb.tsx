"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

/**
 * Home › Services › <current page>, used at the top of every service page.
 * Pass `section={false}` for pages that are not under "Services",
 * and `parent` for a page one level deeper (Home › Cleaning services › Water tank cleaning).
 */
export default function Breadcrumb({
  current,
  section = true,
  parent,
  className,
}: {
  current: string;
  section?: boolean;
  parent?: { href: string; label: string };
  className?: string;
}) {
  const { t } = useLanguage();
  const sep = (
    <li aria-hidden>
      <ChevronRight className="size-3.5 opacity-50" />
    </li>
  );
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className={cn("flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]")}>
        <li>
          <Link href="/" className="rounded outline-none transition-colors hover:text-brand-500 focus-visible:ring-2 focus-visible:ring-sage-600/50">
            {t.page.home}
          </Link>
        </li>
        {section && !parent && (
          <>
            {sep}
            <li>{t.page.services}</li>
          </>
        )}
        {parent && (
          <>
            {sep}
            <li>
              <Link href={parent.href} className="rounded outline-none transition-colors hover:text-brand-500 focus-visible:ring-2 focus-visible:ring-sage-600/50">
                {parent.label}
              </Link>
            </li>
          </>
        )}
        {sep}
        <li aria-current="page" className="font-semibold text-brand-500">
          {current}
        </li>
      </ol>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";
import { FOCUS, serviceLinks } from "./config";

/** The seven service categories, two columns on phones, one from md up */
export default function FooterServices() {
  const { t } = useLanguage();
  const f = t.footer;
  return (
    <nav aria-labelledby="footer-services" className="min-w-0">
      <h2 id="footer-services" className="mb-4 text-[12px] font-bold uppercase tracking-[0.18em] text-cream-300 ta:text-[12.5px] ta:tracking-normal">
        {f.services}
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 max-[359px]:grid-cols-1 md:grid-cols-1">
        {serviceLinks(t.menu).map(({ href, label, Icon }) => (
          <li key={href} className="min-w-0">
            <Link
              href={href}
              className={cn(
                "group/l -mx-2 flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 text-[14px] text-cream-100/85 transition-colors hover:bg-white/[0.07] hover:text-white ta:text-[13px]",
                FOCUS
              )}
            >
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-lg bg-cream-300/12 text-cream-300 ring-1 ring-cream-300/15 transition-colors group-hover/l:bg-cream-100 group-hover/l:text-brand-500"
              >
                <Icon className="size-3.5" />
              </span>
              <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { MENU_ICON } from "@/components/services/icons";
import { cn } from "@/lib/utils";
import type { SubLink } from "./config";

type Props = {
  link: SubLink;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
};

/** Desktop dropdown row — fades up with a small stagger when its dropdown opens */
export function DropdownLink({ link, onClick, index, dense = false }: Props & { index: number; dense?: boolean }) {
  const { t } = useLanguage();
  const Icon = MENU_ICON[link.id];
  return (
    <li
      className="translate-y-1 opacity-0 transition-all duration-300 group-hover/nav:translate-y-0 group-hover/nav:opacity-100 group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none"
      style={{ transitionDelay: `${40 + index * 30}ms` }}
    >
      <Link
        href={link.href}
        onClick={(e) => onClick(e, link.href)}
        className={cn(
          "group/sub flex items-center gap-2.5 rounded-xl px-2 text-[13.5px] font-semibold text-ink outline-none transition-colors hover:bg-cream-200/70 focus-visible:bg-cream-200/70 focus-visible:ring-2 focus-visible:ring-sage-600/40 ta:text-[12.5px]",
          dense ? "py-1.5" : "py-2",
        )}
      >
        <span
          className={cn(
            "grid shrink-0 place-items-center rounded-lg bg-cream-200/70 text-brand-500 transition-colors group-hover/sub:bg-brand-500 group-hover/sub:text-cream-100",
            dense ? "size-7" : "size-8",
          )}
        >
          <Icon aria-hidden className={dense ? "size-3.5" : "size-4"} />
        </span>
        <span className="min-w-0 leading-tight">{t.serviceNames[link.id]}</span>
      </Link>
    </li>
  );
}

/** Mobile menu tile (2 per row) */
export function MenuTile({ link, onClick }: Props) {
  const { t } = useLanguage();
  const Icon = MENU_ICON[link.id];
  return (
    <li>
      <Link
        href={link.href}
        onClick={(e) => onClick(e, link.href)}
        className="flex h-full min-h-12 items-center gap-2 rounded-xl bg-white/70 px-2 py-2 text-[12px] font-semibold leading-tight text-ink outline-none ring-1 ring-brand-500/10 focus-visible:ring-2 focus-visible:ring-sage-600/50 active:bg-cream-200 min-[360px]:gap-2.5 min-[360px]:px-3 min-[360px]:text-[13px] ta:text-[11.5px] min-[360px]:ta:text-[12px]"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-cream-200/70 text-brand-500">
          <Icon aria-hidden className="size-3.5" />
        </span>
        <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{t.serviceNames[link.id]}</span>
      </Link>
    </li>
  );
}

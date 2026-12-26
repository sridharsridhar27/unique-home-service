"use client";

import { memo } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { NAV_ITEMS, type NavItem } from "@/lib/site";
import { cn } from "@/lib/utils";
import { GROUPS, SUB_LINKS, isItemActive, itemHref, type NavGroup, type SubLink } from "./config";
import { DropdownLink } from "./ServiceLink";

type Props = {
  pathname: string;
  onHome: boolean;
  onItemClick: (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => void;
  onSubClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
};

/** Hover / keyboard-focus reveal shared by every dropdown */
const PANEL = cn(
  "invisible absolute top-full z-10 translate-y-2 pt-3 opacity-0 transition-all duration-300 ease-out motion-reduce:transition-none",
  "group-hover/nav:visible group-hover/nav:translate-y-0 group-hover/nav:opacity-100",
  "group-focus-within/nav:visible group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100",
);
const CARD = "rounded-[22px] bg-cream-50 p-2 shadow-[0_24px_60px_-20px_rgb(10_31_25/0.45)] ring-1 ring-brand-500/10";

/** Closes an open dropdown after a click (the dropdown is driven by :hover / :focus-within) */
const blurTarget = (e: React.MouseEvent<HTMLElement>) => e.currentTarget.blur();

/** Escape closes the dropdown the keyboard focus is in */
const onKeyDown = (e: React.KeyboardEvent<HTMLLIElement>) => {
  if (e.key === "Escape" && document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

/** Desktop links (≥ 1280px). Memoised: the navbar's scroll state never re-renders these lists. */
function DesktopNav({ pathname, onHome, onItemClick, onSubClick }: Props) {
  const { t } = useLanguage();

  const subClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    blurTarget(e);
    onSubClick(e, href);
  };

  return (
    <ul className="hidden items-center gap-1 xl:flex">
      {NAV_ITEMS.map((item) => {
        const groups = GROUPS[item.id];
        const subs = SUB_LINKS[item.id];
        const hasMenu = Boolean(groups || subs);
        const active = isItemActive(item, pathname);

        return (
          <li key={item.id} className="group/nav relative" onKeyDown={hasMenu ? onKeyDown : undefined}>
            <Link
              href={itemHref(item, onHome)}
              onClick={(e) => onItemClick(e, item)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-4 text-sm font-medium leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sage-600/40 ta:px-3 ta:text-[13px]",
                hasMenu && "pr-3 ta:pr-2",
                active
                  ? "bg-cream-200/80 text-brand-500"
                  : "text-ink-soft hover:bg-cream-200/70 hover:text-brand-500 group-hover/nav:bg-cream-200/70 group-hover/nav:text-brand-500",
              )}
            >
              {t.navShort[item.id]}
              {hasMenu && (
                <ChevronDown
                  aria-hidden
                  className="size-3.5 opacity-60 transition-transform duration-300 group-focus-within/nav:rotate-180 group-hover/nav:rotate-180"
                />
              )}
            </Link>

            {groups && <GroupsPanel groups={groups} onSubClick={subClick} />}
            {subs && <ListPanel links={subs} onSubClick={subClick} />}
          </li>
        );
      })}
    </ul>
  );
}

type PanelProps = { onSubClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void };

/** "Other Services": four titled groups, 2 × 2 */
function GroupsPanel({ groups, onSubClick }: PanelProps & { groups: readonly NavGroup[] }) {
  const { t } = useLanguage();
  return (
    <div className={cn(PANEL, "right-0")}>
      <div className={cn(CARD, "grid w-[600px] grid-cols-2 items-start gap-2")}>
        {groups.map((g) => (
          <div key={g.key} className="rounded-2xl bg-white/60 p-1.5 ring-1 ring-brand-500/5">
            <Link
              href={g.href}
              onClick={blurTarget}
              className="group/head mb-1 flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 outline-none transition-colors hover:bg-cream-200/70 focus-visible:bg-cream-200/70"
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:text-[11.5px] ta:tracking-normal">
                {t.menu[g.key]}
              </span>
              <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-ink-soft group-hover/head:text-brand-500">
                {t.menu.viewAll}
                <ArrowUpRight aria-hidden className="size-3.5" />
              </span>
            </Link>
            <ul className="grid gap-0.5">
              {g.links.map((link, k) => (
                <DropdownLink key={link.id} link={link} index={k} dense onClick={onSubClick} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Cleaning / Technical / Shifting: one list (two columns when long) */
function ListPanel({ links, onSubClick }: PanelProps & { links: readonly SubLink[] }) {
  return (
    <div className={cn(PANEL, "left-1/2 -translate-x-1/2")}>
      <ul className={cn(CARD, "grid gap-0.5", links.length > 6 ? "w-[460px] grid-cols-2" : "w-[260px] grid-cols-1")}>
        {links.map((link, k) => (
          <DropdownLink key={link.id} link={link} index={k} onClick={onSubClick} />
        ))}
      </ul>
    </div>
  );
}

export default memo(DesktopNav);

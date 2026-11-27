import { changelog, LAUNCH_DATE, LAUNCH_PICKS, launchEntry, type ChangelogKind } from "@/content/changelog";
import type { Locale } from "@/lib/i18n";
import { getItems, type RegistryItem } from "@/lib/registry";
import { localizeItem } from "@/lib/registry-i18n";

export type ChangelogRow = {
  id: string;
  kind: ChangelogKind | "launch";
  title?: string;
  body?: string;
  blocks: RegistryItem[];
  /** Blocks behind the "see all" link (launch entry only) */
  more?: number;
};

export type ChangelogDay = { date: string; rows: ChangelogRow[] };

/**
 * Hand-written entries plus every block the registry dates with `meta.addedAt`.
 * A block named by any hand-written entry is not listed again; everything up to LAUNCH_DATE becomes one launch entry.
 */
export function getChangelog(locale: Locale): ChangelogDay[] {
  const items = new Map(getItems().map((item) => [item.name, localizeItem(item, locale)]));
  const pick = (names: string[] = []) => names.map((name) => items.get(name)).filter((item): item is RegistryItem => !!item);

  const days = new Map<string, ChangelogRow[]>();
  const add = (date: string, row: ChangelogRow) => days.set(date, [...(days.get(date) ?? []), row]);

  const covered = new Set<string>();
  changelog.forEach((entry, i) => {
    const blocks = pick(entry.blocks);
    // A "new" entry whose blocks are all missing (Pro registry absent) would announce nothing you can open
    if (entry.kind === "new" && entry.blocks?.length && !blocks.length) return;
    if (entry.kind === "new") blocks.forEach((item) => covered.add(item.name));
    add(entry.date, { id: `${entry.date}-${i}`, kind: entry.kind, title: entry.title[locale], body: entry.body?.[locale], blocks });
  });

  const launched: RegistryItem[] = [];
  const auto = new Map<string, RegistryItem[]>();
  for (const item of items.values()) {
    if (covered.has(item.name)) continue;
    if (item.meta.addedAt <= LAUNCH_DATE) launched.push(item);
    else auto.set(item.meta.addedAt, [...(auto.get(item.meta.addedAt) ?? []), item]);
  }
  for (const [date, blocks] of auto) add(date, { id: `${date}-auto`, kind: "new", blocks });

  if (launched.length) {
    const shown = pick(LAUNCH_PICKS);
    add(LAUNCH_DATE, {
      id: "launch",
      kind: "launch",
      title: launchEntry.title[locale],
      body: launchEntry.body?.[locale],
      blocks: shown,
      more: launched.length - shown.length,
    });
  }

  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, rows]) => ({ date, rows: rows.sort((a, b) => rank(a) - rank(b)) }));
}

// Within a day: titled new blocks first, then the untitled new-block grid, then changes and site news
const order: Record<ChangelogRow["kind"], number> = { launch: 0, breaking: 1, new: 2, improved: 3, fixed: 4, site: 5 };
const rank = (row: ChangelogRow) => order[row.kind] * 2 + (row.kind === "new" && !row.title ? 1 : 0);

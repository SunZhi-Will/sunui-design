import { getItems, type RegistryItem } from "@/lib/registry";
import { seriesOf } from "@/lib/series";

/**
 * 相似區塊：區塊頁底部與型錄詳情視窗的側欄共用。
 * 同系列優先，避免核心元件頁推薦遊戲介面；再看互動方式、分類與別名。
 */
export function relatedItems(item: RegistryItem, count: number): RegistryItem[] {
  return getItems()
    .filter((other) => other.name !== item.name)
    .map((other) => ({
      other,
      score:
        (seriesOf(other) === seriesOf(item) ? 4 : 0) +
        (other.meta.interaction === item.meta.interaction ? 2 : 0) +
        (other.categories ?? []).filter((c) => item.categories?.includes(c)).length +
        (other.meta.usage?.aliases ?? []).filter((a) => item.meta.usage?.aliases?.includes(a)).length * 2,
    }))
    .sort((a, b) => b.score - a.score || a.other.title.localeCompare(b.other.title))
    .slice(0, count)
    .map(({ other }) => other);
}

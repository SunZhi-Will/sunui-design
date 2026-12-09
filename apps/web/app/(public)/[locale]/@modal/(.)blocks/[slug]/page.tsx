import { existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BlockSheetRoute } from "@/components/block-sheet-route";
import { portFetchCommand, portLevel, portPlatformLabels, portPlatforms } from "@/lib/agent/port";
import { orderCatalog } from "@/lib/catalog-order";
import { getI18n } from "@/lib/i18n-server";
import { initLocale } from "@/lib/locale-params";
import { getItem, getItems, installCommand, readRegistryFile } from "@/lib/registry";
import { localizeItem } from "@/lib/registry-i18n";
import { relatedItems } from "@/lib/related";
import { variantIds } from "@/registry/__generated__/variants";

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return getItems().map((item) => ({ slug: item.name }));
}

// 深淺兩套分享圖都在才當縮圖（同 lib/catalog-items.ts），不然淺色主題會破圖
const hasPoster = (name: string) =>
  existsSync(path.join(process.cwd(), "public/og/blocks", `${name}.jpg`)) &&
  existsSync(path.join(process.cwd(), "public/og/blocks-light", `${name}.jpg`));

/** 站內點卡片時攔截 /blocks/<name>，就地展開成面板；直接開網址仍是完整頁面。 */
export default async function BlockSheetPage({ params }: Props) {
  await initLocale(params);
  const item = getItem((await params).slug);
  if (!item) notFound();
  const { locale, m } = await getI18n();
  const localized = localizeItem(item, locale);
  const isPro = item.meta.tier === "pro";

  // 移植指南：免費的選到才從 /r/port 抓；Pro 的含原始碼，只給帶授權碼的取得指令（同區塊頁）
  const source = isPro || !item.files[0] ? undefined : await readRegistryFile(item.files[0]);
  const ports = portPlatforms.map((platform) => ({
    id: platform,
    label: portPlatformLabels[platform],
    level: portLevel(item, platform, source),
    body: (isPro ? m.block.portProBody : m.block.portBody)(portPlatformLabels[platform]),
    ...(isPro ? { command: portFetchCommand(item, platform) } : { url: `/r/port/${platform}/${item.name}.md` }),
  }));

  const related = relatedItems(item, 4).map((other) => {
    const l = localizeItem(other, locale);
    return { name: other.name, title: l.title, tier: other.meta.tier, poster: hasPoster(other.name) };
  });

  // 左右切換的預設順序：型錄「全部」的排序。型錄頁會把篩選後的順序存起來蓋過它（lib/sheet-order.ts）
  const order = orderCatalog(getItems().filter((other) => other.meta.catalog !== "hidden")).map((other) => other.name);

  return (
    // ?style= 在瀏覽器端讀（BlockSheetRoute），useSearchParams 需要 Suspense 邊界才能靜態產生
    <Suspense>
      <BlockSheetRoute
        labels={m.sheet}
        viewportLabels={m.preview}
        getLabels={{
          platform: m.block.agentPlatform,
          copied: m.block.agentCopied,
          copyCommand: m.common.copy,
          portCopy: m.block.portCopy,
          portLoading: m.block.portLoading,
          portRetry: m.block.portRetry,
          portLevels: m.block.portLevels,
          portLevelNotes: m.block.portLevelNotes,
          similar: m.block.similar,
          pro: m.tier.pro,
        }}
        variants={variantIds[item.name] ?? []}
        order={order}
        item={{
          name: item.name,
          title: localized.title,
          description: localized.description,
          tier: item.meta.tier,
          install: isPro ? null : installCommand(item),
          locale,
          ports,
          related,
        }}
      />
    </Suspense>
  );
}

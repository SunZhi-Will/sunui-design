import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BlockSheetRoute } from "@/components/block-sheet-route";
import { getI18n } from "@/lib/i18n-server";
import { initLocale } from "@/lib/locale-params";
import { getItem, getItems, installCommand } from "@/lib/registry";
import { localizeItem } from "@/lib/registry-i18n";
import { variantIds } from "@/registry/__generated__/variants";

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return getItems().map((item) => ({ slug: item.name }));
}

/** 站內點卡片時攔截 /blocks/<name>，就地展開成面板；直接開網址仍是完整頁面。 */
export default async function BlockSheetPage({ params }: Props) {
  await initLocale(params);
  const item = getItem((await params).slug);
  if (!item) notFound();
  const { locale, m } = await getI18n();
  const localized = localizeItem(item, locale);

  return (
    // ?style= 在瀏覽器端讀（BlockSheetRoute），useSearchParams 需要 Suspense 邊界才能靜態產生
    <Suspense>
      <BlockSheetRoute
        labels={m.sheet}
        viewportLabels={m.preview}
        variants={variantIds[item.name] ?? []}
        item={{
          name: item.name,
          title: localized.title,
          description: localized.description,
          tier: item.meta.tier,
          install: item.meta.tier === "free" ? installCommand(item) : null,
          locale,
        }}
      />
    </Suspense>
  );
}

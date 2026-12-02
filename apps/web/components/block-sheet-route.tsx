"use client";

import { useSearchParams } from "next/navigation";

import { BlockSheet, type BlockSheetItem } from "@/components/block-sheet";

type Props = Omit<React.ComponentProps<typeof BlockSheet>, "item"> & {
  item: Omit<BlockSheetItem, "variant">;
  /** 這個區塊認得的單一樣式（效果庫才有） */
  variants: readonly string[];
};

/**
 * 型錄卡片展開的面板：?style= 來自效果庫的單一樣式卡片，在瀏覽器端讀，
 * 攔截路由本身才能靜態產生。不認得的樣式就退回完整 demo。
 */
export function BlockSheetRoute({ item, variants, ...rest }: Props) {
  const style = useSearchParams().get("style");
  const variant = style && variants.includes(style) ? style : undefined;
  return <BlockSheet {...rest} item={{ ...item, variant, title: variant ? `${item.title} · ${variant}` : item.title }} />;
}

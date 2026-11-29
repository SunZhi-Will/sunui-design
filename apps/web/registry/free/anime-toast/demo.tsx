"use client";

import { useState } from "react";

import { useDemoText } from "@/lib/demo-locale";

import { AnimeToast } from "./anime-toast";

const copy = {
  en: { save: "Save loadout", cut: "Cut-in", title: "Loadout saved", description: "Swordsman · slot 2", undo: "Undo", close: "Dismiss" },
  "zh-TW": { save: "儲存配裝", cut: "切入", title: "配裝已儲存", description: "劍士 · 第 2 組", undo: "復原", close: "關閉" },
  "zh-CN": { save: "保存配装", cut: "切入", title: "配装已保存", description: "剑士 · 第 2 组", undo: "撤销", close: "关闭" },
  ja: { save: "装備を保存", cut: "カットイン", title: "装備を保存しました", description: "剣士 · スロット 2", undo: "元に戻す", close: "閉じる" },
};

export default function AnimeToastDemo() {
  const t = useDemoText(copy);
  const [open, setOpen] = useState(false);
  const [variant, setVariant] = useState<"skid" | "cut-in">("skid");
  const show = (v: "skid" | "cut-in") => {
    setVariant(v);
    setOpen(false);
    requestAnimationFrame(() => setOpen(true));
  };
  const btn = "rounded-[12px] border-[3px] border-foreground bg-card px-5 py-2.5 text-[15px] font-extrabold italic outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--sunui-spot,var(--primary))]";
  return (
    // transform makes this box the containing block for the fixed toast region, so the demo keeps the toast inside its frame
    <div className="relative flex min-h-72 w-full max-w-sm items-start justify-center px-2 pt-14 pb-28 [transform:translateZ(0)]">
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => show("skid")} className={btn}>
          {t.save}
        </button>
        <button type="button" onClick={() => show("cut-in")} className={btn}>
          {t.cut}
        </button>
      </div>
      <AnimeToast key={variant} variant={variant} open={open} onOpenChange={setOpen} title={t.title} description={t.description} action={{ label: t.undo, onClick: () => {} }} closeLabel={t.close} />
    </div>
  );
}

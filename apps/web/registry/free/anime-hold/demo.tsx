"use client";

import { useDemoText } from "@/lib/demo-locale";

import { AnimeHold } from "./anime-hold";

const copy = {
  en: { title: "Delete save slot 3?", body: "Level 42 · 61 hours. This cannot be undone.", hold: "Hold to delete", done: "Deleted", hint: "Press and hold to delete", confirmed: "Save slot deleted" },
  "zh-TW": { title: "刪除第 3 格存檔？", body: "等級 42 · 61 小時。刪除後無法復原。", hold: "長按刪除", done: "已刪除", hint: "按住不放以刪除", confirmed: "存檔已刪除" },
  "zh-CN": { title: "删除第 3 格存档？", body: "等级 42 · 61 小时。删除后无法恢复。", hold: "长按删除", done: "已删除", hint: "按住不放以删除", confirmed: "存档已删除" },
  ja: { title: "セーブ 3 を削除しますか？", body: "レベル 42 · 61 時間。元に戻せません。", hold: "長押しで削除", done: "削除しました", hint: "長押しで削除します", confirmed: "セーブを削除しました" },
};

export default function AnimeHoldDemo() {
  const t = useDemoText(copy);
  return (
    <div className="w-full max-w-sm px-2 py-20">
      <h2 className="text-lg font-semibold tracking-tight">{t.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.body}</p>
      <div className="mt-7">
        <AnimeHold doneLabel={t.done} hint={t.hint} confirmedText={t.confirmed}>
          {t.hold}
        </AnimeHold>
      </div>
    </div>
  );
}

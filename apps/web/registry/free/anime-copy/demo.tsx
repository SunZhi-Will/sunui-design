"use client";

import { useDemoText } from "@/lib/demo-locale";

import { AnimeCopy } from "./anime-copy";

const copy = {
  en: { title: "Your invite code", body: "Each friend who joins with it adds a pre-registration reward.", copy: "Copy", copied: "Copied", selected: "Selected" },
  "zh-TW": { title: "你的邀請碼", body: "每位用它加入的朋友，都會再解鎖一份預約獎勵。", copy: "複製", copied: "已複製", selected: "已選取" },
  "zh-CN": { title: "你的邀请码", body: "每位用它加入的朋友，都会再解锁一份预约奖励。", copy: "复制", copied: "已复制", selected: "已选中" },
  ja: { title: "あなたの招待コード", body: "このコードで参加した友だち一人ごとに、事前登録報酬が増えます。", copy: "コピー", copied: "コピー済み", selected: "選択しました" },
};

export default function AnimeCopyDemo() {
  const t = useDemoText(copy);
  return (
    <div className="w-full max-w-sm px-2 py-20">
      <h2 className="text-lg font-semibold tracking-tight">{t.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.body}</p>
      <div className="mt-6">
        <AnimeCopy text="KAZE-7Q2X-SORA" label={t.copy} copiedLabel={t.copied} selectedLabel={t.selected} />
      </div>
    </div>
  );
}

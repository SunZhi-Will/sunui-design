import type { Metadata } from "next";

import { AuraStudy } from "./study";

export const metadata: Metadata = {
  title: "Aura study",
  robots: { index: false },
};

/**
 * Aura Clash UI 對照頁（2026-11-30）：左邊是 SunUI 的 React 版（vendored 原作引擎），右邊是原作 gallery。
 * 只是樣張，不進導覽，不進 registry。規劃：reports/Aura Clash UI 元件深度分析-2026-11-30.md
 */
export default function Page() {
  return <AuraStudy />;
}

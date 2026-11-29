// 錄影舞台（宣傳片用，scripts/reel/director.mjs 錄 aura 系列）：一頁一個控制項，放大置中。
// 只在開發環境開；正式環境 404。用的是公開的 vendored 引擎（registry/lab/aura-clash），沒有 Pro 原始碼。
import { notFound } from "next/navigation";

import { RecAura } from "./stage";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RecAura />;
}

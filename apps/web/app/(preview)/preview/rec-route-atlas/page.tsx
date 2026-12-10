// 錄影舞台（宣傳片用，scripts/reel/director.mjs 錄 route-atlas）：完整元件放大置中，沒有自動示範。
// 只在開發環境開；正式環境 404。import 了 Pro 原始碼，所以這個資料夾不進 git（和 rec-anime-preregister 一樣只放本機）。
import { notFound } from "next/navigation";

import { RecRouteAtlas } from "./stage";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RecRouteAtlas />;
}

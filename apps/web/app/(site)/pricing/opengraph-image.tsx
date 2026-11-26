import { getMessages } from "@/lib/messages";
import { ogContentType, ogSize, pageOg } from "@/lib/og";
import { prices } from "@/lib/site";

// 定價頁的分享圖：價格直接放在 chips 上。
export const alt = "SunUI pricing";
export const size = ogSize;
export const contentType = ogContentType;
export const dynamic = "force-static";

export default function OpengraphImage() {
  const m = getMessages("en");
  return pageOg({
    eyebrow: "Pricing",
    // 分享圖是建置時產生的靜態圖，會一直被分享到買斷停賣之後，所以直接用訂閱的說法
    title: m.pricing.titleSubs,
    description: m.pricing.metaDescriptionSubs,
    chips: [`Pro $${prices.monthly}/mo`, `$${prices.yearly}/yr`, `Team $${prices.teamYearly}/yr`],
  });
}

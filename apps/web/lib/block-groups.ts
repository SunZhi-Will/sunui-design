import type { RegistryItem } from "@/lib/registry";
import { seriesOf } from "@/lib/series";

/**
 * 區塊頁左側清單的分類（2026-12-13，使用者要求「做好分類」）。
 * 依用途分組，不依系列：Core 系列一組就有五十多個，找不到東西。
 * 動效庫、動漫、Aura 是成套的控制項，仍各自一組。
 * 規則照 categories 的優先順序比對，第一個符合的就是它的組；少數比對不準的寫在 overrides。
 * 新增 block 時不用改這裡，categories 寫好就會自己歸組；歸錯再加 override。
 * 組名四種語言在 messages.ts 的 block.groups。
 */

export const blockGroupIds = [
  "pages",
  "hero",
  "marketing",
  "product",
  "checkout",
  "campaign",
  "buttons",
  "forms",
  "navigation",
  "overlay",
  "feedback",
  "data",
  "media",
  "text",
  "theme",
  "motion",
  "anime",
  "aura",
] as const;

export type BlockGroup = (typeof blockGroupIds)[number];

const overrides: Record<string, BlockGroup> = {
  "animated-number": "data",
  "announcement-strip": "marketing",
  "countdown-banner": "campaign",
  "low-stock-indicator": "product",
  "restock-notify": "product",
  "hover-card": "overlay",
  "lightbox": "overlay",
  "content-gate": "overlay",
  "book-3d": "media",
  "cloth-curtain": "media",
  "pixel-fx": "campaign",
  "stamp": "feedback",
  "store-header": "navigation",
  "product-filter-grid": "product",
  "ink-filter-bar": "navigation",
  "ask-to-shop": "product",
  "ask-ai-halo": "forms",
  "voice-note": "media",
  "liquid-glass-recorder": "media",
  "store-help-widget": "overlay",
  "live-activity-wall": "marketing",
  "launch-reel-bento": "marketing",
  "self-building-page": "marketing",
  "live-bento": "marketing",
  "skill-grid": "marketing",
  "dot-globe": "data",
  "scrub-stat-card": "data",
  "morph-chart": "data",
  "count-chart": "data",
  "price-history": "data",
  "tiny-chart": "data",
  "card-dock": "checkout",
  "volume-tiers": "checkout",
  "coupon-wallet": "checkout",
  "coupon-claim-card": "campaign",
  "tier-progress": "campaign",
  "checkin-streak": "campaign",
  "quota-meter": "data",
  "link-preview-card": "media",
  "chapter-seekbar": "media",
  "story-player": "media",
  "compare-slider": "media",
  "spine-shelf": "product",
  "glass-stack": "feedback",
  "glass-widgets": "data",
  "glass-swatch": "forms",
  "glass-actions": "overlay",
  "glass-search": "navigation",
  "playful-stage": "marketing",
  "hoop-upload": "forms",
  "anime-preregister": "anime",
  "typewriter": "text",
  "scroll-timeline": "text",
  "liquid-glass-nav": "navigation",
  "expanding-search": "navigation",
  "sliding-tabs": "navigation",
  "dialog-sheet": "overlay",
  "cookie-consent": "overlay",
  "avatar-stack": "data",
  "glass-player": "media",
  "gift-box-reveal": "campaign",
  "peel-sticker-coupon": "campaign",
  "collection-accordion": "product",
  "catalog-flipbook": "product",
  "gift-guide-fan": "product",
  "shoppable-lookbook": "product",
};

// 依序比對：前面的優先。按鈕排在購物車前面（加入購物車按鈕先是按鈕）
const rules: [BlockGroup, string[]][] = [
  ["pages", ["template"]],
  ["theme", ["dark-mode", "theme"]],
  ["hero", ["hero", "banner"]],
  ["buttons", ["button", "buttons"]],
  ["checkout", ["cart", "checkout", "payment", "order", "post-purchase", "receipt", "shipping", "subscription", "coupon", "upsell", "bundle"]],
  ["campaign", ["campaign", "gamification", "promotion", "seasonal", "launch", "rewards", "loyalty", "referral", "waitlist", "vote", "game-ui"]],
  ["marketing", ["pricing", "testimonials", "social-proof", "faq", "logos", "marquee", "newsletter", "demo", "presentation"]],
  ["product", ["product", "lookbook", "specs", "wishlist", "inventory", "catalog"]],
  ["forms", ["form", "forms", "input", "inputs", "upload", "toggles"]],
  ["overlay", ["overlay", "dialog", "drawer", "popover"]],
  ["navigation", ["navigation", "menu", "header", "tabs", "search", "filter", "command", "listing"]],
  ["feedback", ["feedback", "notification", "status", "loading", "progress", "feed"]],
  ["data", ["chart", "data", "data-display", "dashboard", "map", "widget", "billing", "usage", "account", "calendar", "diagram", "badge", "avatar"]],
  ["media", ["media", "gallery", "carousel", "canvas"]],
  ["text", ["typography", "scroll", "storytelling", "text", "cjk", "content", "editorial"]],
  ["product", ["commerce"]],
  ["marketing", ["marketing", "landing", "showcase", "section", "illustration"]],
];

export function blockGroupOf(item: Pick<RegistryItem, "name" | "categories" | "meta">): BlockGroup {
  const series = seriesOf(item);
  if (series === "motion" || series === "anime" || series === "aura") return series;
  const override = overrides[item.name];
  if (override) return override;
  const cats = new Set(item.categories ?? []);
  for (const [group, keys] of rules) if (keys.some((key) => cats.has(key))) return group;
  return "marketing";
}

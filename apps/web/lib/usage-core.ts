// 區塊與搜尋統計的白名單與字串過濾。不 import 任何東西，測試可以直接載入。

/** 區塊頁的使用行為（/admin/blocks）。view：完整說明頁；sheet：型錄裡打開的預覽面板；其餘是複製。 */
export const BLOCK_ACTIONS = ["view", "sheet", "copy", "prompt", "port"] as const;
export type BlockAction = (typeof BLOCK_ACTIONS)[number];

export function isBlockAction(value: unknown): value is BlockAction {
  return typeof value === "string" && (BLOCK_ACTIONS as readonly string[]).includes(value);
}

/**
 * 搜尋字串正規化後才存：小寫、空白收成一格、最多 40 字。
 * 看起來像 email、網址或一長串數字的不存（使用者可能貼錯東西進來）。
 */
export function normalizeQuery(raw: unknown) {
  if (typeof raw !== "string") return null;
  const q = raw.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 40).trim();
  if (q.length < 2 || /@|https?:|www\.|\d{6,}/.test(q)) return null;
  return q;
}

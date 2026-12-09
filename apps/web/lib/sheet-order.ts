/**
 * 詳情視窗左右切換的順序：型錄每次篩選後把畫面上的順序存進 sessionStorage，
 * 面板照它走，跟使用者眼前的卡片一致。沒有存過（例如從首頁精選點開）就用伺服器給的型錄預設順序。
 * 每一筆是 "<name>" 或 "<name>?style=<variant>"（效果庫拆開的單一樣式）。
 */
const KEY = "sunui:sheet-order";

export function sheetKey(name: string, variant?: string) {
  return variant ? `${name}?style=${encodeURIComponent(variant)}` : name;
}

export function writeSheetOrder(keys: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(keys));
  } catch {
    // 無痕模式或儲存空間被擋：面板退回預設順序
  }
}

export function readSheetOrder(): string[] | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : null;
    return Array.isArray(list) && list.every((k) => typeof k === "string") ? list : null;
  } catch {
    return null;
  }
}

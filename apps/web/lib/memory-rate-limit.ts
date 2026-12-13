// 程序記憶體版的滑動視窗限流（沒有 Redis，或 Redis 失敗時的退路）。
//
// 2026-12-11：原本各處各自寫 `Map<IP, number[]>`，key 只增不刪。Cloud Run 上 7 小時就有兩千多個不同 IP
// （大多是爬蟲），Map 會隨執行時間一直長大。這裡統一在寫入時順便清掉視窗外的 key，並設硬上限。

/** Map 超過這個數量時，掃一次刪掉已經過期的 key。 */
const SWEEP_AT = 2_000;
/** 掃完仍超過這個數量（短時間內真的有這麼多不同 key），從最舊的開始刪。 */
const MAX_KEYS = 10_000;

/**
 * 記一次 `key` 的請求，回傳視窗內（含這次）的次數。
 * 呼叫端用回傳值和自己的上限比較。
 */
export function hitSlidingWindow(map: Map<string, number[]>, key: string, windowMs: number, now = Date.now()): number {
  const recent = (map.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  // 先刪再設，讓 Map 的插入順序等於「最後一次出現」的順序，硬上限才會刪到最久沒出現的 key
  map.delete(key);
  map.set(key, recent);
  if (map.size > SWEEP_AT) sweep(map, (times) => times.length === 0 || now - times[times.length - 1]! >= windowMs);
  return recent.length;
}

/**
 * 刪掉 `isStale` 為真的 key；仍超過硬上限時再從最舊的刪起。
 * 也給其他形狀的 Map（快取、每日 IP 集合）使用。
 */
export function sweep<V>(map: Map<string, V>, isStale: (value: V) => boolean, maxKeys = MAX_KEYS): void {
  for (const [key, value] of map) {
    if (isStale(value)) map.delete(key);
  }
  if (map.size <= maxKeys) return;
  let over = map.size - maxKeys;
  for (const key of map.keys()) {
    if (over-- <= 0) break;
    map.delete(key);
  }
}

/** Map 太大時才掃（避免每次請求都整個走過一遍）。 */
export function sweepIfLarge<V>(map: Map<string, V>, isStale: (value: V) => boolean): void {
  if (map.size > SWEEP_AT) sweep(map, isStale);
}

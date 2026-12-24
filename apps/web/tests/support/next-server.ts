// next/server 的 after() 替身：先收著，測試呼叫 flushAfter() 時才執行（正式環境是回應送出後才跑）。
const queue: (() => unknown)[] = [];

export function after(task: () => unknown) {
  queue.push(task);
}

export async function flushAfter() {
  while (queue.length) await queue.shift()!();
}

/** 模擬回應送出後程序就被關掉：排隊中的工作全部不見 */
export function dropAfter() {
  queue.length = 0;
}

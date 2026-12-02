"use client";

import { useEffect, useSyncExternalStore } from "react";

import { USER_HINT_COOKIE } from "@/lib/user-session";

// 公開頁面是靜態快取的，伺服器不知道誰登入了：登入狀態改由瀏覽器讀提示 cookie（lib/user-session.ts）。
// 伺服器端與第一次繪製一律當作沒登入，掛載後才換成登入的樣子，避免 hydration 不一致。

function readHint(): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${USER_HINT_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]!) : null;
}

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 登入的人回傳信箱首字，沒登入（或還沒掛載）回傳 null。 */
export function useSignedInInitial(): string | null {
  return useSyncExternalStore(subscribe, readHint, () => null);
}

/** 只有登入的人才渲染 children（收藏同步這類只該對登入者執行的元件）。 */
export function SignedInOnly({ children }: { children: React.ReactNode }) {
  return useSignedInInitial() ? <>{children}</> : null;
}

/**
 * 帳號、結帳這些動態頁面知道真正的登入狀態：提示 cookie 和它不一致時（例如這個功能上線前就登入的人）
 * 在瀏覽器端補寫或清掉，之後的公開頁面才會顯示正確。
 */
export function SignedInHint({ initial }: { initial: string | null }) {
  useEffect(() => {
    const current = readHint();
    if (initial && current !== initial) {
      document.cookie = `${USER_HINT_COOKIE}=${encodeURIComponent(initial)}; path=/; max-age=${30 * 24 * 60 * 60}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    } else if (!initial && current) {
      document.cookie = `${USER_HINT_COOKIE}=; path=/; max-age=0; samesite=lax`;
    } else {
      return;
    }
    for (const listener of listeners) listener();
  }, [initial]);
  return null;
}

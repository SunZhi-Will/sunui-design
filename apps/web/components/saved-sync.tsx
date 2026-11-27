"use client";

import { useEffect } from "react";

import { pushSaved, syncSaved } from "@/app/(site)/login/actions";
import { readSaved, replaceSaved, subscribeSaved } from "@/lib/saved";

/**
 * 登入的人才會掛上：載入時把這個瀏覽器的收藏和帳號上的合併，之後每次收藏變動（停 800ms）就整份存回帳號。
 * 收藏仍然以 localStorage 為主，帳號只是備份與跨裝置同步，所以沒網路時照常能用。
 */
export function SavedSync() {
  useEffect(() => {
    let alive = true;
    let ready = false;
    let timer: number | undefined;
    syncSaved(readSaved()).then((merged) => {
      if (!alive) return;
      if (merged && merged.join() !== readSaved().join()) replaceSaved(merged);
      ready = true;
    });
    const unsubscribe = subscribeSaved(() => {
      if (!ready) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void pushSaved(readSaved()), 800);
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);
  return null;
}

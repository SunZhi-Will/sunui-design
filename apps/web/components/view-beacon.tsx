"use client";

import { useEffect, useRef } from "react";

import { sendTrack, type TrackEvent } from "@/lib/track-client";

/** 頁面真的顯示時回報一次瀏覽（/admin 漏斗與區塊表現用）。只送事件名稱與 block 名，不送任何識別資料，也沒有 cookie。 */
export function ViewBeacon(props: { event: "pricing_view" } | { event: "block_view"; block: string }) {
  const sent = useRef(false);
  const key = props.event === "block_view" ? props.block : props.event;
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const payload: TrackEvent = props.event === "block_view" ? { event: "block", action: "view", block: props.block } : { event: "pricing_view" };
    sendTrack(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

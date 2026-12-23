"use client";

import { useActionState } from "react";

import { setSuspended, type SuspendState } from "./actions";

/** 停權與恢復共用一顆：列表刷新後元件還在，Polar 取消失敗的提醒才不會消失。 */
export function SuspendButton({ licenseId, label, suspended, billingSeat }: { licenseId: string; label: string; suspended: boolean; billingSeat: boolean }) {
  const [state, action, pending] = useActionState<SuspendState, FormData>(setSuspended, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (suspended) {
          if (!confirm(`恢復 ${label}？會立刻可以再安裝。自動續扣維持關閉。`)) e.preventDefault();
          return;
        }
        const reason = prompt(
          `停權 ${label}：立刻不能再安裝，也不會寄新的授權碼。${billingSeat ? "整個 Team 的自動續扣會一起關閉，其他席位用到期滿。" : "有自動續扣的會一起關閉。"}\n\n請填原因（只有後台看得到，例如外流的網址）：`,
        )?.trim();
        const field = e.currentTarget.elements.namedItem("reason");
        if (!reason || !(field instanceof HTMLInputElement)) e.preventDefault();
        else field.value = reason;
      }}
    >
      <input type="hidden" name="licenseId" value={licenseId} />
      <input type="hidden" name="intent" value={suspended ? "restore" : "suspend"} />
      <input type="hidden" name="reason" />
      <button
        type="submit"
        disabled={pending}
        className={`h-7 rounded-md border border-line px-2.5 text-xs whitespace-nowrap transition-colors hover:bg-muted disabled:opacity-50 ${suspended ? "" : "text-destructive"}`}
      >
        {pending ? "處理中…" : suspended ? "恢復" : "停權"}
      </button>
      {(state.error ?? state.warning) && (
        <p role="alert" className="mt-1 max-w-56 text-xs text-destructive">
          {state.error ?? state.warning}
        </p>
      )}
    </form>
  );
}

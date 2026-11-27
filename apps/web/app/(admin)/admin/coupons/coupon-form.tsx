"use client";

import { useActionState } from "react";

import { addCoupon, type CouponFormState } from "./actions";

const FIELD = "h-9 w-full rounded-md border border-line bg-transparent px-2.5 text-sm outline-none focus:border-fg";

export function CouponForm({ plans }: { plans: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<CouponFormState, FormData>(addCoupon, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1.5 text-xs">
        <span className="text-[var(--faint)]">優惠碼</span>
        <input name="code" required maxLength={32} placeholder="LAUNCH10" className={`${FIELD} font-mono uppercase`} />
      </label>
      <div className="grid grid-cols-[1fr_7rem] gap-2">
        <label className="space-y-1.5 text-xs">
          <span className="text-[var(--faint)]">折扣</span>
          <input name="value" type="number" required min={1} placeholder="10" className={FIELD} />
        </label>
        <label className="space-y-1.5 text-xs">
          <span className="text-[var(--faint)]">單位</span>
          <select name="kind" className={FIELD}>
            <option value="percent">% 折扣</option>
            <option value="amount">折抵 NT$</option>
          </select>
        </label>
      </div>
      <label className="space-y-1.5 text-xs">
        <span className="text-[var(--faint)]">可用次數（0 = 不限）</span>
        <input name="maxUses" type="number" min={0} defaultValue={0} className={FIELD} />
      </label>
      <label className="space-y-1.5 text-xs">
        <span className="text-[var(--faint)]">到期日（台北時間當天結束，空白 = 不過期）</span>
        <input name="expiresAt" type="date" className={FIELD} />
      </label>
      <fieldset className="space-y-1.5 text-xs sm:col-span-2">
        <legend className="text-[var(--faint)]">適用方案（都不勾 = 所有一次付清的方案；訂閱不能用優惠碼）</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
          {plans.map((p) => (
            <label key={p.id} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="plans" value={p.id} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="space-y-1.5 text-xs sm:col-span-2">
        <span className="text-[var(--faint)]">備註（只有後台看得到）</span>
        <input name="note" maxLength={200} placeholder="例如：Product Hunt 上線當天" className={FIELD} />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className="h-9 rounded-md bg-fg px-4 text-sm font-medium text-bg disabled:opacity-50">
          {pending ? "建立中…" : "建立優惠碼"}
        </button>
        {state.error && <span className="text-sm text-[var(--bad)]">{state.error}</span>}
        {state.created && <span className="text-sm text-[var(--ok)]">已建立 {state.created}</span>}
      </div>
    </form>
  );
}

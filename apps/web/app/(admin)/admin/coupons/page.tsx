import type { Metadata } from "next";

import { formatDate, requireAdmin } from "@/lib/admin";
import { isTestOrder } from "@/lib/admin-data";
import { couponEligiblePlan, listCoupons, MIN_TOTAL_TWD, type Coupon } from "@/lib/coupons";
import { listAllOrders, sumByCurrency, type Order } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import { pricesTwd, type Plan } from "@/lib/site";

import { DataTable, Notice, PageHeader, Section, setupItems, SetupRequired, StatusDot } from "../ui";
import { toggleCoupon } from "./actions";
import { CouponForm } from "./coupon-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "優惠碼" };

const PLAN_LABEL: Record<Plan, string> = { founding: "Founding", pro: "Pro", team: "Team", monthly: "月訂", yearly: "年訂", teamYearly: "Team 年訂", proUpdate: "Pro 更新續購", teamUpdate: "Team 更新續購" };
const ELIGIBLE = (Object.keys(pricesTwd) as Plan[]).filter(couponEligiblePlan);

function status(c: Coupon): { label: string; tone: "ok" | "warn" | "bad" | "idle" } {
  if (!c.active) return { label: "已停用", tone: "idle" };
  if (c.expiresAt && Date.parse(c.expiresAt) <= Date.now()) return { label: "已過期", tone: "warn" };
  if (c.maxUses > 0 && c.used >= c.maxUses) return { label: "已用完", tone: "warn" };
  return { label: "可使用", tone: "ok" };
}

export default async function AdminCoupons() {
  await requireAdmin();
  const header = (
    <PageHeader
      title="優惠碼"
      description={`買家在結帳頁輸入。只折新台幣、只給一次付清的方案；折完至少付 NT$${MIN_TOTAL_TWD}。付款成功才算一次使用。`}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才能建立優惠碼" description="優惠碼存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }
  const [coupons, orders] = await Promise.all([listCoupons().catch(() => null), listAllOrders().catch(() => null)]);
  // 每個碼帶來的付款訂單（測試訂單不算）
  const byCode = new Map<string, Order[]>();
  for (const o of orders ?? []) if (o.coupon && !isTestOrder(o) && o.status === "paid") byCode.set(o.coupon, [...(byCode.get(o.coupon) ?? []), o]);

  return (
    <>
      {header}
      {coupons === null && <Notice tone="bad">讀取優惠碼失敗，稍後重新整理。</Notice>}
      <div className="grid gap-4">
        <Section title="建立優惠碼">
          <CouponForm plans={ELIGIBLE.map((id) => ({ id, label: PLAN_LABEL[id] }))} />
        </Section>
        <Section title="全部優惠碼" flush>
          <DataTable
            columns={[
              { label: "優惠碼" },
              { label: "折扣" },
              { label: "方案", hideOnMobile: true },
              { label: "使用", num: true },
              { label: "營收", num: true, hideOnMobile: true },
              { label: "折抵", num: true, hideOnMobile: true },
              { label: "到期", hideOnMobile: true },
              { label: "狀態" },
              { label: "" },
            ]}
            empty={{ title: "還沒有優惠碼", description: "在上面建立第一組。" }}
            rows={(coupons ?? []).map((c) => {
              const s = status(c);
              const list = byCode.get(c.code) ?? [];
              const discount = list.reduce((total, o) => total + (o.discountTwd ?? 0), 0);
              return [
                <span key="code" className="font-mono text-sm" title={c.note}>
                  {c.code}
                  {c.note && <span className="block font-sans text-xs text-[var(--faint)]">{c.note}</span>}
                </span>,
                c.kind === "percent" ? `${c.value}% off` : `折 NT$${c.value.toLocaleString("en-US")}`,
                c.plans.length ? c.plans.map((p) => PLAN_LABEL[p]).join("、") : "所有一次付清",
                c.maxUses ? `${c.used} / ${c.maxUses}` : `${c.used}`,
                orders ? `NT$${sumByCurrency(list).twd.toLocaleString("en-US")}` : "–",
                orders ? `NT$${discount.toLocaleString("en-US")}` : "–",
                c.expiresAt ? formatDate(c.expiresAt) : "不過期",
                <StatusDot key="s" tone={s.tone}>
                  {s.label}
                </StatusDot>,
                <form key="t" action={toggleCoupon}>
                  <input type="hidden" name="code" value={c.code} />
                  <input type="hidden" name="active" value={c.active ? "0" : "1"} />
                  <button type="submit" className="rounded-md border border-line px-2.5 py-1 text-xs hover:bg-muted">
                    {c.active ? "停用" : "啟用"}
                  </button>
                </form>,
              ];
            })}
          />
        </Section>
      </div>
    </>
  );
}

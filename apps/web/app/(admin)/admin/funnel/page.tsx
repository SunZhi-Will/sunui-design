import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { isTestOrder, ownerEmails } from "@/lib/admin-data";
import { eventStats } from "@/lib/events";
import { listAllOrders, type Order } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import type { Plan } from "@/lib/site";

import { DailyChart } from "../daily-chart";
import { BarList, DataTable, Funnel, KpiGrid, Notice, PageHeader, parseRange, pct, PLAN_LABEL, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "購買漏斗" };

const CLICK = "checkout_click:";
/** 結帳頁分步從這天起才有。 */
const STEPS_SINCE = "2026-12-10";
const STEP_LABEL = {
  view: "看到結帳頁",
  bounce: "10 秒內沒動就離開",
  signed: "已登入，email 自動帶入",
  email: "點了 email 欄",
  google: "按了 Google 繼續",
  coupon: "點了優惠碼欄",
  submit: "按了前往付款",
} as const;
type Step = keyof typeof STEP_LABEL;
const STEPS = Object.keys(STEP_LABEL) as Step[];

export default async function AdminFunnel({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="購買漏斗"
      description={`近 ${days} 天，日期為 UTC。從看定價頁到付款成功，每一步掉了多少人。測試與站長自己的結帳不算。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/funnel" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有漏斗資料" description="定價頁瀏覽、結帳點擊與訂單都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const [events, orderList] = await Promise.all([eventStats(days).catch(() => null), listAllOrders().catch(() => null)]);
  const owners = ownerEmails();
  const orders: Order[] = (orderList ?? []).filter((o) => !isTestOrder(o, owners));
  const since = Date.now() - days * 86_400_000;
  const created = orders.filter((o) => Date.parse(o.createdAt) >= since);
  const paid = orders.filter((o) => o.status === "paid" && o.paidAt && Date.parse(o.paidAt) >= since);

  const views = events?.funnel.pricingViews;
  const clicks = events?.funnel.checkoutClicks;

  // 依方案拆：點結帳（本站計數）、建立訂單、付款成功
  const byPlan = new Map<string, { clicks: number; created: number; paid: number }>();
  const row = (plan: string) => byPlan.get(plan) ?? { clicks: 0, created: 0, paid: 0 };
  for (const [field, n] of Object.entries(events?.funnel.byField ?? {})) {
    if (!field.startsWith(CLICK)) continue;
    const plan = field.slice(CLICK.length);
    byPlan.set(plan, { ...row(plan), clicks: row(plan).clicks + n });
  }
  for (const o of created) byPlan.set(o.plan, { ...row(o.plan), created: row(o.plan).created + 1 });
  for (const o of paid) byPlan.set(o.plan, { ...row(o.plan), paid: row(o.plan).paid + 1 });
  const planRows = [...byPlan.entries()].sort((a, b) => b[1].clicks - a[1].clicks || b[1].paid - a[1].paid);

  // 每日：定價頁瀏覽與點結帳
  const daily = [...(events?.funnel.byDay ?? [])].reverse();
  const viewSeries = daily.map((d) => ({ day: d.day, value: d.values.pricing_view ?? 0 }));
  const clickSeries = daily.map((d) => ({
    day: d.day,
    value: Object.entries(d.values)
      .filter(([k]) => k.startsWith(CLICK))
      .reduce((s, [, n]) => s + n, 0),
  }));

  // 結帳頁分步：`checkout_<step>:<plan>`
  const steps = Object.fromEntries(STEPS.map((s) => [s, 0])) as Record<Step, number>;
  const stepsByPlan = new Map<string, Record<Step, number>>();
  for (const [field, n] of Object.entries(events?.funnel.byField ?? {})) {
    const m = /^checkout_([a-z]+):(.+)$/.exec(field);
    if (!m || !(STEPS as string[]).includes(m[1])) continue;
    const step = m[1] as Step;
    steps[step] += n;
    const row = stepsByPlan.get(m[2]) ?? (Object.fromEntries(STEPS.map((s) => [s, 0])) as Record<Step, number>);
    row[step] += n;
    stepsByPlan.set(m[2], row);
  }
  // 「有開始填」：點 email、按 Google、或已登入（email 已帶入）。同一次進頁可能同時有兩種，所以是上限估計
  const engaged = Math.min(steps.view, steps.email + steps.google + steps.signed);
  // 跟分步比較的訂單只算分步開始記錄之後建立的，不然比例會超過 100%
  const createdSinceSteps = created.filter((o) => o.createdAt >= STEPS_SINCE).length;

  const errors = [!events && "讀不到漏斗計數", !orderList && "讀不到訂單"].filter(Boolean);

  return (
    <>
      {header}
      {errors.length > 0 && <Notice tone="bad">{errors.join("；")}</Notice>}

      <KpiGrid>
        <StatTile label="定價頁瀏覽" value={views ?? "–"} trend={viewSeries.map((d) => d.value)} />
        <StatTile label="點結帳" value={clicks ?? "–"} hint={views !== undefined && clicks !== undefined ? `瀏覽後點結帳 ${pct(clicks, views)}` : undefined} />
        <StatTile label="前往付款" value={orderList ? created.length : "–"} hint={clicks !== undefined ? `點結帳後填完 email ${pct(created.length, clicks)}` : undefined} />
        <StatTile label="付款成功" value={orderList ? paid.length : "–"} hint={views ? `整體轉換 ${pct(paid.length, views)}` : undefined} />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Section className="lg:col-span-2" title="每日" description="滑過長條看單日數字。">
          <DailyChart
            series={[
              { key: "views", label: "定價頁瀏覽", values: viewSeries },
              { key: "clicks", label: "點結帳", values: clickSeries },
            ]}
          />
        </Section>

        <Section title="漏斗" description="全部由本站計數">
          <Funnel
            steps={[
              { label: "定價頁瀏覽", value: views, source: "本站" },
              { label: "點結帳", value: clicks, source: "本站" },
              { label: "填完 email 前往付款", value: orderList ? created.length : undefined, source: "結帳頁" },
              { label: "付款成功", value: orderList ? paid.length : undefined, source: "金流通知" },
            ]}
          />
        </Section>
      </div>

      <Section
        className="mt-4"
        title="結帳頁裡發生什麼事"
        description={`點了結帳之後，在結帳頁每一步還剩多少人。${STEPS_SINCE} 起才有資料；按付款之後的「前往付款」是實際建立的訂單。`}
      >
        {steps.view === 0 ? (
          <Notice>還沒有資料。部署後，有人打開結帳頁就會出現。</Notice>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Funnel
              steps={[
                { label: "看到結帳頁", value: steps.view, source: "本站" },
                { label: "開始填（email、Google 或已登入）", value: engaged, source: "本站" },
                { label: "按了前往付款", value: steps.submit, source: "本站" },
                { label: "建立訂單，前往付款頁", value: orderList ? createdSinceSteps : undefined, source: "結帳頁" },
              ]}
            />
            <BarList
              items={STEPS.filter((s) => s !== "view").map((s) => ({ label: STEP_LABEL[s], value: steps[s], extra: pct(steps[s], steps.view) }))}
            />
          </div>
        )}
      </Section>

      <Section className="mt-4" title="結帳頁各方案" description="每個方案的結帳頁，各步驟的次數。" flush>
        <DataTable
          columns={[{ label: "方案" }, ...STEPS.map((s) => ({ label: STEP_LABEL[s].replace(/，.*$/, ""), num: true, hideOnMobile: s === "signed" || s === "coupon" }))]}
          rows={[...stepsByPlan.entries()]
            .sort((a, b) => b[1].view - a[1].view)
            .map(([plan, r]) => [PLAN_LABEL[plan as Plan] ?? plan, ...STEPS.map((s) => r[s])])}
          empty={{ title: "還沒有結帳頁資料", description: `${STEPS_SINCE} 起記錄。`, icon: "funnel" }}
        />
      </Section>

      <Section className="mt-4" title="各方案" description="點結帳後有多少人真的付款，看哪個方案卡在結帳頁。" flush>
        <DataTable
          columns={[
            { label: "方案" },
            { label: "點結帳", num: true },
            { label: "前往付款", num: true },
            { label: "付款成功", num: true },
            { label: "點擊到付款", num: true, hideOnMobile: true },
          ]}
          rows={planRows.map(([plan, r]) => [PLAN_LABEL[plan as Plan] ?? plan, r.clicks, r.created, r.paid, r.clicks ? pct(r.paid, r.clicks) : "–"])}
          empty={{ title: "還沒有結帳紀錄", description: "有人在定價頁點購買後就會出現。", icon: "funnel" }}
        />
      </Section>
    </>
  );
}

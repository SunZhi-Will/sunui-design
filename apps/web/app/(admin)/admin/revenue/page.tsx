import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { customerNames, isTestOrder, ownerEmails } from "@/lib/admin-data";
import { SOURCE_LABEL, type Source } from "@/lib/attribution";
import { listAllOrders, sumByCurrency, type Order } from "@/lib/orders";
import { lastDays, redisEnabled } from "@/lib/redis";
import type { Plan } from "@/lib/site";

import { DailyChart } from "../daily-chart";
import { BarList, Customer, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, PLAN_LABEL, RangeTabs, Section, setupItems, SetupRequired, StatTile, StatusDot } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "營收分析" };

const DAY = 86_400_000;

function money(n: { twd: number; usd: number }) {
  if (!n.twd && !n.usd) return "–";
  return [n.twd ? `NT$${n.twd.toLocaleString("en-US")}` : "", n.usd ? `US$${n.usd.toLocaleString("en-US")}` : ""].filter(Boolean).join(" + ");
}

/** 一筆付款屬於哪一類：新客戶自己結帳、既有客戶續購續訂、系統自動續扣。 */
type Kind = "new" | "renewal" | "recurring";
const KIND_LABEL: Record<Kind, string> = { new: "新購買", renewal: "續購、續訂（客戶自己結帳）", recurring: "自動續扣" };
function kindOf(o: Order): Kind {
  if (o.recurring) return "recurring";
  if (o.renewal || o.target || o.plan === "proUpdate" || o.plan === "teamUpdate") return "renewal";
  return "new";
}

/** 第一次造訪到付款隔了幾天，分組。 */
const LAG_BUCKETS: { label: string; max: number }[] = [
  { label: "當天", max: 0 },
  { label: "1 到 3 天", max: 3 },
  { label: "4 到 7 天", max: 7 },
  { label: "8 到 30 天", max: 30 },
  { label: "超過 30 天", max: Infinity },
];

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function ago(iso: string, now: number) {
  const d = Math.floor((now - Date.parse(iso)) / DAY);
  if (d <= 0) {
    const h = Math.floor((now - Date.parse(iso)) / 3_600_000);
    return h <= 0 ? "剛剛" : `${h} 小時前`;
  }
  return `${d} 天前`;
}

export default async function AdminRevenue({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="營收分析"
      description={`近 ${days} 天，與前 ${days} 天比較，日期為 UTC。新台幣與美金分開列，不換算；金額已扣優惠碼，未扣金流手續費。測試與站長自己的單不算。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/revenue" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有營收資料" description="訂單存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const orderList = await listAllOrders().catch(() => null);
  if (!orderList) {
    return (
      <>
        {header}
        <Notice tone="bad">讀不到 Redis 的訂單資料。</Notice>
      </>
    );
  }

  const owners = ownerEmails();
  const orders = orderList.filter((o) => !isTestOrder(o, owners));
  const now = Date.now();
  const since = now - days * DAY;
  const prevSince = now - days * 2 * DAY;
  const paidAt = (o: Order) => (o.paidAt ? Date.parse(o.paidAt) : NaN);

  // 付過款的（含之後退款的），依付款時間分本期與前期
  const everPaid = orders.filter((o) => o.paidAt && (o.status === "paid" || o.status === "refunded"));
  const period = everPaid.filter((o) => paidAt(o) >= since);
  const prev = everPaid.filter((o) => paidAt(o) >= prevSince && paidAt(o) < since);
  const kept = period.filter((o) => o.status === "paid");
  const keptPrev = prev.filter((o) => o.status === "paid");
  const refunded = period.filter((o) => o.status === "refunded");
  const revenue = sumByCurrency(kept);
  const revenuePrev = sumByCurrency(keptPrev);

  // 客單價：新台幣、非自動續扣
  const twdOrders = kept.filter((o) => o.provider !== "polar" && !o.recurring);
  const aov = twdOrders.length ? Math.round(twdOrders.reduce((s, o) => s + o.amountTwd, 0) / twdOrders.length) : null;

  // 每日（由舊到新）
  const dayKeys = [...lastDays(days)].reverse();
  const perDay = new Map(dayKeys.map((d) => [d, { twd: 0, usd: 0, count: 0 }]));
  for (const o of kept) {
    const row = perDay.get(o.paidAt!.slice(0, 10));
    if (!row) continue;
    row.count += 1;
    if (o.provider === "polar") row.usd += o.amountUsd ?? 0;
    else row.twd += o.amountTwd;
  }
  const series = (k: "twd" | "usd" | "count") => dayKeys.map((day) => ({ day, value: perDay.get(day)![k] }));

  // 營收結構
  const byKind = new Map<Kind, Order[]>();
  for (const o of kept) byKind.set(kindOf(o), [...(byKind.get(kindOf(o)) ?? []), o]);

  // 依方案
  const byPlan = new Map<Plan, Order[]>();
  for (const o of kept) byPlan.set(o.plan, [...(byPlan.get(o.plan) ?? []), o]);

  // 依第一次來源與活動（只算新購買，續扣不是宣傳帶來的）
  const fresh = kept.filter((o) => kindOf(o) === "new");
  const bySource = new Map<string, Order[]>();
  for (const o of fresh) {
    const key = o.source ?? "unknown";
    bySource.set(key, [...(bySource.get(key) ?? []), o]);
  }
  const byCampaign = new Map<string, Order[]>();
  for (const o of fresh) if (o.campaign) byCampaign.set(o.campaign, [...(byCampaign.get(o.campaign) ?? []), o]);

  // 第一次造訪到付款
  const lags = fresh.flatMap((o) => (o.firstSeen ? [Math.max(0, Math.floor((paidAt(o) - Date.parse(`${o.firstSeen}T00:00:00Z`)) / DAY))] : []));
  const lagBuckets = LAG_BUCKETS.map((b, i) => ({
    label: b.label,
    value: lags.filter((d) => d <= b.max && (i === 0 || d > LAG_BUCKETS[i - 1].max)).length,
  }));
  const lagMedian = median(lags);

  // 優惠碼
  const withCoupon = kept.filter((o) => o.coupon);
  const discount = withCoupon.reduce((s, o) => s + (o.discountTwd ?? 0), 0);
  const byCoupon = new Map<string, Order[]>();
  for (const o of withCoupon) byCoupon.set(o.coupon!, [...(byCoupon.get(o.coupon!) ?? []), o]);

  // 回購：所有時間裡付款超過一筆的客戶
  const byEmail = new Map<string, Order[]>();
  for (const o of everPaid.filter((o) => o.status === "paid")) {
    const email = o.email.trim().toLowerCase();
    byEmail.set(email, [...(byEmail.get(email) ?? []), o]);
  }
  const customers = byEmail.size;
  const repeat = [...byEmail.values()].filter((list) => list.length > 1).length;

  // 沒完成的結帳：本期建立、還是 pending 或 failed，且同一個 email 之後沒有付款成功
  const paidEmails = new Map<string, number>();
  for (const o of everPaid) {
    const email = o.email.trim().toLowerCase();
    paidEmails.set(email, Math.max(paidEmails.get(email) ?? 0, paidAt(o)));
  }
  const abandoned = orders
    .filter((o) => (o.status === "pending" || o.status === "failed") && Date.parse(o.createdAt) >= since && !o.recurring)
    .filter((o) => (paidEmails.get(o.email.trim().toLowerCase()) ?? 0) < Date.parse(o.createdAt))
    // 同一個 email 只留最新一筆
    .filter((o, i, list) => list.findIndex((x) => x.email.trim().toLowerCase() === o.email.trim().toLowerCase()) === i);
  const abandonedValue = sumByCurrency(abandoned);
  const names = await customerNames(orders);

  const kindRows = (["new", "renewal", "recurring"] as Kind[]).map((k) => {
    const list = byKind.get(k) ?? [];
    return { label: KIND_LABEL[k], value: list.length, extra: money(sumByCurrency(list)) };
  });

  return (
    <>
      {header}

      <KpiGrid>
        <StatTile
          hero
          label="營收"
          value={money(revenue)}
          delta={{ current: revenue.twd, previous: revenuePrev.twd }}
          hint={`前 ${days} 天 ${money(revenuePrev)}；比較只看新台幣`}
          trend={series("twd").map((d) => d.value)}
        />
        <StatTile label="付款筆數" value={kept.length} delta={{ current: kept.length, previous: keptPrev.length }} trend={series("count").map((d) => d.value)} />
        <StatTile label="客單價" value={aov !== null ? `NT$${aov.toLocaleString("en-US")}` : "–"} hint="新台幣，不含自動續扣" />

      </KpiGrid>

      {/* 第一排是大卡（占兩格）＋兩張，剛好四格；其餘五張放第二排 */}
      <KpiGrid cols={5}>
        <StatTile
          label="退款"
          value={refunded.length}
          hint={period.length ? `占本期付款 ${pct(refunded.length, period.length)}，退回 NT$${refunded.reduce((s, o) => s + (o.refundedTwd ?? o.amountTwd), 0).toLocaleString("en-US")}` : undefined}
          tone={refunded.length > 0 && refunded.length / Math.max(1, period.length) > 0.1 ? "warn" : undefined}
        />
        <StatTile label="付費客戶" value={customers} hint="所有時間，依 email 去重" />
        <StatTile label="回購客戶" value={repeat} hint={customers ? `${pct(repeat, customers)} 的客戶付過一筆以上` : undefined} />
        <StatTile label="造訪到付款" value={lagMedian !== null ? `${lagMedian} 天` : "–"} hint={lags.length ? `中位數，${lags.length} 筆有來源紀錄的新購買` : "訂單要有第一次造訪紀錄"} />
        <StatTile
          label="沒完成的結帳"
          value={abandoned.length}
          hint={abandoned.length ? `約 ${money(abandonedValue)}，名單在下面` : "本期沒有"}
          tone={abandoned.length >= 3 ? "warn" : undefined}
        />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Section className="lg:col-span-2" title="每日營收" description="依付款時間。滑過長條看單日數字。">
          <DailyChart
            series={[
              { key: "twd", label: "新台幣", values: series("twd") },
              { key: "usd", label: "美金", values: series("usd") },
              { key: "count", label: "筆數", values: series("count") },
            ]}
          />
        </Section>
        <Section title="營收結構" description="筆數；右邊是金額">
          <BarList items={kindRows} empty={{ title: "本期還沒有付款", icon: "dollar" }} />
        </Section>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Section title="方案" description="本期付款，依筆數">
          <BarList
            items={[...byPlan.entries()]
              .sort((a, b) => b[1].length - a[1].length)
              .map(([plan, list]) => ({ label: PLAN_LABEL[plan] ?? plan, value: list.length, extra: money(sumByCurrency(list)) }))}
            empty={{ title: "本期還沒有付款", icon: "orders" }}
          />
        </Section>
        <Section title="第一次來源" description="只算新購買">
          <BarList
            items={[...bySource.entries()]
              .sort((a, b) => b[1].length - a[1].length)
              .map(([source, list]) => ({
                label: source === "unknown" ? "沒有來源紀錄" : (SOURCE_LABEL[source as Source] ?? source),
                value: list.length,
                extra: money(sumByCurrency(list)),
              }))}
            empty={{ title: "本期沒有新購買", icon: "globe" }}
          />
        </Section>
        <Section title="造訪到付款的時間" description="第一次來到網站後隔多久付款">
          <BarList items={lagBuckets} empty={{ title: "沒有資料", icon: "clock" }} />
        </Section>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Section title="短網址活動" description="第一次造訪帶了活動代號的新購買" flush>
          <DataTable
            columns={[{ label: "活動" }, { label: "付款", num: true }, { label: "金額", num: true }]}
            rows={[...byCampaign.entries()].sort((a, b) => b[1].length - a[1].length).map(([c, list]) => [<span key="c" className="font-mono text-xs">{c}</span>, list.length, money(sumByCurrency(list))])}
            empty={{ title: "本期沒有活動帶來的付款", icon: "arrow" }}
          />
        </Section>
        <Section title="優惠碼" description={withCoupon.length ? `${withCoupon.length} 筆用了優惠碼，共折 NT$${discount.toLocaleString("en-US")}` : "本期沒有人用優惠碼"} flush>
          <DataTable
            columns={[{ label: "代碼" }, { label: "使用", num: true }, { label: "折抵", num: true }, { label: "實收", num: true }]}
            rows={[...byCoupon.entries()]
              .sort((a, b) => b[1].length - a[1].length)
              .map(([code, list]) => [
                <span key="c" className="font-mono text-xs">{code}</span>,
                list.length,
                `NT$${list.reduce((s, o) => s + (o.discountTwd ?? 0), 0).toLocaleString("en-US")}`,
                money(sumByCurrency(list)),
              ])}
            empty={{ title: "沒有優惠碼訂單", icon: "dollar" }}
          />
        </Section>
      </div>

      <Section
        className="mt-4"
        title="沒完成的結帳"
        description="填了 email 前往付款、但之後沒有付款成功的人（同一個 email 只列最新一筆）。可以寫信問卡在哪裡。"
        flush
      >
        <DataTable
          columns={[{ label: "客戶" }, { label: "方案" }, { label: "金額", num: true }, { label: "狀態" }, { label: "來源", hideOnMobile: true }, { label: "時間", num: true }]}
          rows={abandoned.slice(0, 50).map((o) => [
            <Customer key="c" email={o.email} name={names.get(o.email.toLowerCase())} />,
            PLAN_LABEL[o.plan] ?? o.plan,
            o.provider === "polar" ? `US$${o.amountUsd ?? 0}` : `NT$${o.amountTwd.toLocaleString("en-US")}`,
            <StatusDot key="s" tone={o.status === "failed" ? "bad" : "idle"}>
              {o.status === "failed" ? "付款失敗" : "未付款"}
            </StatusDot>,
            o.source ? (SOURCE_LABEL[o.source] ?? o.source) : "–",
            ago(o.createdAt, now),
          ])}
          empty={{ title: "本期沒有沒完成的結帳", icon: "check" }}
        />
      </Section>
    </>
  );
}

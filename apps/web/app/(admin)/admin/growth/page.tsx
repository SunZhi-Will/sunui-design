import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { isTestOrder } from "@/lib/admin-data";
import { AI_SOURCES, isLanding, isSource, LANDING_LABEL, SOURCE_LABEL, type Landing, type Source } from "@/lib/attribution";
import { campaigns } from "@/lib/campaigns";
import { listCoupons } from "@/lib/coupons";
import { trafficStats, uniqueVisitors } from "@/lib/events";
import { listAllOrders, sumByCurrency, type Order } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import { siteUrl } from "@/lib/site";

import { DailyChart } from "../daily-chart";
import { BarList, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "流量與宣傳" };

/** 這一天起訂單才有來源欄位，之前的訂單不列入來源比較。 */
const TRACKING_SINCE = "2026-11-28";

function money(n: { twd: number; usd: number }) {
  if (!n.twd && !n.usd) return "–";
  return [n.twd ? `NT$${n.twd.toLocaleString("en-US")}` : "", n.usd ? `US$${n.usd.toLocaleString("en-US")}` : ""].filter(Boolean).join(" + ");
}

type Agg = { visits: number; orders: Order[] };

export default async function AdminGrowth({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="流量與宣傳"
      description={`近 ${days} 天，日期為 UTC。造訪＝一個瀏覽器工作階段算一次；付款依第一次來源歸類（${TRACKING_SINCE} 起的訂單才有來源）。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/growth" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有流量資料" description="造訪、短網址點擊與訂單都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const [traffic, uv, orderList, coupons] = await Promise.all([
    trafficStats(days * 2).catch(() => null),
    uniqueVisitors(days).catch(() => null),
    listAllOrders().catch(() => null),
    listCoupons().catch(() => null),
  ]);

  // 本期與前期的造訪
  const sumDays = (list: { values: Record<string, number> }[]) => list.reduce((s, d) => s + Object.values(d.values).reduce((a, b) => a + b, 0), 0);
  const current = traffic?.visits.slice(0, days) ?? [];
  const previous = traffic?.visits.slice(days, days * 2) ?? [];
  const visits = sumDays(current);
  const visitsBefore = sumDays(previous);

  const bySource = new Map<Source, Agg>();
  const byLanding = new Map<Landing, number>();
  const aiDaily: { day: string; value: number }[] = [];
  for (const d of current) {
    let ai = 0;
    for (const [field, n] of Object.entries(d.values)) {
      const [source, landing] = field.split(":");
      if (!isSource(source)) continue;
      const agg = bySource.get(source) ?? { visits: 0, orders: [] };
      agg.visits += n;
      bySource.set(source, agg);
      if (isLanding(landing)) byLanding.set(landing, (byLanding.get(landing) ?? 0) + n);
      if (AI_SOURCES.includes(source)) ai += n;
    }
    aiDaily.push({ day: d.day, value: ai });
  }
  const visitDaily = [...current].reverse().map((d) => ({ day: d.day, value: Object.values(d.values).reduce((a, b) => a + b, 0) }));
  const aiVisits = aiDaily.reduce((s, d) => s + d.value, 0);

  // 本期付款，依第一次來源歸類
  const since = Date.now() - days * 86_400_000;
  const paid = (orderList ?? []).filter((o) => !isTestOrder(o) && o.status === "paid");
  const periodPaid = paid.filter((o) => o.paidAt && Date.parse(o.paidAt) >= since);
  const untracked: Order[] = [];
  for (const o of periodPaid) {
    if (!o.source) {
      untracked.push(o);
      continue;
    }
    const agg = bySource.get(o.source) ?? { visits: 0, orders: [] };
    agg.orders.push(o);
    bySource.set(o.source, agg);
  }
  const tracked = periodPaid.length - untracked.length;
  const sourceRows = [...bySource.entries()].sort((a, b) => b[1].visits - a[1].visits || b[1].orders.length - a[1].orders.length);
  const top = sourceRows[0];

  // 短網址：本期點擊與帶活動代號的造訪；付款與營收用全部期間（依第一次造訪的活動代號）
  const sumFields = (list: { values: Record<string, number> }[]) => {
    const out: Record<string, number> = {};
    for (const d of list) for (const [k, n] of Object.entries(d.values)) out[k] = (out[k] ?? 0) + n;
    return out;
  };
  const clicksPeriod = sumFields(traffic?.campaignClicks.slice(0, days) ?? []);
  const campaignVisitsPeriod = sumFields(traffic?.campaignVisits.slice(0, days) ?? []);
  const clicksCurrent = Object.values(clicksPeriod).reduce((a, b) => a + b, 0);
  const campaignCodes = new Set([
    ...campaigns.map((c) => c.code),
    ...Object.keys(clicksPeriod),
    ...Object.keys(campaignVisitsPeriod),
    ...paid.flatMap((o) => (o.campaign ? [o.campaign] : [])),
  ]);

  // 優惠碼成效（全部期間）
  const couponOrders = new Map<string, Order[]>();
  for (const o of paid) if (o.coupon) couponOrders.set(o.coupon, [...(couponOrders.get(o.coupon) ?? []), o]);

  const errors = [!traffic && "讀不到造訪資料", !orderList && "讀不到訂單", !coupons && "讀不到優惠碼"].filter(Boolean);

  return (
    <>
      {header}
      {errors.length > 0 && <Notice tone="bad">{errors.join("；")}</Notice>}

      <KpiGrid>
        <StatTile
          label="造訪"
          value={traffic ? visits : "–"}
          delta={traffic ? { current: visits, previous: visitsBefore } : undefined}
          trend={visitDaily.map((d) => d.value)}
          hint={uv ? `每個工作階段一次；不重複訪客每日加總 ${uv.reduce((s, d) => s + d.value, 0)}（11-29 起）` : "每個工作階段一次"}
        />
        <StatTile
          label="主要來源"
          value={top ? SOURCE_LABEL[top[0]] : "–"}
          hint={top ? `${top[1].visits} 次造訪，占 ${pct(top[1].visits, visits)}` : "還沒有造訪紀錄"}
        />
        <StatTile label="AI 助理帶來" value={traffic ? aiVisits : "–"} hint={`ChatGPT、Claude、Perplexity、Gemini，占 ${pct(aiVisits, visits)}`} trend={aiDaily.map((d) => d.value).reverse()} />
        <StatTile label="短網址點擊" value={traffic ? clicksCurrent : "–"} hint={`${campaigns.length} 個活動代號`} />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="grid gap-4 lg:col-span-2">
          <Section title="每日造訪" description="滑過長條看單日數字。">
            <DailyChart
              series={[
                { key: "all", label: "全部造訪", values: visitDaily },
                { key: "ai", label: "AI 助理", values: [...aiDaily].reverse() },
              ]}
            />
          </Section>

          <Section
            title="來源成效"
            description={`近 ${days} 天。付款 ${periodPaid.length} 筆，其中 ${tracked} 筆有來源${untracked.length ? `，${untracked.length} 筆是 ${TRACKING_SINCE} 前建立或沒有 cookie` : ""}。`}
            flush
          >
            <DataTable
              columns={[
                { label: "來源" },
                { label: "造訪", num: true },
                { label: "占比", num: true, hideOnMobile: true },
                { label: "付款", num: true },
                { label: "轉換", num: true, hideOnMobile: true },
                { label: "營收", num: true },
              ]}
              rows={[
                ...sourceRows.map(([source, agg]) => [
                  SOURCE_LABEL[source],
                  agg.visits,
                  pct(agg.visits, visits),
                  agg.orders.length,
                  agg.visits ? pct(agg.orders.length, agg.visits) : "–",
                  money(sumByCurrency(agg.orders)),
                ]),
                ...(untracked.length
                  ? [[<span key="u" className="text-subtle">未記錄來源</span>, "–", "–", untracked.length, "–", money(sumByCurrency(untracked))]]
                  : []),
              ]}
              empty={{
                title: "還沒有造訪紀錄",
                description: "網站每個工作階段第一次載入時會回報來源，部署後就會開始累積。",
                icon: "globe",
              }}
            />
          </Section>

          <Section
            id="campaigns"
            title="短網址活動"
            description={`點擊與造訪為近 ${days} 天（造訪＝帶這個活動代號進站的工作階段）；付款與營收為全部期間，依第一次造訪的活動代號歸類。清單在 content/campaigns.json。`}
            flush
          >
            <DataTable
              columns={[
                { label: "短網址" },
                { label: "用途", hideOnMobile: true },
                { label: "點擊", num: true },
                { label: "造訪", num: true, hideOnMobile: true },
                { label: "付款", num: true },
                { label: "營收", num: true },
              ]}
              rows={[...campaignCodes]
                .map((code) => {
                  const meta = campaigns.find((c) => c.code === code);
                  const list = paid.filter((o) => o.campaign === code);
                  return { code, meta, clicks: clicksPeriod[code] ?? 0, visits: campaignVisitsPeriod[code] ?? 0, list };
                })
                .sort((a, b) => b.clicks - a.clicks || b.list.length - a.list.length)
                .map(({ code, meta, clicks: n, visits: v, list }) => [
                  <code key="c" className="font-mono text-xs" title={`${siteUrl()}/go/${code}`}>
                    /go/{code}
                    {!meta && <span className="ml-1.5 font-sans text-[var(--faint)]">已移除</span>}
                  </code>,
                  <span key="n" className="text-xs text-subtle">
                    {meta ? `${meta.note} · ${SOURCE_LABEL[meta.source]} → ${meta.to}` : ""}
                  </span>,
                  n,
                  v,
                  list.length,
                  money(sumByCurrency(list)),
                ])}
              empty={{ title: "還沒有短網址", description: "在 content/campaigns.json 加一個活動代號。", icon: "arrow" }}
            />
          </Section>
        </div>

        <div className="grid gap-4">
          <Section title="落地頁" description={`近 ${days} 天，工作階段第一頁`}>
            <BarList
              items={[...byLanding.entries()].sort((a, b) => b[1] - a[1]).map(([landing, n]) => ({ label: LANDING_LABEL[landing], value: n, extra: pct(n, visits) }))}
              empty={{ title: "還沒有造訪紀錄", icon: "globe" }}
            />
          </Section>

          <Section title="優惠碼成效" description="全部期間的付款訂單。備註欄寫上管道，就能對照各管道。" flush>
            <DataTable
              columns={[{ label: "優惠碼" }, { label: "付款", num: true }, { label: "營收", num: true }, { label: "折抵", num: true }]}
              rows={(coupons ?? [])
                .map((c) => ({ c, list: couponOrders.get(c.code) ?? [] }))
                .sort((a, b) => b.list.length - a.list.length)
                .map(({ c, list }) => [
                  <span key="c" className="font-mono text-xs">
                    {c.code}
                    {c.note && <span className="block font-sans text-[var(--faint)]">{c.note}</span>}
                  </span>,
                  list.length,
                  money(sumByCurrency(list)),
                  `NT$${list.reduce((s, o) => s + (o.discountTwd ?? 0), 0).toLocaleString("en-US")}`,
                ])}
              empty={{ title: "還沒有優惠碼", description: "每個宣傳管道開一組，備註寫管道名稱。", icon: "dollar" }}
            />
          </Section>
        </div>
      </div>
    </>
  );
}

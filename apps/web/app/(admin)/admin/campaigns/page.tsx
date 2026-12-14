import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { isTestOrder } from "@/lib/admin-data";
import { SOURCE_LABEL } from "@/lib/attribution";
import { campaigns, findCampaign } from "@/lib/campaigns";
import { trafficStats } from "@/lib/events";
import { listAllOrders, sumByCurrency } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import { siteUrl } from "@/lib/site";

import { DailyChart } from "../daily-chart";
import { DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "短網址活動" };

function money(n: { twd: number; usd: number }) {
  if (!n.twd && !n.usd) return "–";
  return [n.twd ? `NT$${n.twd.toLocaleString("en-US")}` : "", n.usd ? `US$${n.usd.toLocaleString("en-US")}` : ""].filter(Boolean).join(" + ");
}

type Daily = { day: string; values: Record<string, number> };

const sumFields = (list: Daily[]) => {
  const out: Record<string, number> = {};
  for (const d of list) for (const [k, n] of Object.entries(d.values)) out[k] = (out[k] ?? 0) + n;
  return out;
};
const total = (record: Record<string, number>) => Object.values(record).reduce((a, b) => a + b, 0);

export default async function AdminCampaigns({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="短網址活動"
      description={`/go/<代號> 的點擊與成效。點擊與造訪為近 ${days} 天，日期為 UTC；付款與營收為全部期間，依第一次造訪的活動代號歸類。清單在 content/campaigns.json；寫成「清單代號-後綴」（例如 /go/threads-1211）不用改清單，每則貼文各自分開算。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/campaigns" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有短網址資料" description="短網址點擊、造訪與訂單都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const [traffic, orderList] = await Promise.all([trafficStats(days * 2).catch(() => null), listAllOrders().catch(() => null)]);

  const clicksDaily = traffic?.campaignClicks.slice(0, days) ?? [];
  const clicksPeriod = sumFields(clicksDaily);
  const clicksBefore = total(sumFields(traffic?.campaignClicks.slice(days, days * 2) ?? []));
  const visitsPeriod = sumFields(traffic?.campaignVisits.slice(0, days) ?? []);
  const clicks = total(clicksPeriod);
  const visits = total(visitsPeriod);
  // 到站率只算真的有短網址點擊的代號；shadcn 目錄這種自帶 utm 的連結沒有點擊數
  const visitsAfterClick = Object.entries(visitsPeriod).reduce((s, [code, n]) => s + (clicksPeriod[code] ? n : 0), 0);
  const clickSeries = [...clicksDaily].reverse().map((d) => ({ day: d.day, value: total(d.values) }));
  const visitSeries = [...(traffic?.campaignVisits.slice(0, days) ?? [])].reverse().map((d) => ({ day: d.day, value: total(d.values) }));

  const paid = (orderList ?? []).filter((o) => !isTestOrder(o) && o.status === "paid");
  const campaignPaid = paid.filter((o) => o.campaign);

  const codes = new Set([
    ...campaigns.map((c) => c.code),
    ...Object.keys(clicksPeriod),
    ...Object.keys(visitsPeriod),
    ...campaignPaid.map((o) => o.campaign as string),
  ]);
  const rows = [...codes]
    .map((code) => {
      const meta = findCampaign(code);
      const list = campaignPaid.filter((o) => o.campaign === code);
      return { code, meta, clicks: clicksPeriod[code] ?? 0, visits: visitsPeriod[code] ?? 0, list };
    })
    .sort((a, b) => b.clicks - a.clicks || b.list.length - a.list.length);

  const errors = [!traffic && "讀不到短網址資料", !orderList && "讀不到訂單"].filter(Boolean);

  return (
    <>
      {header}
      {errors.length > 0 && <Notice tone="bad">{errors.join("；")}</Notice>}

      <KpiGrid>
        <StatTile
          label="點擊"
          value={traffic ? clicks : "–"}
          delta={traffic ? { current: clicks, previous: clicksBefore } : undefined}
          trend={clickSeries.map((d) => d.value)}
          hint={`${campaigns.length} 個活動代號`}
        />
        <StatTile label="進站造訪" value={traffic ? visits : "–"} hint={`帶活動代號進站的工作階段，短網址點擊後到站 ${pct(visitsAfterClick, clicks)}`} />
        <StatTile label="帶來付款" value={orderList ? campaignPaid.length : "–"} hint={`全部期間，占付款 ${pct(campaignPaid.length, paid.length)}`} />
        <StatTile label="帶來營收" value={orderList ? money(sumByCurrency(campaignPaid)) : "–"} hint="全部期間，美金未換算" />
      </KpiGrid>

      <Section title="每日點擊" description="滑過長條看單日數字。">
        <DailyChart
          series={[
            { key: "clicks", label: "點擊", values: clickSeries },
            { key: "visits", label: "進站造訪", values: visitSeries },
          ]}
        />
      </Section>

      <Section className="mt-4" title="各活動成效" description="點擊與造訪為本期，付款與營收為全部期間。" flush>
        <DataTable
          columns={[
            { label: "短網址" },
            { label: "用途", hideOnMobile: true },
            { label: "點擊", num: true },
            { label: "造訪", num: true, hideOnMobile: true },
            { label: "付款", num: true },
            { label: "營收", num: true },
          ]}
          rows={rows.map(({ code, meta, clicks: n, visits: v, list }) => [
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
    </>
  );
}

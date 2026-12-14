import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { eventStats } from "@/lib/events";
import { redisEnabled } from "@/lib/redis";

import { DailyChart } from "../daily-chart";
import { DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pro 區塊" };

type Daily = { day: string; value: number };

/** 2N 天的每日資料（新的在前）切成本期與前期。 */
function split(perDay: Daily[], days: number) {
  const sum = (list: Daily[]) => list.reduce((s, d) => s + d.value, 0);
  return { series: perDay.slice(0, days).reverse(), current: sum(perDay.slice(0, days)), previous: sum(perDay.slice(days, days * 2)) };
}

export default async function AdminProBlocks({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="Pro 區塊"
      description={`近 ${days} 天，日期為 UTC。意圖 = 沒帶授權碼想安裝 Pro 的次數（401），12-14 起只算 shadcn CLI 與 agent，更早的含 curl 與部署檢查；意圖高、安裝低代表有興趣但被價格或說明擋住。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/pro-blocks" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有 Pro 安裝資料" description="Pro 安裝與購買意圖都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  // 本期明細用 days 天；前期比較另外讀 2N 天
  const [events, wide] = await Promise.all([eventStats(days).catch(() => null), eventStats(days * 2).catch(() => null)]);
  const pro = wide ? split(wide.pro.perDay, days) : null;
  const intent = wide ? split(wide.intent.perDay, days) : null;

  const names = new Set([...Object.keys(events?.pro.byBlock ?? {}), ...Object.keys(events?.intent.byBlock ?? {})]);
  const blocks = [...names]
    .map((name) => ({ name, installs: events?.pro.byBlock[name] ?? 0, intent: events?.intent.byBlock[name] ?? 0 }))
    .sort((a, b) => b.intent + b.installs - (a.intent + a.installs));
  const hottest = [...blocks].sort((a, b) => b.intent - a.intent)[0];

  return (
    <>
      {header}
      {!events && <Notice tone="bad">讀不到 Pro 安裝資料。</Notice>}

      <KpiGrid>
        <StatTile
          label="授權安裝"
          value={pro?.current ?? "–"}
          delta={pro ? { current: pro.current, previous: pro.previous } : undefined}
          trend={pro?.series.map((d) => d.value)}
        />
        <StatTile
          label="購買意圖"
          value={intent?.current ?? "–"}
          delta={intent ? { current: intent.current, previous: intent.previous } : undefined}
          trend={intent?.series.map((d) => d.value)}
          hint="沒帶授權碼想裝 Pro"
        />
        <StatTile label="意圖佔比" value={pro && intent ? pct(intent.current, intent.current + pro.current) : "–"} hint="想裝的請求裡沒有授權的比例" />
        <StatTile label="最多人想要" value={hottest?.intent ? hottest.name : "–"} hint={hottest?.intent ? `${hottest.intent} 次意圖` : "還沒有意圖紀錄"} />
      </KpiGrid>

      <Section title="每日" description="滑過長條看單日數字。">
        <DailyChart
          series={[
            { key: "pro", label: "授權安裝", values: pro?.series ?? [] },
            { key: "intent", label: "購買意圖", values: intent?.series ?? [] },
          ]}
        />
      </Section>

      <Section className="mt-4" title="各區塊" description="依安裝加意圖排序。" flush>
        <DataTable
          columns={[{ label: "Block" }, { label: "授權安裝", num: true }, { label: "意圖（401）", num: true }, { label: "意圖佔比", num: true, hideOnMobile: true }]}
          rows={blocks.map((b) => [
            <code key="n" className="font-mono text-xs">
              {b.name}
            </code>,
            b.installs,
            b.intent,
            pct(b.intent, b.intent + b.installs),
          ])}
          empty={{ title: "還沒有 Pro 安裝紀錄", icon: "block" }}
        />
      </Section>
    </>
  );
}

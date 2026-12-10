import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { installStats } from "@/lib/installs";
import { redisEnabled } from "@/lib/redis";
import { INDEXER_BLOCKS } from "@/lib/usage-core";

import { DailyChart } from "../daily-chart";
import { BarList, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile, StatusDot } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "免費安裝" };

const TOP = 30;
const KIND_LABEL: Record<string, string> = { tool: "CLI 與 agent", browser: "瀏覽器", crawler: "爬蟲" };

export default async function AdminInstalls({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="免費安裝"
      description={`近 ${days} 天，日期為 UTC。shadcn CLI 與 agent 抓免費 block 的次數。整批抓取不算安裝：一個請求者一天抓超過 15 種區塊，或同一種工具（UA 家族）一天抓超過 ${INDEXER_BLOCKS} 種（12-10 起）。名字看得出是索引器的（index、discovery、sweep 等）直接算爬蟲。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/installs" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有安裝資料" description="免費 block 的安裝次數存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  // 本期統計用 days 天；前期比較另外讀 2N 天
  const [stats, wide] = await Promise.all([installStats(days).catch(() => null), installStats(days * 2).catch(() => null)]);
  const previous = wide ? wide.perDay.slice(days).reduce((s, d) => s + d.installs, 0) : undefined;
  const series = stats ? [...stats.perDay].reverse() : [];
  const cleanNote = stats?.cleanSince ? `${stats.cleanSince.slice(5)} 起扣掉整批抓取，更早的日子是原始請求數。` : "這段期間還沒有請求者資料，數字含整批抓取。";

  return (
    <>
      {header}
      {!stats && <Notice tone="bad">讀不到安裝資料。</Notice>}

      <KpiGrid>
        <StatTile
          label="安裝"
          value={stats?.total ?? "–"}
          delta={stats && previous !== undefined ? { current: stats.total, previous } : undefined}
          trend={series.map((d) => d.installs)}
          hint={`${stats?.top.length ?? 0} 個不同的 block`}
        />
        <StatTile label="原始請求" value={stats?.raw ?? "–"} hint={stats ? `扣掉整批抓取後剩 ${pct(stats.total, stats.raw)}` : undefined} />
        <StatTile label="不重複請求者" value={stats?.cleanSince ? stats.installers : "–"} hint="每日加總，同一人跨日會重算" />
        <StatTile label="整批抓取" value={stats?.cleanSince ? stats.sweepSources : "–"} hint={stats?.cleanSince ? `${stats.sweepRequests} 次請求，不算安裝` : "還沒有請求者資料"} />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Section className="lg:col-span-2" title="每日安裝" description={`滑過長條看單日數字。${cleanNote}`}>
          <DailyChart
            series={[
              { key: "installs", label: "安裝", values: series.map((d) => ({ day: d.day, value: d.installs })) },
              { key: "raw", label: "原始請求", values: series.map((d) => ({ day: d.day, value: d.raw })) },
            ]}
          />
        </Section>

        <Section title="請求來源" description="原始請求依 User-Agent 分，含整批抓取">
          <BarList
            items={Object.entries(stats?.kinds ?? {})
              .sort((a, b) => b[1] - a[1])
              .map(([kind, n]) => ({ label: KIND_LABEL[kind] ?? kind, value: n }))}
            empty={{ title: "還沒有資料", icon: "download" }}
          />
        </Section>
      </div>

      <Section
        className="mt-4"
        title="請求工具"
        description={`工具類請求依 UA 家族分（12-10 起才有，更早的歸在 unknown）。一天抓超過 ${INDEXER_BLOCKS} 種區塊的家族當成索引器，那天的請求不算安裝。真人用 shadcn CLI 通常顯示為 shadcn 或 node。`}
        flush
      >
        <DataTable
          columns={[{ label: "UA 家族" }, { label: "請求", num: true }, { label: "單日最多幾種區塊", num: true }, { label: "請求者", num: true, hideOnMobile: true }, { label: "判定" }]}
          rows={Object.entries(stats?.families ?? {})
            .sort((a, b) => b[1].requests - a[1].requests)
            .map(([fam, f]) => [
              <code key="f" className="font-mono text-xs">
                {fam}
              </code>,
              f.requests,
              f.blocks,
              f.requesters,
              f.indexer ? (
                <StatusDot key="s" tone="warn">
                  索引器（{f.indexerDays} 天）
                </StatusDot>
              ) : fam === "unknown" ? (
                <StatusDot key="s" tone="idle">
                  舊資料
                </StatusDot>
              ) : (
                <StatusDot key="s" tone="ok">
                  算安裝
                </StatusDot>
              ),
            ])}
          empty={{ title: "還沒有資料", description: "部署後的工具類請求會依 UA 家族列在這裡。", icon: "download" }}
        />
      </Section>

      <Section className="mt-4" title="排行" description={`前 ${TOP} 名。${cleanNote}`} flush>
        <DataTable
          columns={[{ label: "#", num: true }, { label: "Block" }, { label: "安裝", num: true }, { label: "占比", num: true, hideOnMobile: true }]}
          rows={(stats?.top ?? []).slice(0, TOP).map((b, i) => [
            i + 1,
            <code key="n" className="font-mono text-xs">
              {b.name}
            </code>,
            b.installs,
            pct(b.installs, stats?.total ?? 0),
          ])}
          empty={{ title: "還沒有安裝紀錄", description: "有人用 shadcn CLI 或 agent 裝免費 block 後會出現在這裡。", icon: "download" }}
        />
      </Section>
    </>
  );
}

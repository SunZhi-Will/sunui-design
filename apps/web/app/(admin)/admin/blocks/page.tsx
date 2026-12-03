import type { Metadata } from "next";
import Link from "next/link";

import { requireAdmin } from "@/lib/admin";
import { eventStats, uniqueVisitors, usageStats } from "@/lib/events";
import { installStats } from "@/lib/installs";
import { redisEnabled } from "@/lib/redis";
import { getItems } from "@/lib/registry";
import { seriesLabels, seriesOf } from "@/lib/series";

import { BarList, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "區塊與搜尋" };

/** 這一天起才有區塊瀏覽、複製、搜尋與 MCP 的資料。 */
const TRACKING_SINCE = "2026-11-29";

const sum = (record: Record<string, number>) => Object.values(record).reduce((a, b) => a + b, 0);
const top = (record: Record<string, number>, n = 12) =>
  Object.entries(record)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);

/** MCP 查詢欄位是 `b:<query>`（search_blocks）或 `i:<query>`（search_icons）。 */
function queryLabel(field: string) {
  const kind = field.startsWith("i:") ? "圖示" : "區塊";
  return `${field.slice(2)}（${kind}）`;
}

export default async function AdminBlocks({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="區塊與搜尋"
      description={`近 ${days} 天，日期為 UTC。瀏覽、複製、搜尋與 MCP 從 ${TRACKING_SINCE} 起記錄；安裝是 shadcn CLI 或 agent 抓 /r/<name>.json 的次數。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/blocks" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有區塊資料" description="瀏覽、複製、安裝與搜尋都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const [usage, installs, events, uv] = await Promise.all([
    usageStats(days).catch(() => null),
    installStats(days).catch(() => null),
    eventStats(days).catch(() => null),
    uniqueVisitors(days).catch(() => null),
  ]);

  const installsByBlock = Object.fromEntries((installs?.top ?? []).map((b) => [b.name, b.installs]));
  const rows = getItems()
    .map((item) => {
      const u = usage?.blocks[item.name] ?? {};
      const views = (u.view ?? 0) + (u.sheet ?? 0);
      const cliInstalls = installsByBlock[item.name] ?? 0;
      const proInstalls = events?.pro.byBlock[item.name] ?? 0;
      return {
        item,
        page: u.view ?? 0,
        sheet: u.sheet ?? 0,
        views,
        copies: u.copy ?? 0,
        prompts: u.prompt ?? 0,
        ports: u.port ?? 0,
        installs: item.meta.tier === "pro" ? proInstalls : cliInstalls,
        intent: events?.intent.byBlock[item.name] ?? 0,
      };
    })
    .filter((r) => r.views || r.copies || r.prompts || r.ports || r.installs || r.intent)
    .sort((a, b) => b.views - a.views || b.installs - a.installs);

  const totalViews = rows.reduce((s, r) => s + r.views, 0);
  const totalCopies = rows.reduce((s, r) => s + r.copies + r.prompts, 0);
  // 看多裝少：至少 10 次瀏覽、複製與安裝都不到瀏覽的 5%
  const leaky = rows.filter((r) => r.views >= 10 && r.copies + r.prompts + r.installs < r.views * 0.05);

  const mcpCalls = sum(usage?.mcpTools ?? {});
  const mcpZeroCount = sum(usage?.mcpZero ?? {});
  const mcpSearches = (usage?.mcpTools.search_blocks ?? 0) + (usage?.mcpTools.search_icons ?? 0);
  const siteZero = top(usage?.searchZero ?? {}, 20);
  const uvTotal = uv?.reduce((s, d) => s + d.value, 0);

  const errors = [!usage && "讀不到區塊與搜尋資料", !installs && "讀不到安裝數", !events && "讀不到 Pro 資料"].filter(Boolean);

  return (
    <>
      {header}
      {errors.length > 0 && <Notice tone="bad">{errors.join("；")}</Notice>}

      <KpiGrid cols={5}>
        <StatTile
          label="不重複訪客"
          value={uv ? (uvTotal ?? 0) : "–"}
          trend={uv ? [...uv].reverse().map((d) => d.value) : undefined}
          hint="每日人數加總，同一人跨日會重複算"
        />
        <StatTile label="區塊瀏覽" value={usage ? totalViews : "–"} hint="說明頁加上型錄裡打開的預覽面板" />
        <StatTile label="複製" value={usage ? totalCopies : "–"} hint={`安裝指令與 agent 提示詞，占瀏覽 ${pct(totalCopies, totalViews)}`} />
        <StatTile
          label="安裝請求者"
          value={installs?.cleanSince ? installs.installers : "–"}
          hint={
            installs?.cleanSince
              ? `每日不重複加總（${installs.cleanSince.slice(5)} 起）；另有 ${installs.sweepSources} 個整批抓取來源、${installs.sweepRequests} 次請求不算`
              : "部署後開始記錄：同一天同一個 IP 與 UA 算一個"
          }
        />
        <StatTile label="MCP 呼叫" value={usage ? mcpCalls : "–"} hint={`搜尋 ${mcpSearches} 次，其中零結果 ${mcpZeroCount} 次`} />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="grid gap-4 lg:col-span-2">
          <Section
            title="區塊表現"
            description={`瀏覽＝說明頁＋預覽面板。安裝：免費是 CLI 次數（${installs?.cleanSince ? `${installs.cleanSince.slice(5)} 起扣掉一天抓超過 15 個區塊的整批抓取，更早是原始請求數` : "含整批抓取的原始請求數"}），Pro 是帶授權成功取得原始碼的次數。意圖＝沒帶授權來拿 Pro（401）。`}
            flush
          >
            <DataTable
              columns={[
                { label: "區塊" },
                { label: "瀏覽", num: true },
                { label: "複製", num: true },
                { label: "提示詞", num: true, hideOnMobile: true },
                { label: "安裝", num: true },
                { label: "看→裝", num: true, hideOnMobile: true },
                { label: "意圖", num: true, hideOnMobile: true },
              ]}
              rows={rows.map((r) => [
                <span key="n" className="text-sm">
                  <Link href={`/blocks/${r.item.name}`} className="hover:underline">
                    {r.item.name}
                  </Link>
                  <span className="block text-xs text-[var(--faint)]">
                    {r.item.meta.tier === "pro" ? "Pro" : "免費"} · {seriesLabels[seriesOf(r.item)]}
                    {r.views > 0 && ` · 頁 ${r.page} / 面板 ${r.sheet}`}
                    {r.ports > 0 && ` · 移植 ${r.ports}`}
                  </span>
                </span>,
                r.views,
                r.copies,
                r.prompts,
                r.installs,
                r.views ? pct(r.installs, r.views) : "–",
                r.item.meta.tier === "pro" ? r.intent : "–",
              ])}
              empty={{ title: "還沒有區塊資料", description: "部署後，有人看區塊、複製指令或安裝就會出現在這裡。", icon: "block" }}
            />
          </Section>

          <Section title="看多裝少" description="至少 10 次瀏覽，但複製加安裝不到瀏覽的 5%。可能是預覽好看但不知道怎麼用，或說明頁缺東西。" flush>
            <DataTable
              columns={[{ label: "區塊" }, { label: "瀏覽", num: true }, { label: "複製", num: true }, { label: "安裝", num: true }]}
              rows={leaky.map((r) => [r.item.name, r.views, r.copies + r.prompts, r.installs])}
              empty={{ title: "目前沒有", description: "資料累積夠了才會有區塊進來。", icon: "check" }}
            />
          </Section>
        </div>

        <div className="grid gap-4">
          <Section title="MCP 零結果查詢" description="agent 來找但 SunUI 沒有的東西。型錄 2027-01-12 解凍後，先看這份決定下一批區塊。">
            <BarList
              items={top(usage?.mcpZero ?? {}).map(([field, n]) => ({ label: queryLabel(field), value: n }))}
              empty={{ title: "還沒有零結果查詢", icon: "spark" }}
            />
          </Section>

          <Section title="站內零結果搜尋" description="型錄搜尋框裡找不到東西的字（沒有其他篩選時才記）。">
            <BarList items={siteZero.map(([q, n]) => ({ label: q, value: n }))} empty={{ title: "還沒有零結果搜尋", icon: "spark" }} />
          </Section>

          <Section title="MCP 工具" description={`近 ${days} 天各工具呼叫次數`}>
            <BarList
              items={top(usage?.mcpTools ?? {}).map(([tool, n]) => ({ label: tool, value: n, extra: pct(n, mcpCalls) }))}
              empty={{ title: "還沒有 MCP 呼叫", icon: "pulse" }}
            />
          </Section>

          <Section title="MCP 熱門查詢">
            <BarList
              items={top(usage?.mcpQueries ?? {}).map(([field, n]) => ({ label: queryLabel(field), value: n }))}
              empty={{ title: "還沒有查詢", icon: "pulse" }}
            />
          </Section>
        </div>
      </div>
    </>
  );
}

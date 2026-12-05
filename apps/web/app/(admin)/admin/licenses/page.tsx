import type { Metadata } from "next";

import { daysBetween, formatDate, requireAdmin } from "@/lib/admin";
import { customerNames, DORMANT_DAYS, licenseOverview } from "@/lib/admin-data";
import { eventStats } from "@/lib/events";
import { licenseExpired } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";

import { ReissueButton } from "./reissue-button";
import { Customer, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile, StatusDot } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "授權使用" };

export default async function AdminLicenses({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="授權使用"
      description="買了授權的人有沒有真的在用。只存授權碼的雜湊與最後 4 碼，不存授權碼本身。"
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/licenses" /> : undefined}
    />
  );

  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired
          title="接上 Upstash Redis 後才有使用紀錄"
          description="授權、安裝次數與沉睡名單都存在 Redis。設定好下面的環境變數，重新部署後這裡就會出現資料。"
          items={setupItems().filter((item) => item.label === "Upstash Redis")}
        />
      </>
    );
  }

  const [overview, events, customers] = await Promise.all([
    licenseOverview(),
    eventStats(days).catch(() => null),
    customerNames().catch(() => new Map<string, string>()),
  ]);
  const ok = overview.ok ? overview : null;
  const now = new Date().toISOString();

  // Pro block：授權安裝對照 401（沒買但想裝）
  const names = new Set([...Object.keys(events?.pro.byBlock ?? {}), ...Object.keys(events?.intent.byBlock ?? {})]);
  const blocks = [...names]
    .map((name) => ({ name, installs: events?.pro.byBlock[name] ?? 0, intent: events?.intent.byBlock[name] ?? 0 }))
    .sort((a, b) => b.intent + b.installs - (a.intent + a.installs));

  // 移植指南：鍵是 <platform>:<tier>:<block>
  const ports = Object.entries(events?.port.byKey ?? {})
    .map(([key, count]) => {
      const [platform, tier, ...rest] = key.split(":");
      return { platform, tier, name: rest.join(":"), count };
    })
    .sort((a, b) => b.count - a.count);

  return (
    <>
      {header}

      {!overview.ok && <Notice tone="bad">{overview.error}</Notice>}

      <KpiGrid cols={3}>
        <StatTile
          label="授權啟用率"
          value={ok ? pct(ok.activated.length, ok.granted.length) : "–"}
          hint={ok ? `${ok.activated.length} / ${ok.granted.length} 把有效授權至少裝過 1 個 Pro block` : undefined}
        />
        <StatTile
          label="沉睡授權"
          value={ok?.dormant.length ?? "–"}
          hint={`購買超過 ${DORMANT_DAYS} 天仍未安裝`}
          tone={ok && ok.dormant.length > 0 ? "warn" : undefined}
          href="#dormant"
        />
        <StatTile
          label="購買到首次安裝"
          value={ok?.medianFirstInstall === null || !ok ? "–" : `${ok.medianFirstInstall} 天`}
          hint="中位數，越短代表上手越順"
        />
      </KpiGrid>

      <Section id="dormant" title="沉睡名單" description="寄一封安裝教學信。" flush>
        <DataTable
          columns={[{ label: "授權碼" }, { label: "客戶" }, { label: "購買時間", hideOnMobile: true }, { label: "已過天數", num: true }]}
          rows={(ok?.dormant ?? []).map((k) => [
            <code key="k" className="font-mono text-xs">
              {k.display}
            </code>,
            <Customer key="c" email={k.email} name={customers.get(k.email.toLowerCase())} />,
            formatDate(k.createdAt),
            daysBetween(k.createdAt, now),
          ])}
          empty={{ title: "沒有沉睡授權", description: "每位買家都已經裝過至少一個 Pro block。", icon: "check" }}
        />
      </Section>

      <Section
        className="mt-4"
        id="pro-blocks"
        title="Pro 區塊"
        description={`近 ${days} 天。意圖 = 沒帶授權碼想安裝的次數；意圖高、安裝低代表有興趣但被價格或說明擋住。`}
        flush
      >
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

      <Section
        className="mt-4"
        id="port-guides"
        title="移植指南"
        description={`近 ${days} 天，共 ${events?.port.total ?? 0} 次。把區塊帶到其他平台的指南被取用的次數，不算進 Pro 安裝。看哪個平台有人要。`}
        flush
      >
        <DataTable
          columns={[{ label: "Block" }, { label: "平台" }, { label: "方案" }, { label: "取用", num: true }]}
          rows={ports.map((p) => [
            <code key="n" className="font-mono text-xs">
              {p.name}
            </code>,
            p.platform,
            p.tier === "pro" ? "Pro" : "免費",
            p.count,
          ])}
          empty={{ title: "還沒有人取用移植指南", icon: "block" }}
        />
      </Section>

      <Section className="mt-4" title="全部授權" description={ok ? `共 ${ok.rows.length} 把` : undefined} flush>
        <DataTable
          columns={[
            { label: "授權碼" },
            { label: "客戶" },
            { label: "狀態" },
            { label: "購買", hideOnMobile: true },
            { label: "首次安裝", hideOnMobile: true },
            { label: "最後使用", hideOnMobile: true },
            { label: "安裝", num: true },
            { label: "裝過的 block", hideOnMobile: true },
            { label: "" },
          ]}
          rows={(ok?.rows ?? []).map((k) => [
            <span key="k" className="whitespace-nowrap">
              <code className="font-mono text-xs">{k.display}</code>
              {k.seat && <span className="ml-1.5 text-xs text-subtle">Team 席位 {k.seat}</span>}
              {k.shareAlertDay && (
                <span
                  className="ml-1.5 rounded border border-amber-500/40 px-1 text-[10px] text-amber-700 dark:text-amber-400"
                  title={`${k.shareAlertDay} 從約 ${k.shareIps} 個 IP 安裝`}
                >
                  疑似分享 {k.shareAlertDay.slice(5)}
                </span>
              )}
            </span>,
            <Customer key="c" email={k.email} name={customers.get(k.email.toLowerCase())} />,
            <span key="s" className="whitespace-nowrap">
              {k.status !== "active" ? (
                <StatusDot tone="idle">已撤銷</StatusDot>
              ) : licenseExpired(k) ? (
                <StatusDot tone="idle">已到期</StatusDot>
              ) : (
                <StatusDot tone={k.usage.count > 0 ? "ok" : "warn"}>{k.usage.count > 0 ? "使用中" : "未安裝"}</StatusDot>
              )}
              {k.expiresAt && (
                <span className="ml-1.5 text-xs text-subtle tabular-nums">
                  {k.plan === "monthly" ? "月訂" : k.plan === "teamYearly" ? `Team 年訂 · 第 ${k.seat ?? 1} 席` : "年訂"} 至 {new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(new Date(k.expiresAt))}
                </span>
              )}
            </span>,
            <span key="c" className="whitespace-nowrap text-subtle tabular-nums">
              {formatDate(k.createdAt)}
            </span>,
            k.usage.first ? (
              <span key="f" className="whitespace-nowrap">
                第 {daysBetween(k.createdAt, k.usage.first)} 天
              </span>
            ) : (
              ""
            ),
            <span key="l" className="whitespace-nowrap text-subtle tabular-nums">
              {formatDate(k.usage.last)}
            </span>,
            k.usage.count,
            <span key="b" className="text-xs text-subtle">
              {k.usage.blocks.join("、")}
            </span>,
            k.status === "active" ? <ReissueButton key="r" licenseId={k.id} label={k.display} /> : "",
          ])}
          empty={{ title: "還沒有授權", description: "有人付款完成後，SunUI 發出的授權碼會列在這裡。", icon: "license" }}
        />
      </Section>
    </>
  );
}

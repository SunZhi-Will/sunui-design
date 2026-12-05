import type { Metadata } from "next";

import { formatDate, requireAdmin } from "@/lib/admin";
import { customerNames, RENEWAL_KIND_LABEL, RENEWAL_WINDOWS, renewalPipeline, type RenewalKind } from "@/lib/admin-data";
import { listAllOrders, listLicenses, orderAmountLabel } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import { isSubscription } from "@/lib/site";

import { Customer, DataTable, KpiGrid, Notice, PageHeader, PLAN_LABEL, Section, setupItems, SetupRequired, StatTile, StatusDot } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "續約管線" };

const HORIZON = RENEWAL_WINDOWS[RENEWAL_WINDOWS.length - 1];

const taipeiDay = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(new Date(iso));

export default async function AdminRenewals() {
  await requireAdmin();
  const header = (
    <PageHeader
      title="續約管線"
      description="有效授權依到期日分組（從現在起算），Team 只算第 1 席。已取消自動續扣的訂閱，和買斷的更新期結束，是最需要寄信提醒的兩群。"
    />
  );

  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有續約資料" description="授權與訂單都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const [licenses, orders] = await Promise.all([listLicenses().catch(() => null), listAllOrders().catch(() => null)]);
  const pipeline = licenses ? renewalPipeline(licenses) : null;
  const orphans = (orders ?? []).filter((o) => !o.test && o.orphan && o.status === "paid");
  const names = await customerNames(orders ?? []).catch(() => new Map<string, string>());
  const nameOf = (email: string) => names.get(email.toLowerCase());

  const sum = (kind: RenewalKind) => pipeline?.rows[kind].reduce((a, b) => a + b, 0) ?? 0;
  const firstWindow = pipeline ? (Object.keys(pipeline.rows) as RenewalKind[]).reduce((s, k) => s + pipeline.rows[k][0], 0) : 0;

  // 名單：HORIZON 天內到期的有效授權，依到期日排序
  const now = Date.now();
  const upcoming = (licenses ?? [])
    .filter((l) => l.status === "active" && l.expiresAt && !(l.seat && l.seat > 1))
    .map((l) => ({ l, left: Math.ceil((Date.parse(l.expiresAt as string) - now) / 86_400_000) }))
    .filter(({ left }) => left >= 0 && left <= HORIZON)
    .sort((a, b) => a.left - b.left);
  const kindOf = (l: (typeof upcoming)[number]["l"]): RenewalKind => (isSubscription(l.plan) ? (l.autoRenew ? "auto" : "cancelled") : "updates");

  return (
    <>
      {header}
      {licenses === null && <Notice tone="bad">讀不到授權資料。</Notice>}
      {orders === null && <Notice tone="bad">讀不到訂單資料。</Notice>}

      <KpiGrid>
        <StatTile label={`${RENEWAL_WINDOWS[0]} 天內到期`} value={pipeline ? firstWindow : "–"} hint="三種類型合計" />
        <StatTile
          label="已取消續扣"
          value={pipeline ? sum("cancelled") : "–"}
          hint={`${HORIZON} 天內到期，用到這期結束`}
          tone={sum("cancelled") ? "warn" : undefined}
        />
        <StatTile
          label="扣款失敗"
          value={pipeline?.pastDue.length ?? "–"}
          hint="自動續扣失敗或在寬限期內"
          tone={pipeline?.pastDue.length ? "warn" : undefined}
        />
        <StatTile label="待人工退款" value={orders ? orphans.length : "–"} hint="付了錢但沒延長到授權" tone={orphans.length ? "warn" : undefined} />
      </KpiGrid>

      <Section title="到期分布" description="依類型與到期時間分組的授權數。" flush>
        <DataTable
          columns={[{ label: "類型" }, ...RENEWAL_WINDOWS.map((w, i) => ({ label: i === 0 ? `${w} 天內` : `${RENEWAL_WINDOWS[i - 1] + 1} 至 ${w} 天`, num: true }))]}
          rows={pipeline ? (Object.keys(RENEWAL_KIND_LABEL) as RenewalKind[]).map((kind) => [RENEWAL_KIND_LABEL[kind], ...pipeline.rows[kind]]) : []}
          empty={{ title: "沒有授權資料", icon: "clock" }}
        />
      </Section>

      <Section className="mt-4" title="扣款失敗" description="必要時寫信提醒客戶換卡。" flush>
        <DataTable
          columns={[{ label: "授權碼" }, { label: "客戶" }, { label: "方案" }, { label: "失敗次數", num: true }, { label: "寬限期起", hideOnMobile: true }]}
          rows={(pipeline?.pastDue ?? []).map((l) => [
            <code key="k" className="font-mono text-xs">
              {l.display}
            </code>,
            <Customer key="c" email={l.email} name={nameOf(l.email)} />,
            PLAN_LABEL[l.plan],
            l.chargeFails ?? 0,
            <span key="p" className="whitespace-nowrap text-subtle tabular-nums">
              {formatDate(l.pastDueSince)}
            </span>,
          ])}
          empty={{ title: "沒有扣款失敗", icon: "check" }}
        />
      </Section>

      <Section className="mt-4" title="待人工退款" description="目標授權已不能延長（撤銷或換了方案），到對應的金流後台退款。" flush>
        <DataTable
          columns={[{ label: "訂單" }, { label: "客戶" }, { label: "方案" }, { label: "金額", num: true }, { label: "付款時間", hideOnMobile: true }]}
          rows={orphans.map((o) => [
            <code key="i" className="font-mono text-xs">
              {o.id}
            </code>,
            <Customer key="c" email={o.email} name={o.name ?? nameOf(o.email)} />,
            PLAN_LABEL[o.plan],
            <span key="a" className="whitespace-nowrap tabular-nums">
              {orderAmountLabel(o)}
            </span>,
            <span key="t" className="whitespace-nowrap text-subtle tabular-nums">
              {formatDate(o.paidAt)}
            </span>,
          ])}
          empty={{ title: "沒有待退款的訂單", icon: "check" }}
        />
      </Section>

      <Section className="mt-4" title={`${HORIZON} 天內到期名單`} description="依到期日排序，日期為台北時間。" flush>
        <DataTable
          columns={[{ label: "授權碼" }, { label: "客戶" }, { label: "類型" }, { label: "到期日", hideOnMobile: true }, { label: "剩餘天數", num: true }]}
          rows={upcoming.map(({ l, left }) => {
            const kind = kindOf(l);
            return [
              <code key="k" className="font-mono text-xs">
                {l.display}
              </code>,
              <Customer key="c" email={l.email} name={nameOf(l.email)} />,
              <StatusDot key="t" tone={kind === "auto" ? "ok" : "warn"}>
                {RENEWAL_KIND_LABEL[kind]}
              </StatusDot>,
              <span key="d" className="whitespace-nowrap text-subtle tabular-nums">
                {taipeiDay(l.expiresAt as string)}
              </span>,
              left,
            ];
          })}
          empty={{ title: `${HORIZON} 天內沒有到期的授權`, icon: "clock" }}
        />
      </Section>
    </>
  );
}

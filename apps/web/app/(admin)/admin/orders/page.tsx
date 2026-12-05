import type { Metadata } from "next";

import { formatDate, requireAdmin } from "@/lib/admin";
import { customerNames, isTestOrder, ownerEmails, RENEWAL_KIND_LABEL, RENEWAL_WINDOWS, renewalPipeline, type RenewalKind } from "@/lib/admin-data";
import { SOURCE_LABEL } from "@/lib/attribution";
import { listAllOrders, listLicenses, orderAmountLabel, sumByCurrency, webhookLog, type Order } from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import { salesOpen, shoplineConfigured, type Plan } from "@/lib/site";

import { TestConnection } from "./test-connection";
import { BarList, Customer, DataTable, KpiGrid, Notice, PageHeader, pct, Section, setupItems, SetupRequired, StatTile, StatusDot } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "訂單" };

const PLAN_LABEL: Record<Plan, string> = { founding: "Founding", pro: "Pro", team: "Team", monthly: "月訂", yearly: "年訂", teamYearly: "Team 年訂", proUpdate: "Pro 更新續購", teamUpdate: "Team 更新續購" };
const STATUS: Record<Order["status"], { label: string; tone: "ok" | "warn" | "bad" | "idle" }> = {
  paid: { label: "已付款", tone: "ok" },
  pending: { label: "未完成", tone: "idle" },
  refunded: { label: "已退款", tone: "bad" },
  amount_mismatch: { label: "金額不符", tone: "warn" },
  disputed: { label: "爭議中", tone: "bad" },
  failed: { label: "續扣失敗", tone: "warn" },
};
const RESULT_TONE: Record<string, "ok" | "warn" | "bad" | "idle"> = {
  paid: "ok",
  refunded: "warn",
  duplicate: "idle",
  foreign: "idle",
  ignored: "idle",
  dispute: "bad",
  amount_mismatch: "bad",
  refund_review: "warn",
  order_not_found: "bad",
  bad_signature: "bad",
  store_failed: "bad",
};

const TABLE_LIMIT = 500;

/** 付款通知來源：Polar 的事件寫成 `polar:<type>`（驗簽失敗是 `polar`），其餘是 SHOPLINE。 */
function webhookProvider(type: string) {
  return type.startsWith("polar") ? "Polar" : "SHOPLINE";
}

// 新台幣（SHOPLINE）與美金（Polar）分開列，不換算
const money = (n: { twd: number; usd: number }) =>
  [`NT$${n.twd.toLocaleString("en-US")}`, ...(n.usd ? [`US$${n.usd.toLocaleString("en-US")}`] : [])].join(" + ");

export default async function AdminOrders() {
  await requireAdmin();
  const header = <PageHeader title="訂單" description="新台幣走 SHOPLINE Payments，美金走 Polar；訂單與授權存在 Upstash Redis。退款請到對應的金流後台操作，付款通知會自動處理授權。" />;

  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired
          title="接上 Upstash Redis 後才有訂單"
          description="訂單和授權碼都存在 Redis。設定好下面標「未設定」的環境變數，重新部署後訂單會出現在這裡。"
          items={setupItems()}
        />
      </>
    );
  }

  const [orders, log, licenses] = await Promise.all([listAllOrders().catch(() => null), webhookLog(30).catch(() => []), listLicenses().catch(() => null)]);
  if (!orders) {
    return (
      <>
        {header}
        <Notice tone="bad">讀不到 Redis 的訂單資料。</Notice>
      </>
    );
  }

  const real = orders.filter((o) => !o.test);
  // 統計數字另外排除站長自己信箱下的單（開賣前後的結帳測試）；待處理的提醒仍看 real
  const owners = ownerEmails();
  const counted = orders.filter((o) => !isTestOrder(o, owners));
  const paid = counted.filter((o) => o.status === "paid");
  const refunded = counted.filter((o) => o.status === "refunded");
  const finished = counted.filter((o) => o.status !== "pending");
  const sales = sumByCurrency(paid);
  const attention = real.filter((o) => o.status === "amount_mismatch" || o.status === "disputed");

  // 統計用全部訂單，明細只列最新的 TABLE_LIMIT 筆
  const recent = orders.slice(0, TABLE_LIMIT);
  const names = await customerNames(orders);

  const pipeline = licenses ? renewalPipeline(licenses) : null;
  // foreign：同一個 SHOPLINE 商店帳號上其他生意的交易，SunUI 照規則忽略。數量多會被誤讀成成交，收起來只留筆數。
  const ownLog = log.filter((e) => e.result !== "foreign");
  const foreignCount = log.length - ownLog.length;
  const orphans = real.filter((o) => o.orphan && o.status === "paid");

  const byPlan = new Map<Plan, Order[]>();
  for (const o of paid) byPlan.set(o.plan, [...(byPlan.get(o.plan) ?? []), o]);

  return (
    <>
      {header}
      {attention.length > 0 && (
        <Notice tone="bad">有 {attention.length} 筆訂單需要處理（金額不符或爭議中），請到對應的金流後台確認。</Notice>
      )}

      <KpiGrid>
        <StatTile label="有效訂單" value={paid.length} hint={`另有 ${counted.length - finished.length} 筆未完成付款${orders.length - counted.length ? `；${orders.length - counted.length} 筆測試或站長自己的單不算` : ""}`} />
        <StatTile label="銷售額" value={money(sales)} hint="已扣退款，未扣金流手續費；美金未換算" />
        <StatTile
          label="付款完成率"
          value={pct(finished.length, real.length)}
          hint="填完 email 前往付款後，實際付款的比例"
        />
        <StatTile
          label="退款率"
          value={pct(refunded.length, paid.length + refunded.length)}
          hint={`${refunded.length} 筆全額退款`}
          tone={paid.length + refunded.length >= 10 && refunded.length / (paid.length + refunded.length) > 0.1 ? "warn" : undefined}
        />
      </KpiGrid>

      <Section title="方案組合" description="已付款訂單，依筆數排序">
        <BarList
          items={[...byPlan.entries()]
            .sort((a, b) => b[1].length - a[1].length)
            .map(([plan, list]) => ({ label: PLAN_LABEL[plan], value: list.length, extra: money(sumByCurrency(list)) }))}
          empty={{ title: "還沒有付款完成的訂單", icon: "orders" }}
        />
      </Section>

      <Section
        id="renewals"
        className="mt-4"
        title="續約管線"
        description="有效授權依到期日分組（從現在起算）。Team 只算第 1 席。已取消自動續扣的訂閱，和買斷的更新期結束，是最需要寄信提醒的兩群。"
        flush
      >
        {licenses === null && <div className="px-5 py-3"><Notice tone="bad">讀不到授權資料。</Notice></div>}
        <DataTable
          columns={[{ label: "類型" }, ...RENEWAL_WINDOWS.map((w, i) => ({ label: i === 0 ? `${w} 天內` : `${RENEWAL_WINDOWS[i - 1] + 1} 至 ${w} 天`, num: true }))]}
          rows={pipeline ? (Object.keys(RENEWAL_KIND_LABEL) as RenewalKind[]).map((kind) => [RENEWAL_KIND_LABEL[kind], ...pipeline.rows[kind]]) : []}
          empty={{ title: "沒有授權資料", icon: "clock" }}
        />
        <div className="grid gap-px border-t border-line bg-[var(--line)] sm:grid-cols-2">
          <div className="bg-[var(--card)] px-5 py-3 text-sm">
            <StatusDot tone={pipeline?.pastDue.length ? "warn" : "ok"}>扣款失敗或寬限期中：{pipeline?.pastDue.length ?? "–"} 把</StatusDot>
            {pipeline && pipeline.pastDue.length > 0 && (
              <p className="mt-1 text-xs text-subtle">{pipeline.pastDue.map((l) => `${names.get(l.email.toLowerCase()) ?? l.email}（${l.email}，失敗 ${l.chargeFails ?? 0} 次）`).join("、")}</p>
            )}
          </div>
          <div className="bg-[var(--card)] px-5 py-3 text-sm">
            <StatusDot tone={orphans.length ? "bad" : "ok"}>付了錢但沒延長到授權，待人工退款：{orphans.length} 筆</StatusDot>
            {orphans.length > 0 && <p className="mt-1 font-mono text-xs text-subtle">{orphans.map((o) => o.id).join("、")}</p>}
          </div>
        </div>
      </Section>

      <Section className="mt-4" title="訂單明細" description={
          orders.length > TABLE_LIMIT
            ? `共 ${orders.length} 筆，列出最新 ${TABLE_LIMIT} 筆；上方統計含全部訂單。時間為台北時間`
            : `共 ${orders.length} 筆，時間為台北時間`
        } flush>
        <DataTable
          columns={[
            { label: "時間" },
            { label: "訂單" , hideOnMobile: true },
            { label: "方案" },
            { label: "客戶" },
            { label: "金額", num: true },
            { label: "來源", hideOnMobile: true },
            { label: "狀態" },
          ]}
          rows={recent.map((o) => [
            <span key="t" className="whitespace-nowrap text-subtle tabular-nums">
              {formatDate(o.createdAt)}
            </span>,
            <code key="i" className="font-mono text-xs text-subtle">
              {o.id}
            </code>,
            <span key="p" className="whitespace-nowrap">
              {PLAN_LABEL[o.plan]}
              {o.test ? (
                <span className="ml-1.5 rounded border border-line px-1 text-[10px] text-subtle">測試</span>
              ) : (
                owners.has(o.email.trim().toLowerCase()) && (
                  <span className="ml-1.5 rounded border border-line px-1 text-[10px] text-subtle" title="SUNUI_ADMIN_EMAILS 裡的信箱，不算進統計">
                    站長
                  </span>
                )
              )}
            </span>,
            <Customer key="c" email={o.email} name={o.name ?? names.get(o.email.toLowerCase())} />,
            <span key="a" className="whitespace-nowrap tabular-nums">
              {orderAmountLabel(o)}
              {o.provider === "polar" && <span className="ml-1.5 text-xs text-subtle">Polar</span>}
              {o.coupon && (
                <span className="ml-1.5 font-mono text-xs text-subtle" title={`折 NT$${o.discountTwd ?? 0}`}>
                  {o.coupon}
                </span>
              )}
            </span>,
            <span key="src" className="whitespace-nowrap text-xs text-subtle" title={o.firstSeen ? `第一次造訪 ${o.firstSeen}` : undefined}>
              {o.source ? SOURCE_LABEL[o.source] : "–"}
              {o.campaign && <span className="ml-1 font-mono">/go/{o.campaign}</span>}
            </span>,
            <StatusDot key="s" tone={STATUS[o.status].tone}>
              {STATUS[o.status].label}
            </StatusDot>,
          ])}
          empty={{ title: "還沒有訂單", description: "有人在結帳頁填完 email 前往付款後，訂單就會出現在這裡。", icon: "orders" }}
        />
      </Section>

      {shoplineConfigured() && (
        <Section
          className="mt-4"
          title="SHOPLINE 連線"
          description={`${process.env.SHOPLINE_ENV === "live" ? "正式環境" : "測試環境"}。公開結帳${salesOpen() ? "已開賣" : "未開賣（SUNUI_SALES_OPEN=1 才會開放定價頁的購買按鈕）"}。`}
        >
          <TestConnection />
        </Section>
      )}

      <Section
        className="mt-4"
        title="付款通知紀錄"
        description={`SHOPLINE 與 Polar 送來的最近 30 則通知與處理結果，用來對帳與排查。${foreignCount ? `另有 ${foreignCount} 則 foreign（同一個 SHOPLINE 商店上其他生意的交易，不是 SunUI 的訂單）已收起。` : ""}`}
        flush
      >
        <DataTable
          columns={[{ label: "時間" }, { label: "來源" }, { label: "事件" }, { label: "訂單", hideOnMobile: true }, { label: "結果" }]}
          rows={ownLog.map((e) => [
            <span key="t" className="whitespace-nowrap text-subtle tabular-nums">
              {formatDate(e.at)}
            </span>,
            <span key="p" className="whitespace-nowrap text-xs">
              {webhookProvider(e.type)}
            </span>,
            <code key="e" className="font-mono text-xs">
              {e.type.replace(/^polar:?/, "") || "（無）"}
            </code>,
            <code key="o" className="font-mono text-xs text-subtle">
              {e.order ?? ""}
            </code>,
            <StatusDot key="r" tone={RESULT_TONE[e.result] ?? "idle"}>
              {e.result}
            </StatusDot>,
          ])}
          empty={{ title: "還沒收到付款通知", icon: "pulse" }}
        />
      </Section>
    </>
  );
}

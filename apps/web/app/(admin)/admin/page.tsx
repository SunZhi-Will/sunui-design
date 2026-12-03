import { requireAdmin } from "@/lib/admin";
import { isTestOrder, licenseOverview, ownerEmails as readOwnerEmails, renewalPipeline } from "@/lib/admin-data";
import { eventStats } from "@/lib/events";
import { openFeedbackCount } from "@/lib/feedback";
import { installStats } from "@/lib/installs";
import {
  foundingSold,
  listAllOrders,
  sumByCurrency,
  type Order,
} from "@/lib/orders";
import { redisEnabled } from "@/lib/redis";
import { foundingState, foundingWindow } from "@/lib/site";
import { listUsers } from "@/lib/users";

import { DailyChart } from "./daily-chart";
import {
  BarList,
  DataTable,
  Funnel,
  KpiGrid,
  Notice,
  PageHeader,
  parseRange,
  pct,
  Progress,
  QueueSection,
  RangeTabs,
  Section,
  setupItems,
  SetupRequired,
  StatTile,
  StatusDot,
  type QueueItem,
} from "./ui";

export const dynamic = "force-dynamic";

// 決策門檻：reports/商業模式深度分析-2026-11-06.md
const FOUNDING_GATE = 50;

type Daily = { day: string; value: number };
type ByDay = { day: string; values: Record<string, number> }[];

/** 2N 天的每日資料（新的在前）切成本期與前期，回傳由舊到新的本期序列。 */
function split(perDay: Daily[], days: number) {
  const current = perDay.slice(0, days);
  const previous = perDay.slice(days, days * 2);
  const sum = (list: Daily[]) => list.reduce((s, d) => s + d.value, 0);
  return {
    series: [...current].reverse(),
    current: sum(current),
    previous: sum(previous),
  };
}

/** 本期（最新 N 天）各欄位加總；prefix 給定時只加以它開頭的欄位。 */
function sumPeriod(byDay: ByDay, days: number) {
  const total: Record<string, number> = {};
  for (const d of byDay.slice(0, days))
    for (const [k, v] of Object.entries(d.values))
      total[k] = (total[k] ?? 0) + v;
  return total;
}

const DENY_LABEL: Record<string, string> = {
  "401": "沒帶授權碼",
  "403": "撤銷或疑似分享",
  "429": "限流",
  "503": "授權資料讀取失敗",
};

export default async function AdminOverview({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="總覽"
      description={`近 ${days} 天，與前 ${days} 天比較。日期為 UTC；新台幣與美金分開列，不換算。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin" /> : undefined}
    />
  );

  // 沒有 Redis 就沒有任何數字：整頁收成一張「接上資料來源」的卡片，不擺一排空的數字卡
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired
          title="接上資料來源後才有數字"
          description="訂單、授權、安裝數與購買漏斗都存在 Upstash Redis。設定好下面標「未設定」的環境變數，重新部署後這裡就會出現資料。"
          items={setupItems()}
        />
      </>
    );
  }

  const [installs, events, orderList, licenses, foundingCount, userList, openFeedback] =
    await Promise.all([
      installStats(days * 2).catch(() => null),
      eventStats(days * 2).catch(() => null),
      redisEnabled()
        ? listAllOrders().catch(() => null)
        : Promise.resolve(null),
      licenseOverview(),
      redisEnabled() ? foundingSold().catch(() => null) : Promise.resolve(null),
      listUsers().catch(() => null),
      openFeedbackCount().catch(() => null),
    ]);
  // 你自己的帳號不算
  const ownerEmails = readOwnerEmails();
  const people = (userList ?? []).filter((u) => !ownerEmails.has(u.email.toLowerCase()));
  const waitlisted = people.filter((u) => u.waitlistPosition !== null);
  const userSince = Date.now() - days * 86_400_000;

  // 測試與站長自己的結帳不算
  const orders: Order[] = (orderList ?? []).filter((o) => !isTestOrder(o, ownerEmails));
  const counted = orders.filter((o) => o.status === "paid");
  // Founding 筆數以 seats:founding 計數器為準（付款加一、退款扣回，也是賣完判斷用的同一個數字）
  const founding =
    foundingCount ?? counted.filter((o) => o.plan === "founding").length;
  const sales = sumByCurrency(counted);
  // 本期建立的結帳與成功付款（SunUI 自己的訂單，結帳頁送出 email 才會建立）
  const since = Date.now() - days * 86_400_000;
  const periodOrders = orders.filter((o) => Date.parse(o.createdAt) >= since);
  const periodPaid = counted.filter(
    (o) => o.paidAt && Date.parse(o.paidAt) >= since,
  );
  const periodSales = sumByCurrency(periodPaid);
  // 新台幣（SHOPLINE）與美金（Polar）分開列，不換算
  const twd = (n: { twd: number; usd: number }) =>
    [
      `NT$${n.twd.toLocaleString("en-US")}`,
      ...(n.usd ? [`US$${n.usd.toLocaleString("en-US")}`] : []),
    ].join(" + ");

  const free = installs
    ? split(
        installs.perDay.map((d) => ({ day: d.day, value: d.installs })),
        days,
      )
    : null;
  // 一天抓超過 15 個區塊的請求者（爬蟲、目錄索引、自動測試）不算安裝；12-03 以前沒有請求者資料，只能看原始數字
  const freeRaw = installs ? installs.perDay.slice(0, days).reduce((s, d) => s + d.raw, 0) : 0;
  const freeHint = installs?.cleanSince
    ? `shadcn CLI 與 agent。${installs.cleanSince.slice(5)} 起扣掉整批抓取，原始請求 ${freeRaw}`
    : "shadcn CLI 與 agent（含整批抓取的原始數字）";
  const pro = events ? split(events.pro.perDay, days) : null;
  const intent = events ? split(events.intent.perDay, days) : null;
  const denied = events ? sumPeriod(events.deniedByDay, days) : {};
  const funnel = events ? sumPeriod(events.funnel.byDay, days) : null;
  const checkoutClicks = funnel
    ? Object.entries(funnel)
        .filter(([k]) => k.startsWith("checkout_click:"))
        .reduce((s, [, v]) => s + v, 0)
    : undefined;

  const now = new Date();
  const daysLeft = Math.max(
    0,
    Math.ceil((foundingWindow.closesAt.getTime() - now.getTime()) / 86_400_000),
  );
  const behind =
    foundingState(now) === "open" && daysLeft < 21 && founding < FOUNDING_GATE;

  const renewals = licenses.ok ? renewalPipeline(licenses.rows) : null;

  const queue: QueueItem[] = [
    {
      label: "問題回報",
      hint: "網站頁尾送進來、還沒處理的回報",
      count: openFeedback ?? 0,
      href: "/admin/feedback",
      tone: "bad",
    },
    {
      label: "待人工退款",
      hint: "付了錢但目標授權已不能延長，到金流後台退款",
      count: orders.filter((o) => o.orphan && o.status === "paid").length,
      href: "/admin/orders#renewals",
      tone: "bad",
    },
    {
      label: "扣款失敗",
      hint: "自動續扣失敗或在寬限期內，必要時寫信提醒換卡",
      count: renewals?.pastDue.length ?? 0,
      href: "/admin/orders#renewals",
    },
    {
      label: "沉睡授權",
      hint: "買了 3 天以上還沒裝過 Pro，寄一封教學信",
      count: licenses.ok ? licenses.dormant.length : 0,
      href: "/admin/licenses#dormant",
    },
    {
      label: "Founding 進度落後",
      hint: `剩 ${daysLeft} 天，距門檻 ${FOUNDING_GATE} 筆`,
      count: behind ? FOUNDING_GATE - founding : 0,
      tone: "bad",
    },
    {
      label: "授權驗證失敗",
      hint: "付費客戶裝不到 Pro，檢查 Upstash Redis 狀態",
      count: denied["503"] ?? 0,
      tone: "bad",
    },
    {
      label: "撤銷或疑似分享",
      hint: "退款撤銷，或同一把 key 一天超過 20 個 IP",
      count: denied["403"] ?? 0,
    },
  ];

  // 只缺金流時頁面照常顯示，提示一句即可
  const missing = setupItems()
    .filter((item) => !item.ok)
    .map((item) => `${item.label}（${item.unlocks}）`);
  const errors =
    redisEnabled() && (!orderList || !licenses.ok)
      ? ["讀不到 Redis 的訂單或授權資料"]
      : [];

  return (
    <>
      {header}

      {missing.length > 0 && (
        <Notice>還沒接上 {missing.join("、")}，付款相關的數字會是空的。</Notice>
      )}
      {errors.length > 0 && <Notice tone="bad">{errors.join("；")}</Notice>}

      <QueueSection items={queue} />

      <KpiGrid cols={3}>
        <StatTile
          label="帳號"
          value={userList ? people.length : "–"}
          hint={`近 ${days} 天新增 ${people.filter((u) => Date.parse(u.createdAt) >= userSince).length}`}
          href="/admin/users"
        />
        <StatTile
          label="候補名單"
          value={userList ? waitlisted.length : "–"}
          hint={`近 ${days} 天加入 ${waitlisted.filter((u) => u.waitlistAt && Date.parse(u.waitlistAt) >= userSince).length}`}
          href="/admin/users"
        />
        <StatTile
          label="待處理回報"
          value={openFeedback ?? "–"}
          tone={openFeedback ? "warn" : undefined}
          href="/admin/feedback"
        />
      </KpiGrid>

      <KpiGrid>
        <StatTile
          hero
          label="Founding 付費"
          value={
            <>
              {founding}
              <span className="text-base font-normal text-subtle">
                {" "}
                / {foundingWindow.seats}
              </span>
            </>
          }
          hint={`門檻 ${FOUNDING_GATE} 筆，截止還有 ${daysLeft} 天`}
          tone={behind ? "warn" : undefined}
          href="/admin/orders"
        >
          <Progress
            value={founding}
            max={foundingWindow.seats}
            mark={FOUNDING_GATE}
          />
        </StatTile>
        <StatTile
          hero
          label="累計銷售額"
          value={twd(sales)}
          hint={`${counted.length} 筆有效訂單；近 ${days} 天 ${twd(periodSales)}`}
          href="/admin/orders"
        />
        <StatTile
          label="授權啟用率"
          value={
            licenses.ok
              ? pct(licenses.activated.length, licenses.granted.length)
              : "–"
          }
          hint={
            licenses.ok
              ? `${licenses.activated.length} / ${licenses.granted.length} 把有效授權裝過 Pro`
              : undefined
          }
          tone={
            licenses.ok &&
            licenses.granted.length >= 5 &&
            licenses.activated.length / licenses.granted.length < 0.6
              ? "warn"
              : undefined
          }
          href="/admin/licenses"
        />
        <StatTile
          label="Pro 購買意圖"
          value={intent?.current ?? "–"}
          delta={
            intent
              ? { current: intent.current, previous: intent.previous }
              : undefined
          }
          hint="沒帶授權碼想裝 Pro"
          trend={intent?.series.map((d) => d.value)}
          href="/admin/licenses#pro-blocks"
        />
        <StatTile
          label="Pro 授權安裝"
          value={pro?.current ?? "–"}
          delta={
            pro ? { current: pro.current, previous: pro.previous } : undefined
          }
          trend={pro?.series.map((d) => d.value)}
          href="/admin/licenses"
        />
        <StatTile
          label="免費安裝"
          value={free?.current ?? "–"}
          delta={
            free
              ? { current: free.current, previous: free.previous }
              : undefined
          }
          hint={freeHint}
          trend={free?.series.map((d) => d.value)}
          href="#free-installs"
        />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="grid gap-4 lg:col-span-2">
          <Section
            title="每日趨勢"
            description="滑過長條看單日數字，方向鍵也可以逐日移動。"
          >
            <DailyChart
              series={[
                { key: "free", label: "免費安裝", values: free?.series ?? [] },
                {
                  key: "intent",
                  label: "Pro 意圖",
                  values: intent?.series ?? [],
                },
                { key: "pro", label: "Pro 安裝", values: pro?.series ?? [] },
              ]}
            />
          </Section>

          <Section
            title="授權失敗"
            description={`近 ${days} 天 Pro registry 回傳的錯誤`}
            flush
          >
            <DataTable
              columns={[
                { label: "狀態" },
                { label: "意思" },
                { label: "次數", num: true },
              ]}
              rows={Object.entries(denied)
                .sort()
                .map(([code, count]) => [
                  <StatusDot
                    key="s"
                    tone={
                      code === "503" ? "bad" : code === "401" ? "idle" : "warn"
                    }
                  >
                    {code}
                  </StatusDot>,
                  DENY_LABEL[code] ?? "",
                  count,
                ])}
              empty={{ title: "沒有失敗紀錄", icon: "check" }}
            />
          </Section>
        </div>

        <div className="grid gap-4">
          <Section
            id="funnel"
            title="購買漏斗"
            description={`近 ${days} 天，全部由本站計數`}
          >
            <Funnel
              steps={[
                {
                  label: "定價頁瀏覽",
                  value: funnel?.pricing_view ?? (funnel ? 0 : undefined),
                  source: "本站",
                },
                { label: "點結帳", value: checkoutClicks, source: "本站" },
                {
                  label: "填完 email 前往付款",
                  value: orderList ? periodOrders.length : undefined,
                  source: "結帳頁",
                },
                {
                  label: "付款成功",
                  value: orderList ? periodPaid.length : undefined,
                  source: "金流通知",
                },
              ]}
            />
          </Section>

          <Section
            id="free-installs"
            title="免費安裝排行"
            description={`近 ${days * 2} 天前 8 名${installs?.cleanSince ? `。${installs.cleanSince.slice(5)} 起扣掉整批抓取，更早的日子是原始請求數` : "，含整批抓取"}`}
          >
            <BarList
              items={(installs?.top ?? [])
                .slice(0, 8)
                .map((b) => ({ label: b.name, value: b.installs }))}
              empty={{
                title: "還沒有安裝紀錄",
                description:
                  "有人用 shadcn CLI 或 agent 裝免費 block 後會出現在這裡。",
                icon: "download",
              }}
            />
          </Section>
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";

import { formatDate, requireAdmin } from "@/lib/admin";
import { customerNames } from "@/lib/admin-data";
import { eventStats } from "@/lib/events";
import { redisEnabled } from "@/lib/redis";
import { listUsers, type AdminUser } from "@/lib/users";

import { BarList, Customer, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "使用者" };

// 2026-12-05 以前登入的沒有記錄方式：有 Google 頭像的算 Google
const VIA_LABEL: Record<string, string> = { google: "Google", email: "Email 驗證碼" };

function owners() {
  return new Set((process.env.SUNUI_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
}

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="使用者與意願"
      description="登入過的帳號、候補名單，以及看得出購買意願的訊號。你自己的帳號不算在數字裡。"
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/users" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired
          title="接上 Upstash Redis 後才有使用者資料"
          description="帳號與候補名單存在 Redis。"
          items={setupItems().filter((item) => item.label === "Upstash Redis")}
        />
      </>
    );
  }

  const [all, events, names] = await Promise.all([
    listUsers().catch(() => null),
    eventStats(days).catch(() => null),
    customerNames().catch(() => new Map<string, string>()),
  ]);
  const mine = owners();
  const users: AdminUser[] = (all ?? []).filter((u) => !mine.has(u.email.toLowerCase()));
  const since = Date.now() - days * 86_400_000;
  const waitlisted = users.filter((u) => u.waitlistPosition !== null);
  const fresh = users.filter((u) => Date.parse(u.createdAt) >= since);
  const freshWaitlist = waitlisted.filter((u) => u.waitlistAt && Date.parse(u.waitlistAt) >= since);
  const active = users.filter((u) => u.lastLoginAt && Date.parse(u.lastLoginAt) >= since);

  // 收藏是最直接的「想要哪個區塊」：每個區塊被幾個人收藏
  const saves = new Map<string, number>();
  for (const u of users) for (const name of u.saved) saves.set(name, (saves.get(name) ?? 0) + 1);
  const topSaved = [...saves.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

  const intentBlocks = Object.entries(events?.intent.byBlock ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  return (
    <>
      {header}
      {all === null && <Notice tone="bad">讀取使用者失敗，稍後重新整理。</Notice>}

      <KpiGrid cols={3}>
        <StatTile label="帳號" value={users.length} hint={`近 ${days} 天新增 ${fresh.length}`} />
        <StatTile label="候補名單" value={waitlisted.length} hint={`近 ${days} 天加入 ${freshWaitlist.length}；占帳號 ${pct(waitlisted.length, users.length)}`} />
        <StatTile label={`近 ${days} 天登入過`} value={active.length} hint="回訪的人" />
      </KpiGrid>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section title="購買意願" description={`近 ${days} 天。越往下越接近付錢。`} className="lg:col-span-1">
          <dl className="grid gap-3 text-sm">
            {[
              ["定價頁瀏覽", events?.funnel.pricingViews ?? "–", "看過價格的次數"],
              ["想裝 Pro 但沒授權", events?.intent.total ?? "–", "用 CLI 安裝 Pro 區塊被擋下（401）"],
              ["進到結帳頁", events?.funnel.checkoutEntries ?? "–", "12-10 起由瀏覽器回報，更早含爬蟲與測試"],
              ["加入候補名單", freshWaitlist.length, "登入並按下加入"],
            ].map(([label, value, hint]) => (
              <div key={String(label)} className="flex items-baseline justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                <div>
                  <dt>{label}</dt>
                  <dd className="text-xs text-[var(--faint)]">{hint}</dd>
                </div>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="最多人收藏的區塊" description="每個區塊被幾個帳號收藏（全部時間）" className="lg:col-span-1">
          <BarList
            items={topSaved.map(([name, n]) => ({ label: name, value: n }))}
            empty={{ title: "還沒有人收藏", description: "登入的人在型錄按書籤就會出現在這裡。", icon: "block" }}
          />
        </Section>

        <Section title="最多人想裝的 Pro 區塊" description={`近 ${days} 天沒授權就想安裝的次數`} className="lg:col-span-1">
          <BarList
            items={intentBlocks.map(([name, n]) => ({ label: name, value: n }))}
            empty={{ title: "這段期間沒有", icon: "block" }}
          />
        </Section>
      </div>

      <Section title="全部帳號" description={`${users.length} 個，新的在前。名字來自 Google 登入或結帳頁；用 email 驗證碼登入又沒買過的人沒有名字。`} flush>
        <DataTable
          columns={[
            { label: "客戶" },
            { label: "登入方式", hideOnMobile: true },
            { label: "建立" },
            { label: "最後登入", hideOnMobile: true },
            { label: "候補名次", num: true },
            { label: "收藏", num: true, hideOnMobile: true },
          ]}
          rows={users.map((u) => [
            <span key="e" className="flex items-center gap-2.5">
              {u.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.picture} alt="" referrerPolicy="no-referrer" className="size-7 shrink-0 rounded-full" />
              ) : (
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--line)] text-xs font-semibold uppercase">
                  {(u.name || u.email).charAt(0)}
                </span>
              )}
              <Customer email={u.email} name={u.name || names.get(u.email.toLowerCase())} />
            </span>,
            <span key="v" className="text-xs text-subtle">
              {VIA_LABEL[u.lastVia ?? (u.picture ? "google" : "")] ?? "–"}
            </span>,
            formatDate(u.createdAt),
            formatDate(u.lastLoginAt),
            u.waitlistPosition ? `#${u.waitlistPosition}` : "–",
            u.saved.length || "–",
          ])}
          empty={{ title: "還沒有人登入", description: "有人在網站登入或加入候補名單後會出現在這裡。", icon: "users" }}
        />
      </Section>
      <p className="text-xs text-[var(--faint)]">2026-11-27 加入登入以前的候補名單只存在 Resend 的「SunUI Founding Waitlist」分眾，沒有帳號，不在這頁。</p>
    </>
  );
}

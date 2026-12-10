import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin";
import { isLanding, isSiteLocale, isSource, LANDING_LABEL, LANDINGS, LOCALE_LABEL, SITE_LOCALES, SOURCE_LABEL, type SiteLocale } from "@/lib/attribution";
import { audienceStats, type Device } from "@/lib/events";
import { redisEnabled } from "@/lib/redis";

import { DailyChart } from "../daily-chart";
import { BarList, DataTable, KpiGrid, Notice, PageHeader, parseRange, pct, RangeTabs, Section, setupItems, SetupRequired, StatTile } from "../ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "受眾" };

/** 這一天起才記語系、裝置、國家與時段。 */
const TRACKING_SINCE = "2026-12-10";
/** 時段換成台灣時間顯示（UTC+8）。 */
const TZ_OFFSET = 8;

const DEVICES: Device[] = ["mobile", "tablet", "desktop"];
const DEVICE_LABEL: Record<Device, string> = { mobile: "手機", tablet: "平板", desktop: "桌機" };
const BROWSER_LANG_LABEL: Record<string, string> = {
  en: "英文",
  "zh-TW": "繁體中文",
  "zh-CN": "簡體中文",
  ja: "日文",
  ko: "韓文",
  es: "西班牙文",
  fr: "法文",
  de: "德文",
  pt: "葡萄牙文",
  ru: "俄文",
  vi: "越南文",
  th: "泰文",
  id: "印尼文",
  other: "其他語言",
  unknown: "沒有送語言",
};
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

/** 取出某個前綴的欄位：`loc:ja` → { ja: n }。 */
function pick(total: Record<string, number>, prefix: string) {
  const out: Record<string, number> = {};
  for (const [field, n] of Object.entries(total)) if (field.startsWith(prefix)) out[field.slice(prefix.length)] = n;
  return out;
}

function sum(record: Record<string, number>) {
  return Object.values(record).reduce((s, n) => s + n, 0);
}

const countryName = (() => {
  try {
    const names = new Intl.DisplayNames(["zh-TW"], { type: "region" });
    // 「中國香港特別行政區」這類全名太長，縮成常用名
    return (code: string) => (names.of(code) ?? code).replace(/^中國(香港|澳門)特別行政區$/, "$1");
  } catch {
    return (code: string) => code;
  }
})();

export default async function AdminAudience({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const days = parseRange((await searchParams).days);
  const header = (
    <PageHeader
      title="受眾"
      description={`近 ${days} 天。一個瀏覽器工作階段算一次造訪；語系看網址，瀏覽器語言看 Accept-Language，國家來自 Cloudflare。${TRACKING_SINCE} 起才有資料。`}
      actions={redisEnabled() ? <RangeTabs value={days} basePath="/admin/audience" /> : undefined}
    />
  );
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才有受眾資料" description="造訪的語系、裝置與國家都存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }

  const [stats, before] = await Promise.all([audienceStats(days).catch(() => null), audienceStats(days * 2).catch(() => null)]);
  if (!stats) {
    return (
      <>
        {header}
        <Notice tone="bad">讀不到 Redis 的受眾資料。</Notice>
      </>
    );
  }

  const locales = pick(stats.total, "loc:");
  const devices = pick(stats.total, "dev:");
  const countries = pick(stats.total, "cty:");
  const browserLangs = pick(stats.total, "bl:");
  const hours = pick(stats.total, "hr:");
  const visits = sum(locales);

  // 前期：2N 天總和扣掉本期
  const prevVisits = before ? sum(pick(before.total, "loc:")) - visits : 0;
  const mobile = devices.mobile ?? 0;
  const nonEnglish = visits - (locales.en ?? 0);

  // 每日造訪（由舊到新），以及星期分布
  const daily = [...stats.daily].reverse().map((d) => ({ day: d.day, value: sum(pick(d.values, "loc:")) }));
  const mobileDaily = [...stats.daily].reverse().map((d) => ({ day: d.day, value: d.values["dev:mobile"] ?? 0 }));
  const weekday = Array.from({ length: 7 }, () => 0);
  for (const d of daily) weekday[new Date(`${d.day}T00:00:00Z`).getUTCDay()] += d.value;

  // 時段：UTC 小時轉台灣時間
  const local = Array.from({ length: 24 }, () => 0);
  for (const [h, n] of Object.entries(hours)) local[(Number(h) + TZ_OFFSET) % 24] += n;
  const peak = Math.max(1, ...local);

  // 語系落差：瀏覽器是這個語言的人，實際看了哪一版網址
  const pairs = pick(stats.total, "bg:");
  const gapRows = SITE_LOCALES.map((loc) => {
    const seen: Record<string, number> = {};
    for (const [field, n] of Object.entries(pairs)) {
      const [browser, page] = field.split("|");
      if (browser === loc) seen[page] = (seen[page] ?? 0) + n;
    }
    const all = sum(seen);
    const matched = seen[loc] ?? 0;
    const other = Object.entries(seen)
      .filter(([page]) => page !== loc)
      .sort((a, b) => b[1] - a[1])[0];
    return { loc, all, matched, missed: all - matched, other };
  }).filter((r) => r.all > 0);

  // 落地頁 × 裝置
  const landingDevice = pick(stats.total, "ld:");
  const landingRows = LANDINGS.map((landing) => {
    const row = Object.fromEntries(DEVICES.map((d) => [d, landingDevice[`${landing}|${d}`] ?? 0])) as Record<Device, number>;
    return { landing, row, total: sum(row) };
  }).filter((r) => r.total > 0);

  // 來源 × 語系
  const sourceLocale = pick(stats.total, "sl:");
  const bySource = new Map<string, Record<SiteLocale, number>>();
  for (const [field, n] of Object.entries(sourceLocale)) {
    const [source, loc] = field.split("|");
    if (!isSource(source) || !isSiteLocale(loc)) continue;
    const row = bySource.get(source) ?? { en: 0, "zh-TW": 0, "zh-CN": 0, ja: 0 };
    row[loc] += n;
    bySource.set(source, row);
  }
  const sourceRows = [...bySource.entries()].sort((a, b) => sum(b[1]) - sum(a[1]));

  return (
    <>
      {header}
      {visits === 0 && <Notice>還沒有資料。{TRACKING_SINCE} 部署後，新的造訪才會帶語系、裝置與國家。</Notice>}

      <KpiGrid>
        <StatTile label="造訪" value={visits} delta={prevVisits > 0 ? { current: visits, previous: prevVisits } : undefined} trend={daily.map((d) => d.value)} />
        <StatTile label="手機占比" value={pct(mobile, visits)} hint={`${mobile} 次手機、${devices.tablet ?? 0} 次平板`} trend={mobileDaily.map((d) => d.value)} />
        <StatTile label="非英文頁" value={pct(nonEnglish, visits)} hint="落在 zh-TW、zh-CN、ja 網址的造訪" />
        <StatTile label="國家與地區" value={Object.keys(countries).length} hint={Object.keys(countries).length ? `最多：${countryName(Object.entries(countries).sort((a, b) => b[1] - a[1])[0][0])}` : undefined} />
      </KpiGrid>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Section className="lg:col-span-2" title="每日" description="滑過長條看單日數字。">
          <DailyChart
            series={[
              { key: "visits", label: "造訪", values: daily },
              { key: "mobile", label: "手機", values: mobileDaily },
            ]}
          />
        </Section>
        <Section title="裝置">
          <BarList items={DEVICES.map((d) => ({ label: DEVICE_LABEL[d], value: devices[d] ?? 0, extra: pct(devices[d] ?? 0, visits) }))} />
        </Section>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Section title="網址語系" description="訪客最後看的是哪一版">
          <BarList items={SITE_LOCALES.map((l) => ({ label: LOCALE_LABEL[l], value: locales[l] ?? 0, extra: pct(locales[l] ?? 0, visits) }))} />
        </Section>
        <Section title="瀏覽器語言" description="訪客自己慣用的語言">
          <BarList
            items={Object.entries(browserLangs)
              .sort((a, b) => b[1] - a[1])
              .map(([lang, n]) => ({ label: BROWSER_LANG_LABEL[lang] ?? lang, value: n, extra: pct(n, visits) }))}
            empty={{ title: "還沒有資料", icon: "globe" }}
          />
        </Section>
        <Section title="國家與地區" description="前 12 名">
          <BarList
            items={Object.entries(countries)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 12)
              .map(([code, n]) => ({ label: countryName(code), value: n, extra: pct(n, visits) }))}
            empty={{ title: "還沒有資料", description: "國家碼要透過 Cloudflare 才有，本機開發不會出現。", icon: "globe" }}
          />
        </Section>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Section className="lg:col-span-2" title="時段" description="台灣時間，每小時的造訪。發文、排程寄信挑高峰前一小時。">
          <div className="flex h-36 items-end gap-[3px]" role="img" aria-label="每小時造訪長條圖">
            {local.map((n, h) => (
              <div key={h} className="group/bar flex h-full flex-1 flex-col justify-end" title={`${String(h).padStart(2, "0")}:00 · ${n}`}>
                <div className="rounded-t-sm bg-fg/70 transition-colors group-hover/bar:bg-fg" style={{ height: `${Math.max(n ? 3 : 1, (n / peak) * 100)}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-subtle tabular-nums">
            {[0, 6, 12, 18, 23].map((h) => (
              <span key={h}>{String(h).padStart(2, "0")}</span>
            ))}
          </div>
        </Section>
        <Section title="星期" description="UTC 日期">
          <BarList items={WEEKDAYS.map((label, i) => ({ label: `星期${label}`, value: weekday[i] }))} />
        </Section>
      </div>

      <Section className="mt-4" title="語系落差" description="瀏覽器設成這個語言、卻沒看這一版網址的人：可能沒發現有翻譯，或語系切換不夠明顯。比例高就先檢查自動導向與切換鈕。" flush>
        <DataTable
          columns={[{ label: "瀏覽器語言" }, { label: "造訪", num: true }, { label: "看對應語系", num: true }, { label: "看別的語系", num: true }, { label: "錯過比例", num: true }, { label: "多半看了", hideOnMobile: true }]}
          rows={gapRows.map((r) => [
            BROWSER_LANG_LABEL[r.loc] ?? r.loc,
            r.all,
            r.matched,
            r.missed,
            pct(r.missed, r.all),
            r.other ? `${isSiteLocale(r.other[0]) ? LOCALE_LABEL[r.other[0]] : r.other[0]}（${r.other[1]}）` : "–",
          ])}
          empty={{ title: "還沒有資料", icon: "globe" }}
        />
      </Section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Section title="落地頁 × 裝置" description="哪一頁的手機訪客最多，就先檢查那一頁的手機版。" flush>
          <DataTable
            columns={[{ label: "落地頁" }, ...DEVICES.map((d) => ({ label: DEVICE_LABEL[d], num: true })), { label: "手機占比", num: true }]}
            rows={landingRows.map((r) => [isLanding(r.landing) ? LANDING_LABEL[r.landing] : r.landing, ...DEVICES.map((d) => r.row[d]), pct(r.row.mobile, r.total)])}
            empty={{ title: "還沒有資料", icon: "globe" }}
          />
        </Section>
        <Section title="來源 × 語系" description="各管道帶來的人看哪一版，決定在哪裡用哪種語言宣傳。" flush>
          <DataTable
            columns={[{ label: "來源" }, ...SITE_LOCALES.map((l) => ({ label: l, num: true }))]}
            rows={sourceRows.map(([source, row]) => [SOURCE_LABEL[source as keyof typeof SOURCE_LABEL] ?? source, ...SITE_LOCALES.map((l) => row[l])])}
            empty={{ title: "還沒有資料", icon: "globe" }}
          />
        </Section>
      </div>
    </>
  );
}

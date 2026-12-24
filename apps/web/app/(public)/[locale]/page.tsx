import type { Metadata } from "next";
import Link from "@/components/locale-link";
import type { ReactNode } from "react";

import { AgentSteps } from "@/components/agent-steps";
import { Command } from "@/components/command";
import { HeroCompare } from "@/components/hero-compare";
import { InteractionWall } from "@/components/interaction-wall";
import { HeroCloud } from "@/components/home/hero-cloud";
import { ClosingCloud, CountUp, MotionBento } from "@/components/home/motion-bento";
import { CatalogBand, type BandCard } from "@/components/home/catalog-band";
import { LivePreview } from "@/components/live-preview";
import { WaitlistForm } from "@/components/waitlist-form";
import { buildCatalogItems } from "@/lib/catalog-items";
import homeCards from "@/content/home-cards.json";
import homeCardsMedia from "@/content/cards-media.json";
import { getI18n } from "@/lib/i18n-server";
import { format, type Locale } from "@/lib/i18n";
import { initLocale, localeAlternates, type LocaleParams } from "@/lib/locale-params";
import { intlLocale } from "@/lib/messages";
import { anyCheckoutReady } from "@/lib/payments";
import { getItems, installCommand } from "@/lib/registry";
import { foundingState, foundingWindow } from "@/lib/site";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

/*
 * 首頁（2026-11-20 從零重做）。規則見 SITE-MOTION.md §6，由來見 reports/首頁從零重做深度分析-2026-11-20.md。
 * 一個內容寬度用到底（layout 的 max-w-6xl），只有跑馬燈和開場的背景衝出去。格子一律對齊、等間距、不重疊。
 * 展示的都是真的區塊，而且是挑過的：縮到卡片大小還好看的那些。
 */

// 「在這裡直接試」：第一張佔兩格寬，其餘四張等寬
const PLAY = ["depth-hero", "orbit-gallery", "compare-slider", "book-3d", "hotspots"];
// 動效庫格子用到的五套免費動效庫
const MOTION = ["background-effects", "text-effects", "chart-effects", "button-effects", "svg-effects"];

// 創始方案的日期與開賣狀態會變，每小時重新產生（只有這頁，理由見 layout.tsx）
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  await initLocale(params);
  const { locale, m } = await getI18n();
  return { alternates: localeAlternates(locale, "/"), title: { absolute: m.home.metaTitle }, description: m.meta.siteDescription };
}

// 漸層字：一個畫面一處，鈷藍由深到淺（同一個色相，和價格頁一致，見 reports/色系全面優化深度分析-2026-11-22.md），沒有 background-clip 支援時退回實色鈷藍。規則見 DESIGN.md 第 2 節
const GRADIENT_WORD =
  "text-accent supports-[background-clip:text]:bg-[linear-gradient(100deg,#1f4fd6,#4d86ff)] dark:supports-[background-clip:text]:bg-[linear-gradient(100deg,#7aa2ff,#b3caff)] supports-[background-clip:text]:bg-clip-text supports-[background-clip:text]:text-transparent";

const SECTION = "mt-28 sm:mt-40";
// 首頁開場的 AI 工具列：只列 /docs/ai-agents 有寫到、實際支援的
const aiTools = ["Claude Code", "Cursor", "Codex", "v0", "Lovable", "Bolt"];

// 型錄搬到 /blocks 之前掛在首頁的舊篩選網址（?q=、?series= …）改由 next.config.ts 的 redirects 轉過去，
// 這一頁才能靜態產生
export default async function HomePage({ params }: { params: LocaleParams }) {
  await initLocale(params);
  const { locale, m } = await getI18n();
  const all = getItems();
  const items = buildCatalogItems(all, locale);
  const pick = (names: string[]) => names.flatMap((name) => items.filter((item) => item.name === name && !("variant" in item)).slice(0, 1));
  // 帶狀型錄的卡片：名單與取景在 content/home-cards.json，Pro 資料夾不在時 Pro 那段整段不出現
  const toCards = (list: { name: string; kind: string }[]): BandCard[] =>
    list.flatMap(({ name, kind }) => {
      // 效果庫在型錄裡一種樣式一張卡，這裡要整套的名稱（libraryTitle）
      const item = items.find((entry) => entry.name === name);
      if (!item) return [];
      const title = String("libraryTitle" in item ? item.libraryTitle : item.title);
      const media = (homeCardsMedia as Record<string, { av1?: boolean }>)[name];
      return [{ name, kind, title, pro: item.meta.tier === "pro", av1: media?.av1 }];
    });
  const proCards = toCards(homeCards.pro);
  const freeCards = toCards(homeCards.free);

  const proCount = all.filter((item) => item.meta.tier === "pro").length;
  const motionCount = all.filter((item) => item.meta.series === "motion").length;
  const firstFree = all.find((item) => item.meta.tier === "free");
  const play = pick(PLAY);
  // 動效庫在型錄裡是一種樣式一張卡，這裡要的是整套的名稱
  const motionLibs = Object.fromEntries(
    MOTION.flatMap((name) => {
      const item = items.find((entry) => entry.name === name);
      return item ? [[name, { name, title: String("libraryTitle" in item ? item.libraryTitle : item.title) }]] : [];
    }),
  );
  const stats = [all.length, motionCount, proCount, 4];
  const t = m.home.sections;
  const s = m.home.hero.showcase;
  const browseLabel = format(m.home.hero.browse, { n: all.length });
  const previewLabel = (title: string) => format(m.catalog.livePreview, { title });
  const b = m.home.bands;
  const freeCount = all.length - proCount;
  const bandCopy = { all: b.all, preview: b.preview, pro: m.tier.pro, free: m.tier.free, filter: b.filter };
  const founding = foundingState();
  // 部署時產生頁面的環境沒有金流金鑰，會誤判成還沒開賣而留著候補表單：建置時一律當作已開賣（同 pricing/page.tsx）
  const salesOpen = process.env.NEXT_PHASE === "phase-production-build" || anyCheckoutReady();
  const day = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", day: "numeric", timeZone: "Asia/Taipei" });
  const chip =
    founding === "closed"
      ? undefined
      : {
          text:
            founding === "upcoming"
              ? format(m.home.hero.chipUpcoming, { opens: day.format(foundingWindow.opensAt) })
              : format(m.home.hero.chipOpen, { closes: day.format(new Date(foundingWindow.closesAt.getTime() - 1)) }),
          href: founding === "upcoming" ? "/pricing#waitlist" : "/pricing",
        };

  return (
    <>
      {/* 開場：標題後面是一整團會轉、會變形、可以拖的點雲（免費區塊 point-cloud）。文字那一層不接事件，讓點雲拖得到 */}
      <section aria-labelledby="home-title" className="relative mx-[calc(50%-50vw)] flex min-h-[560px] flex-col items-center justify-center overflow-hidden px-4 pt-8 pb-14 text-center sm:px-6">
        <div className="absolute top-1/2 left-1/2 aspect-square w-[185vw] max-w-none sm:w-[max(110vh,900px)] -translate-x-1/2 -translate-y-1/2">
          <HeroCloud label={s.cloud} />
        </div>
        {/* 文字後面的暗區：點雲在標題四周，不壓在字上 */}
        <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[150vw] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,var(--bg)_62%,transparent)] sm:h-[430px] sm:w-[min(820px,120vw)] sm:bg-[radial-gradient(closest-side,var(--bg)_35%,transparent)]" />
        <div className="pointer-events-none relative [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          {chip && (
            <Link
              href={chip.href}
              className="group inline-flex items-center gap-2 rounded-full bg-card py-1 pr-3 pl-2 text-[13px] font-medium text-subtle shadow-e1 transition-colors hover:text-fg"
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-fg" />
              {chip.text}
              <Arrow className="size-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
          <h1 id="home-title" className="mx-auto mt-5 max-w-4xl text-[clamp(40px,5.4vw,72px)] leading-[1.08] font-semibold tracking-[-0.035em] text-balance [word-break:auto-phrase]">
            {m.home.title}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-pretty text-subtle">{m.home.hero.sub}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/blocks" className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-[15px] font-semibold btn-primary">
              {browseLabel}
              <Arrow className="size-4" />
            </Link>
            <Link href="/pricing" className="inline-flex h-11 items-center rounded-lg px-5 text-[15px] font-medium btn-secondary">
              {m.home.hero.proCta}
            </Link>
          </div>
          {firstFree && (
            <div className="pointer-events-auto mx-auto mt-5 max-w-xl text-left" aria-label={m.home.hero.install}>
              <Command value={installCommand(firstFree)} />
            </div>
          )}
          {/* 2026-12-10（參考 Kites Motion）：說清楚能直接交給哪些 AI 工具。都是實際支援的：MCP 與 skill 給寫程式的 agent，建站提示詞給 Lovable、v0、Bolt */}
          <div className="mt-5">
            <p className="text-[11px] font-medium tracking-[0.12em] text-subtle uppercase">{m.home.hero.aiTools}</p>
            <ul className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {aiTools.map((tool) => (
                <li key={tool}>
                  <Link href="/docs/ai-agents" className="inline-block rounded-full bg-card px-3 py-1 text-[13px] text-subtle shadow-e1 transition-colors hover:text-fg">
                    {tool}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link
          href="/blocks/point-cloud"
          className="absolute bottom-5 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-card/80 px-3 py-1 font-mono text-[11px] whitespace-nowrap text-subtle shadow-e1 transition-colors hover:text-fg"
        >
          {s.cloudHint}
          <Arrow className="size-3" />
        </Link>
      </section>

      {/* 帶狀型錄：Pro 一段、免費一段，同一個公式（眉標、標題、篩選、三欄卡片、看全部）。見 components/home/catalog-band.tsx */}
      {proCards.length > 0 && (
        <CatalogBand
          id="pro-band-title"
          lead
          eyebrow={format(b.proEyebrow, { n: proCount })}
          title={
            <>
              {b.proTitle}
              <span className={GRADIENT_WORD}>{b.proTitleAccent}</span>
            </>
          }
          sub={b.proSub}
          cards={proCards}
          kinds={b.kinds}
          copy={bandCopy}
          more={{ href: "/blocks?tier=pro", label: format(b.proMore, { n: proCount }) }}
          extra={
            chip && (
              <Link
                href={chip.href}
                className="group/card flex aspect-[16/10] flex-col justify-between rounded-xl bg-card p-6 shadow-e1 transition-shadow duration-200 hover:shadow-e2"
              >
                <span className="font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">{chip.text}</span>
                <span>
                  <span className="block text-xl font-semibold tracking-[-0.02em] text-balance text-fg">{b.foundingTitle}</span>
                  <span className="mt-2 block text-sm text-subtle">{b.foundingSub}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-fg">
                  {m.common.seePricing}
                  <Arrow className="size-3.5 transition-transform duration-300 ease-site group-hover/card:translate-x-0.5" />
                </span>
              </Link>
            )
          }
        />
      )}
      <CatalogBand
        id="free-band-title"
        eyebrow={format(b.freeEyebrow, { n: freeCount })}
        title={b.freeTitle}
        sub={b.freeSub}
        cards={freeCards}
        kinds={b.kinds}
        copy={bandCopy}
        more={{ href: "/blocks?tier=free", label: format(b.freeMore, { n: freeCount }) }}
      />

      {/* 數字：一排四個。2026-12-25 從開場下方移到兩段型錄後面，讓第一個畫面先看到成品 */}
      <section aria-label={m.home.stats.label} className="mt-28 sm:mt-40">
        <dl className="grid grid-cols-2 gap-y-10 border-y border-line py-10 md:grid-cols-4 md:divide-x md:divide-line md:py-12">
          {stats.map((value, i) => (
            <div key={i} className="flex flex-col items-center gap-2 px-4 text-center">
              <dt className="order-2 text-sm text-subtle">{s.stats[i]}</dt>
              <dd className="order-1 text-4xl font-semibold tracking-[-0.03em] tabular-nums sm:text-5xl">
                <CountUp value={value} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 動效庫：每一格是一套免費動效庫正在跑，直接引入元件 */}
      <section aria-labelledby="motion-title" className={SECTION}>
        <SectionHead id="motion-title" title={s.motionTitle} sub={s.motionSub}>
          <Link href="/blocks?series=motion" className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-medium btn-secondary">
            {format(s.motionCta, { n: motionCount })}
            <Arrow className="size-3.5" />
          </Link>
        </SectionHead>
        <MotionBento
          libs={motionLibs}
          note={m.tier.free}
          copy={{ prefix: s.motionPrefix, words: s.motionWords, buttons: s.motionButtons, chart: m.home.hero.wall.chart.title, days: m.home.hero.wall.chart.days }}
        />
      </section>

      {/* 微互動牆：二十個免費區塊各自在跑，每格是一個小情境。規劃見 reports/微互動同屏牆深度分析-2026-11-22.md */}
      <section aria-labelledby="wall-title" className={SECTION}>
        <SectionHead id="wall-title" title={m.wall.title} sub={m.wall.lead} />
        <div className="mt-10">
          <InteractionWall copy={m.wall} locale={locale} proNames={all.filter((i) => i.meta.tier === "pro").map((i) => i.name)} />
        </div>
      </section>

      {/* 在這裡直接試：真的區塊在跑。上排一大一小，下排三張 */}
      {play.length > 0 && (
        <section aria-labelledby="play-title" className={SECTION}>
          <SectionHead id="play-title" title={s.playTitle} sub={s.playSub}>
            <Link href="/blocks" className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-medium btn-secondary">
              {format(t.catalog.cta, { n: all.filter((item) => item.meta.catalog !== "hidden").length })}
              <Arrow className="size-3.5" />
            </Link>
          </SectionHead>
          <ul className="mt-10 grid gap-x-4 gap-y-8 md:grid-cols-6">
            {play.map((item, i) => (
              <Tile
                key={item.name}
                name={item.name}
                title={item.title}
                note={m.tier[item.meta.tier]}
                poster={item.poster}
                locale={locale}
                previewLabel={previewLabel(item.title)}
                className={cn(i === 0 ? "md:col-span-4" : "md:col-span-2", i > 2 && "hidden md:block")}
                frame={i < 2 ? "h-[280px] md:h-[440px]" : "h-[280px] md:h-[340px]"}
              />
            ))}
          </ul>
        </section>
      )}

      {/* 差在哪裡：左邊三句話，右邊對照示範 */}
      <section aria-labelledby="compare-title" className={cn(SECTION, "grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.1fr]")}>
        <div>
          <h2 id="compare-title" className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
            {t.compare}
          </h2>
          <p className="mt-4 max-w-md text-lg text-pretty text-subtle">{s.compareSub}</p>
          <ul className="mt-9 divide-y divide-line border-y border-line">
            {m.home.reasons.map((reason) => (
              <li key={reason.title} className="flex items-center gap-3.5 py-4 text-[15px] font-medium">
                <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                {reason.title}
              </li>
            ))}
          </ul>
        </div>
        <div aria-label={m.home.compare.label}>
          <HeroCompare m={{ ...m.home.compare, caption: "" }} />
        </div>
      </section>

      {/* 交給 agent：現成的三步示範（自己帶標題） */}
      <div className="mt-4 sm:mt-16">
        <AgentSteps m={m.home.agent} />
      </div>

      {/* 價格與創始會員 */}
      <section
        aria-labelledby="pro-title"
        className={cn(SECTION, "grid gap-10 rounded-2xl bg-card p-8 shadow-e2 sm:p-12 md:items-center dark:bg-[#131313]", !salesOpen && "md:grid-cols-[1.2fr_1fr]")}
      >
        <div>
          <h2 id="pro-title" className="text-3xl font-semibold tracking-[-0.025em] text-balance [word-break:auto-phrase] sm:text-4xl">
            {m.home.proTitle}
          </h2>
          <p className="mt-4 text-pretty text-subtle">{m.home.proBody(proCount)}</p>
          <Link href="/pricing" className="mt-7 inline-flex h-11 items-center gap-2 rounded-lg px-5 text-[15px] font-semibold btn-primary">
            {m.common.seePricing}
            <Arrow className="size-4" />
          </Link>
        </div>
        {/* 開賣後不再收候補，只留看價格的按鈕 */}
        {!salesOpen && (
          <div>
            <p className="mb-3 text-sm font-medium">{m.common.launchUpdates}</p>
            <WaitlistForm source="home" messages={m.waitlist} />
          </div>
        )}
      </section>

      {/* 收尾 */}
      <section aria-labelledby="closing-title" className={cn(SECTION, "text-center")}>
        <ClosingCloud label="SunUI" />
        <h2 id="closing-title" className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-balance [word-break:auto-phrase] sm:text-5xl">
          {t.closing.title}
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/blocks" className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-[15px] font-semibold btn-primary">
            {browseLabel}
            <Arrow className="size-4" />
          </Link>
          <Link href="/pricing" className="inline-flex h-11 items-center rounded-lg px-5 text-[15px] font-medium btn-secondary">
            {m.home.hero.getPro}
          </Link>
        </div>
      </section>
    </>
  );
}

/** 段落開頭：靠左的標題、下面一行灰字，右邊最多一個動作 */
function SectionHead({ id, title, sub, children }: { id: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div>
        <h2 id={id} className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
          {title}
        </h2>
        {sub && <p className="mt-3 max-w-xl text-lg text-pretty text-subtle">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

/** 一格：上面是真的區塊在跑，下面一行名稱。frame 是預覽框的高度 */
function Tile({
  name,
  title,
  note,
  poster,
  locale,
  previewLabel,
  className,
  frame,
  mode,
}: {
  name: string;
  title: string;
  note: string;
  poster?: boolean;
  locale: Locale;
  previewLabel: string;
  className?: string;
  frame: string;
  mode?: "card" | "sheet";
}) {
  return (
    <li className={className}>
      <div className={cn("relative overflow-hidden rounded-2xl bg-[#f4f4f4] shadow-e1 dark:bg-[#131313]", frame)}>
        <LivePreview name={name} mode={mode} poster={poster ? mediaUrl(`/og/blocks/${name}.jpg`) : undefined} title={previewLabel} locale={locale} />
      </div>
      <div className="mt-3.5 flex items-center justify-between gap-4 text-sm">
        <Link href={`/blocks/${name}`} className="truncate font-medium underline-offset-4 hover:underline">
          {title}
        </Link>
        <span className="shrink-0 text-subtle">{note}</span>
      </div>
    </li>
  );
}

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

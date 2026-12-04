import type { Metadata } from "next";

import Link from "@/components/locale-link";

import { PlanCompare, type CompareRow } from "@/components/plan-compare";
import { Accordion, Countdown, LiveFrame, Reveal } from "@/components/pricing/motion-bits";
import { type Plan, PricingPlans } from "@/components/pricing-plans";
import { SavingsCalculator } from "@/components/savings-calculator";
import { ViewBeacon } from "@/components/view-beacon";
import { WaitlistForm } from "@/components/waitlist-form";
import { checkoutCopy } from "@/lib/checkout-copy";
import { getI18n } from "@/lib/i18n-server";
import { intlLocale } from "@/lib/messages";
import { foundingSoldCached } from "@/lib/orders";
import { anyCheckoutReady, paymentOptions } from "@/lib/payments";
import { getItems } from "@/lib/registry";
import { seriesOf } from "@/lib/series";
import { shoplineRecurringReady } from "@/lib/shopline";
import { foundingState, foundingWindow, planPrice, prices, pricesTwd } from "@/lib/site";
import { cn } from "@/lib/utils";
import { initLocale, localeAlternates, type LocaleParams } from "@/lib/locale-params";

/**
 * 價格頁的金額色調。2026-11-22 色系統一：網站鈷藍由深到淺（同一個色相），省下的錢用統一的成功綠。
 * 淺色模式用較深的色階，白底上才讀得清楚；深色模式用較亮的色階。
 */
const PRICE_TONE =
  "[--price-angle:135deg] [--price-a:#1f4fd6] [--price-b:#4d86ff] [--tone:#2f6bff] [--tone-fg:#ffffff] [--tone-glow:rgb(47_107_255/0.08)] [--save:#1f9d55] dark:[--price-a:#7aa2ff] dark:[--price-b:#b3caff] dark:[--tone:#7aa2ff] dark:[--tone-fg:#0a0a0a] dark:[--tone-glow:rgb(122_162_255/0.12)] dark:[--save:#4cd68a]";

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  await initLocale(params);
  const { locale, m } = await getI18n();
  return { alternates: localeAlternates(locale, "/pricing"), title: m.pricing.metaTitle, description: m.pricing.metaDescription };
}

// Founding member 的開賣狀態依日期變化，每小時重新產生
export const revalidate = 3600;

/**
 * 價格頁（2026-11-28 改版，參考 Raycast、Linear、Aceternity、Framer 的價格頁）。
 * 由上到下：開場（兩行標題、沒有標點）→ 創始會員（倒數）→ 方案（推薦卡抬高、珠光邊框）→ 保障 → 比較表 → 計算機 → FAQ → 收尾。
 */
export default async function PricingPage({ params }: { params: LocaleParams }) {
  await initLocale(params);
  const { locale, m } = await getI18n();
  const t = m.pricing;
  const dateFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    month: "short",
    day: "numeric",
    timeZone: "Asia/Taipei",
  });
  const state = foundingState();
  // 金流設定好並開賣（SUNUI_SALES_OPEN）才開放結帳；否則按鈕導到 waitlist。
  // 這頁在 Docker 建置時先產生一次，那時沒有金流金鑰：建置時一律當作開賣，按鈕連到 /go/checkout/*，
  // 那支路由在執行時才檢查，沒開賣就導回 #waitlist。執行時重新產生（revalidate）才用真的設定。
  // 2026-12-02 到 12-05 正式站定價頁因此卡在建置時的候補名單版，整頁沒有購買按鈕。
  const building = process.env.NEXT_PHASE === "phase-production-build";
  const canBuy = building || anyCheckoutReady();
  const pay = paymentOptions();
  // 訂閱要能綁卡自動扣款：新台幣要有 SHOPLINE_CLIENT_KEY（內嵌式 SDK），美金要有 Polar
  const canSubscribe = building || (pay.twd && shoplineRecurringReady()) || pay.usd;
  const canSubscribeTeam = building || (pay.twd && shoplineRecurringReady()) || paymentOptions("teamYearly").usd;
  const proCount = getItems("pro").length;
  const freeItems = getItems("free");
  const motionCount = freeItems.filter((item) => seriesOf(item) === "motion").length;
  const freeCount = freeItems.length - motionCount;
  // 開賣前整頁只留一個候補表單：創始方案區塊有表單時用它，否則才在下方放一個
  const foundingHasForm = state !== "closed" && !(state === "open" && canBuy);
  const waitlistCta =
    state === "upcoming"
      ? { label: t.opensCta(dateFormat.format(foundingWindow.opensAt)), href: "#waitlist" }
      : { label: t.joinWaitlist, href: "#waitlist" };

  const proPrice = planPrice("pro", locale);
  const teamPrice = planPrice("team", locale);
  const foundingPrice = planPrice("founding", locale);
  const { billedInTwd, billedBoth, chargedInUsd, priceGuard, subscribe: sub, planName } = checkoutCopy(locale);
  const billingNote = pay.twd && pay.usd ? billedBoth : pay.usd ? chargedInUsd : billedInTwd;

  // 年訂省多少依介面主要幣別計算，和畫面上的數字對得起來
  const twdFirst = locale === "zh-TW";
  const yearlySave = twdFirst
    ? Math.round((1 - pricesTwd.yearly / (pricesTwd.monthly * 12)) * 100)
    : Math.round((1 - prices.yearly / (prices.monthly * 12)) * 100);
  const freePlan: Plan = {
    name: t.free.name,
    price: twdFirst ? "NT$0" : "$0",
    note: t.free.note,
    features: t.free.features(freeCount, motionCount),
    cta: { label: m.common.browseBlocks, href: "/blocks" },
  };
  const subscriptionFeatures = [...sub.features, t.pro.features[2], t.pro.features[3]];
  const monthly = planPrice("monthly", locale);
  const yearly = planPrice("yearly", locale);
  const teamYearly = planPrice("teamYearly", locale);
  const subscriptionCards: Plan[] = [
    freePlan,
    {
      name: planName.monthly,
      price: monthly.primary,
      per: sub.perMonth,
      secondary: monthly.secondary,
      note: sub.monthlyNote,
      features: subscriptionFeatures,
      cta: canSubscribe ? { label: sub.cta, href: "/go/checkout/monthly" } : waitlistCta,
    },
    {
      name: planName.yearly,
      price: yearly.primary,
      per: sub.perYear,
      // 劃線對照：月訂乘 12，是真的價格
      anchor: twdFirst ? `NT$${(pricesTwd.monthly * 12).toLocaleString("en-US")}` : `US$${prices.monthly * 12}`,
      secondary: yearly.secondary,
      note: sub.yearlyNote,
      badge: sub.yearlySave(yearlySave),
      highlight: true,
      features: subscriptionFeatures,
      cta: canSubscribe ? { label: sub.cta, href: "/go/checkout/yearly" } : waitlistCta,
    },
    {
      name: t.team.name,
      price: teamYearly.primary,
      per: sub.perYear,
      secondary: teamYearly.secondary,
      note: t.teamYearly.note,
      features: [...t.team.features, sub.features[2]],
      cta: canSubscribeTeam ? { label: t.teamYearly.cta, href: "/go/checkout/teamYearly" } : waitlistCta,
    },
  ];

  const proUpdatePrice = planPrice("proUpdate", locale).primary;
  const oneTimeCards: Plan[] = [
    freePlan,
    {
      name: t.pro.name,
      price: proPrice.primary,
      secondary: proPrice.secondary,
      note: t.pro.note,
      highlight: true,
      guard:
        canBuy && state === "upcoming"
          ? priceGuard(dateFormat.format(foundingWindow.opensAt), planPrice("founding", locale).primary)
          : undefined,
      features: t.pro.features,
      cta: canBuy ? { label: t.pro.cta, href: "/go/checkout/pro" } : waitlistCta,
    },
    {
      name: t.team.name,
      price: teamPrice.primary,
      secondary: teamPrice.secondary,
      note: t.team.note,
      features: t.team.features,
      cta: canBuy ? { label: t.team.cta, href: "/go/checkout/team" } : waitlistCta,
    },
  ];

  const cmp = t.compare;
  const v = cmp.values;
  const good = (text: string) => ({ text, good: true as const });
  const compareColumns = [
    { name: t.free.name, price: freePlan.price },
    { name: planName.monthly, price: monthly.primary, per: sub.perMonth },
    { name: planName.yearly, price: yearly.primary, per: sub.perYear, highlight: true },
    { name: planName.teamYearly, price: teamYearly.primary, per: sub.perYear },
    { name: t.pro.name, price: proPrice.primary },
    { name: t.team.name, price: teamPrice.primary },
  ];
  const compareRows: CompareRow[] = [
    { label: cmp.rows.billing, cells: [v.free, v.monthly, v.yearly, v.yearly, v.once, v.once] },
    { label: cmp.rows.seats, cells: [good(v.anyone), "1", "1", good(String(prices.teamSeats)), "1", good(String(prices.teamSeats))] },
    { label: cmp.rows.proBlocks, cells: [false, true, true, true, true, true] },
    { label: cmp.rows.future, cells: [false, v.whileActive, v.whileActive, v.whileActive, v.yearIncluded, v.yearIncluded] },
    { label: cmp.rows.registry, cells: [false, true, true, true, true, true] },
    { label: cmp.rows.term, cells: [good(v.mit), v.afterEnd, v.afterEnd, v.afterEnd, good(v.forever), good(v.forever)] },
    { label: cmp.rows.keySwap, cells: [false, false, false, true, false, true] },
    { label: cmp.rows.support, cells: [false, false, false, true, false, true] },
  ];

  // 已售席次：賣出 10 席以上才顯示剩幾席，0 席的進度條只會讓人卻步
  // 用可快取的讀法：不快取（no-store）的 fetch 會讓靜態頁在執行時重新產生失敗
  const sold = state === "open" ? await foundingSoldCached().catch(() => 0) : 0;
  const seatsLeft = Math.max(0, foundingWindow.seats - sold);

  // Founding 開賣中而且還有席位：表格在 Pro 旁邊多一欄，買斷和終身的差別（更新一年 vs 終身）橫著看就懂
  if (state === "open" && seatsLeft > 0) {
    const foundingCells: CompareRow["cells"] = [v.once, "1", true, good(v.lifetime), true, good(v.forever), false, false];
    const at = compareColumns.findIndex((column) => column.name === t.pro.name) + 1;
    compareColumns.splice(at, 0, { name: t.foundingEyebrow, price: foundingPrice.primary });
    compareRows.forEach((row, i) => row.cells.splice(at, 0, foundingCells[i]));
  }
  const showSeats = sold >= 10;
  const closesLabel = dateFormat.format(new Date(foundingWindow.closesAt.getTime() - 1));
  const primaryCta = canBuy ? { label: t.pro.cta, href: "/go/checkout/pro" } : waitlistCta;

  return (
    <div className={cn("relative pt-14 pb-24 sm:pt-20", PRICE_TONE)}>
      <ViewBeacon event="pricing_view" />

      {/* 頂部一圈極淡的光加細網格，往下淡出 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[560px] overflow-hidden">
        <div className="absolute inset-0 mx-auto max-w-5xl bg-[radial-gradient(closest-side,var(--line-strong),transparent)] opacity-70 blur-2xl" />
        <div className="absolute inset-0 bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_60%_70%_at_50%_0%,black,transparent_75%)]" />
      </div>

      <header className="mx-auto max-w-3xl text-center">
        <p className="rise inline-flex items-center gap-2 rounded-full bg-card px-3 py-1 text-xs font-medium text-subtle shadow-e1">
          <span aria-hidden="true" className="relative flex size-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-[var(--save)] opacity-50 motion-reduce:hidden" />
            <span className="relative size-1.5 rounded-full bg-[var(--save)]" />
          </span>
          {t.footnote(proCount)}
        </p>
        {/* 標題兩行，不加標點；第二行是這個畫面唯一的漸層字 */}
        <h1 className="mt-6 text-[clamp(40px,6vw,72px)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance">
          <span className="rise block" style={{ ["--i" as string]: 1 }}>
            {t.titleLines[0]}
          </span>
          <span
            className="rise block bg-[linear-gradient(var(--price-angle),var(--price-a),var(--price-b))] bg-clip-text pb-1 text-transparent"
            style={{ ["--i" as string]: 2 }}
          >
            {t.titleLines[1]}
          </span>
        </h1>
        <p className="rise mx-auto mt-6 max-w-xl text-lg text-pretty text-subtle" style={{ ["--i" as string]: 3 }}>
          {t.lead}
        </p>
      </header>

      {state !== "closed" && (
        <Reveal className="relative mx-auto mt-14 max-w-6xl scroll-mt-24">
          <section
            id={foundingHasForm ? "waitlist" : undefined}
            aria-labelledby="founding-title"
            className="relative overflow-hidden rounded-2xl bg-card shadow-e2"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]"
            />
            <div className="relative grid gap-8 p-6 sm:px-8 sm:py-8 md:grid-cols-[1fr_auto] md:items-center md:gap-12">
              <div>
                <p className="pearl-stops pearl-surface inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-[#0a0a0a] shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]">
                  {t.foundingEyebrow}
                </p>
                <h2 id="founding-title" className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-[28px]">
                  <Money text={t.foundingTitle(foundingWindow.seats)} />
                </h2>
                <p className="mt-1 text-sm text-subtle tabular-nums">≈ {foundingPrice.secondary}</p>
                <p className="mt-3 max-w-lg text-sm text-pretty text-subtle">
                  {state === "upcoming"
                    ? t.foundingUpcoming(dateFormat.format(foundingWindow.opensAt), closesLabel)
                    : t.foundingOpen(closesLabel)}
                </p>
                {showSeats && (
                  <div className="mt-4 max-w-sm">
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-[linear-gradient(90deg,var(--price-a),var(--price-b))]"
                        style={{ width: `${(sold / foundingWindow.seats) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-subtle tabular-nums">
                      {seatsLeft} / {foundingWindow.seats}
                    </p>
                  </div>
                )}
              </div>
              <div className="grid gap-4 md:w-[22rem]">
                <div>
                  <p className="mb-2 text-xs font-medium text-subtle">{state === "upcoming" ? t.countdown.opens : t.countdown.ends}</p>
                  <Countdown
                    to={(state === "upcoming" ? foundingWindow.opensAt : foundingWindow.closesAt).toISOString()}
                    labels={t.countdown}
                  />
                </div>
                {state === "open" && canBuy ? (
                  <a href="/go/checkout/founding" className="shine flex w-full justify-center rounded-lg px-5 py-3 text-sm font-medium btn-primary">
                    {t.foundingCta}
                  </a>
                ) : (
                  <WaitlistForm source="pricing-founding" messages={m.waitlist} />
                )}
              </div>
            </div>
          </section>
        </Reveal>
      )}

      <PricingPlans
        subscription={subscriptionCards}
        oneTime={oneTimeCards}
        subscriptionNote={sub.lead}
        oneTimeNote={t.oneTimeNote(proUpdatePrice)}
        defaultMode={twdFirst ? "oneTime" : "subscription"}
        labels={{
          group: t.billingToggle.label,
          subscription: t.billingToggle.subscription,
          oneTime: t.billingToggle.oneTime,
          recommended: t.recommended,
          plans: t.plansLabel,
          subscriptionHint: `-${yearlySave}%`,
        }}
      />

      {/* 保障：退款、立即拿到授權碼、看不到卡號、不限專案 */}
      <ul className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-3 md:grid-cols-4">
        {t.trust.map((item, i) => (
          <Reveal as="li" key={item} index={i} className="flex items-center gap-3 rounded-xl bg-card px-4 py-3.5 text-sm shadow-e1">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-[var(--tone)]">
              <TrustIcon kind={i} />
            </span>
            <span className="text-pretty">{item}</span>
          </Reveal>
        ))}
      </ul>
      <p className="mt-5 text-center text-xs text-subtle">{billingNote}</p>

      <PlanCompare
        title={cmp.title}
        feature={cmp.feature}
        yes={cmp.yes}
        no={cmp.no}
        columns={compareColumns}
        rows={compareRows}
        allPlans={{ label: cmp.allPlans, items: [cmp.rows.freeBlocks, cmp.rows.projects] }}
      />

      <Reveal>
        <SavingsCalculator price={prices.yearly} locale={locale} t={t.calculator} />
      </Reveal>

      {!foundingHasForm && !canBuy && (
        <section id="waitlist" aria-labelledby="waitlist-title" className="mx-auto mt-24 max-w-md scroll-mt-24 text-center">
          <h2 id="waitlist-title" className="text-2xl font-semibold tracking-tight">
            {m.common.launchUpdates}
          </h2>
          <p className="mt-2 mb-6 text-sm text-subtle">{t.waitlistBody}</p>
          <WaitlistForm source="pricing" messages={m.waitlist} />
        </section>
      )}

      <section aria-labelledby="faq-title" className="mx-auto mt-28 grid max-w-5xl gap-8 md:grid-cols-[minmax(0,16rem)_1fr] md:gap-16">
        <h2 id="faq-title" className="text-3xl font-semibold tracking-tight md:sticky md:top-24 md:self-start">
          {t.faqTitle}
        </h2>
        <Accordion items={t.faqs} />
      </section>

      {/* 收尾：一張珠光邊框的卡，再給一次主要按鈕 */}
      <Reveal as="section" className="mx-auto mt-28 max-w-6xl">
        <LiveFrame className="pearl-stops relative overflow-hidden rounded-2xl bg-card px-6 py-14 text-center shadow-e2 sm:py-20">
          <span aria-hidden="true" className="pearl-ring" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_50%_80%_at_50%_100%,black,transparent_75%)]"
          />
          <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t.finalTitle}</h2>
          <p className="relative mx-auto mt-3 max-w-md text-subtle text-pretty">{t.finalLead}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <a href={primaryCta.href} className="shine rounded-lg px-6 py-3 text-sm font-medium btn-primary">
              {primaryCta.label}
            </a>
            <Link href="/blocks" className="rounded-lg px-6 py-3 text-sm font-medium btn-secondary">
              {m.common.browseBlocks}
            </Link>
          </div>
        </LiveFrame>
      </Reveal>
    </div>
  );
}

/** 句子裡的金額（NT$2,490、$79）上色，其餘文字不變 */
function Money({ text }: { text: string }) {
  const parts = text.split(/((?:NT\$|US\$|\$|¥|￥)\s?[\d,]+)/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="bg-[linear-gradient(var(--price-angle),var(--price-a),var(--price-b))] bg-clip-text text-transparent tabular-nums">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** 保障列的圖示：退款、鑰匙、鎖、無限 */
function TrustIcon({ kind }: { kind: number }) {
  const paths = [
    "M3 8a5 5 0 1 0 1.5-3.5M3 3v2.5h2.5",
    "M10 3.5a2.5 2.5 0 1 1-2.2 3.7L3.5 11.5V13H5v-1.2h1.2v-1.2h1.2l.8-.8",
    "M4.5 7.5V5.5a3.5 3.5 0 0 1 7 0v2M3.5 7.5h9v6h-9z",
    "M5.2 5.6C3.6 4.1 1.5 5.2 1.5 8s2.1 3.9 3.7 2.4L8 8l2.8-2.4C12.4 4.1 14.5 5.2 14.5 8s-2.1 3.9-3.7 2.4L8 8",
  ];
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4">
      <path d={paths[kind] ?? paths[0]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

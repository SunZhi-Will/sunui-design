import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { LicenseCard } from "@/components/pricing/license-card";
import { DrawCheck, Reveal } from "@/components/pricing/motion-bits";
import { SceneStrip } from "@/components/pricing/scene-strip";
import homeCards from "@/content/home-cards.json";
import { checkoutCopy } from "@/lib/checkout-copy";
import { couponEligiblePlan } from "@/lib/coupons";
import { googleClientId } from "@/lib/google-auth";
import { getLocale } from "@/lib/i18n-server";
import { getMessages, intlLocale } from "@/lib/messages";
import { foundingSold } from "@/lib/orders";
import { defaultCurrency, paymentOptions } from "@/lib/payments";
import { redirectPaymentMethods, shoplineRecurringReady, shoplineSdkConfig } from "@/lib/shopline";
import { currentUserEmail } from "@/lib/user-auth";
import { getUser } from "@/lib/users";
import {
  addTerm,
  foundingState,
  foundingWindow,
  isBuyoutWithUpdates,
  isPlan,
  isSubscription,
  planOnSale,
  planPrice,
  planUsd,
  pricesTwd,
  type Plan,
  termOf,
} from "@/lib/site";
import { cn } from "@/lib/utils";

import { CheckoutForm } from "./checkout-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = checkoutCopy(await getLocale());
  return { title: t.metaTitle, robots: { index: false } };
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ plan: string }>;
  searchParams: Promise<{ pay?: string }>;
}) {
  const { plan } = await params;
  if (!isPlan(plan)) notFound();
  const locale = await getLocale();
  // 幣別：繁中預設新台幣（SHOPLINE），其他語系預設美金（Polar）；網址的 ?pay= 可以切換
  // 月訂、年訂要綁卡自動續扣：新台幣得等內嵌式 SDK 設定好（SHOPLINE_CLIENT_KEY），不然只剩美金
  if (!planOnSale(plan)) redirect("/pricing");
  const twdBlocked = isSubscription(plan) && !shoplineRecurringReady();
  const query = await searchParams;
  const requested = query.pay;
  const currency = twdBlocked ? (paymentOptions(plan).usd ? "usd" : null) : defaultCurrency(locale, requested, plan);
  if (!currency) redirect("/pricing#waitlist");
  if (plan === "founding" && (await foundingSold().catch(() => 0)) >= foundingWindow.seats) redirect("/pricing");

  const t = checkoutCopy(locale);
  const options = { ...paymentOptions(plan), ...(twdBlocked ? { twd: false } : {}) };
  const usd = planUsd(plan);
  const formatDay = (date: Date) =>
    new Intl.DateTimeFormat(intlLocale(locale), { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Taipei" }).format(date);
  // 創始會員開賣前買 Pro 買斷：保證開賣後可以退差價
  const showGuard = plan === "pro" && foundingState() === "upcoming";
  const shortDate = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", day: "numeric", timeZone: "Asia/Taipei" });
  // 2026-11-27 簡化：不讓買家選付款方式。新台幣買斷一律到 SHOPLINE 付款頁（所有付款方式在那裡選），不綁卡、不自動續購；
  // 更新期結束前寄信提醒。月訂、年訂本來就只有刷卡綁卡一條路。
  const price = currency === "usd" ? `US$${usd}` : `NT$${pricesTwd[plan].toLocaleString("en-US")}`;
  const other = currency === "twd" ? "usd" : "twd";
  const signedInEmail = await currentUserEmail().catch(() => null);
  // 登入過的人帶入帳號上的名字（Google 登入會有），結帳頁的名字欄位預先填好
  const signedInName = signedInEmail ? (await getUser(signedInEmail).catch(() => null))?.name || undefined : undefined;
  // 付款按鈕下方的付款方式：和送給 SHOPLINE 的清單相同（商家後台已啟用的方式）
  const methods = redirectPaymentMethods();
  const methodsHint =
    methods.length === 1 && methods[0] === "CreditCard" ? t.quick.cardOnly : t.quick.twdMethods(methods.map((m) => t.quick.methodNames[m]));
  const m = getMessages(locale).pricing;
  // 左欄「你會得到」：和定價頁方案卡同一份清單，訂閱與更新續購的組法也一樣
  const sub = t.subscribe.features;
  const features: Partial<Record<Plan, readonly string[]>> = {
    pro: m.pro.features,
    team: m.team.features,
    founding: m.pro.features.filter((_, i) => i !== 1),
    monthly: [...sub, m.pro.features[2], m.pro.features[3]],
    yearly: [...sub, m.pro.features[2], m.pro.features[3]],
    teamYearly: [...m.team.features, sub[2]],
  };
  const included = features[plan] ?? [];

  // 新台幣訂閱一頁完成：SDK 設定好時刷卡欄位直接放在付款卡裡（本機 dev 沒有 SDK 金鑰時照舊走 startCheckout 直接入帳）
  const sdk = currency === "twd" && isSubscription(plan) ? shoplineSdkConfig() : null;
  // 導轉式：第一顆按鈕與第三步標出是到哪一家付款
  const provider = currency === "usd" ? "Polar" : !isSubscription(plan) ? "SHOPLINE" : null;
  const flow = t.quick.flow.map((step, i) => (i === 2 && provider ? t.quick.flowAt(provider) : step));
  // 目前在哪幾步：一頁訂閱是信箱與付款一起，其他是信箱
  const current = (i: number) => i === 1 || (i === 2 && Boolean(sdk));
  const priceLabel = `NT$${pricesTwd[plan].toLocaleString("en-US")}`;

  // 左欄縮圖帶：首頁帶狀型錄的 Pro 卡片圖（更新續購不放，買的人已經有了）
  const scenes = isBuyoutWithUpdates(plan) || plan === "founding" || isSubscription(plan) ? homeCards.pro.map((card) => card.name) : [];

  return (
    <div className="relative mx-auto max-w-5xl py-10 sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[420px] bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_55%_70%_at_30%_0%,black,transparent_75%)]" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/pricing" className="group inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-fg">
          <span aria-hidden="true" className="transition-transform duration-200 ease-site group-hover:-translate-x-0.5">
            ←
          </span>
          {t.back}
        </Link>
        {/* 三個步驟：方案已選好，現在在填信箱（一頁訂閱時連付款也在這頁），導轉式的付款在下一頁 */}
        <ol className="rise flex items-center gap-2 text-xs">
          {flow.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium",
                  i === 0 && "text-subtle",
                  current(i) && "bg-card text-fg shadow-e1",
                  i === 2 && !current(i) && "text-subtle/70",
                )}
                aria-current={i === 1 ? "step" : undefined}
              >
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full text-[10px] tabular-nums",
                    i === 0 ? "bg-[color:var(--sunui-success)] text-white" : current(i) ? "bg-fg text-bg" : "bg-muted",
                  )}
                >
                  {i === 0 ? "✓" : i + 1}
                </span>
                {step}
              </span>
              {i < 2 && <span aria-hidden="true" className="h-px w-4 bg-line-strong" />}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_400px] md:items-start md:gap-x-16 md:gap-y-0">
        <section className="order-1 min-w-0 md:col-start-1 md:row-start-1">
          <p className="rise text-sm font-medium text-subtle">SunUI Pro</p>
          <h1 className="rise mt-1 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl" style={{ ["--i" as string]: 1 }}>
            {t.planName[plan]}
          </h1>
          <p className="rise mt-3 max-w-md text-pretty text-subtle" style={{ ["--i" as string]: 2 }}>
            {t.planNote[plan]}
          </p>
          {currency === "usd" ? (
            <p className="mt-3 max-w-md text-xs text-subtle">{t.chargedInUsd}</p>
          ) : (
            locale !== "zh-TW" && <p className="mt-3 max-w-md text-xs text-subtle">{t.billedInTwd}</p>
          )}
          <div className="mt-8 hidden sm:block">
            <LicenseCard plan={t.planName[plan]} />
          </div>
        </section>

        <section className="order-3 min-w-0 md:col-start-1 md:row-start-2">
          {scenes.length > 0 && (
            <div className="mt-2 md:mt-10">
              <SceneStrip names={scenes} label={t.quick.unlocks} />
            </div>
          )}
          {included.length > 0 && (
            <div className="mt-10 border-t border-line pt-8">
              <h2 className="text-sm font-medium">{t.quick.included}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {included.map((item, i) => (
                  <Reveal as="li" key={item} index={i} className="flex gap-3 rounded-xl bg-card p-3.5 text-sm shadow-e1">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--sunui-success)_14%,transparent)] text-[color:var(--sunui-success)]">
                      <DrawCheck delay={0.2 + i * 0.07} className="size-3" />
                    </span>
                    <span className="text-pretty">{item}</span>
                  </Reveal>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 max-w-md space-y-3 text-xs leading-relaxed text-subtle">
            {isBuyoutWithUpdates(plan) && <p>{t.quick.renewLater}</p>}
            {isSubscription(plan) && (
              <>
                {/* 自動續扣的揭露：付款前就看得到之後每期扣多少、從哪天開始、怎麼取消 */}
                <p>{t.autoRenewNote(price, termOf(plan), formatDay(addTerm(plan, new Date())))}</p>
                <p>{t.renewHint}</p>
              </>
            )}
            {showGuard && (
              <p>
                {t.priceGuard(
                  shortDate.format(foundingWindow.opensAt),
                  currency === "usd" ? planPrice("founding", locale).usd : planPrice("founding", locale).twd,
                )}
              </p>
            )}
          </div>
        </section>

        {/* 付款卡：桌面在右欄，捲動時固定在畫面裡 */}
        <aside className="order-2 md:sticky md:top-24 md:col-start-2 md:row-span-2 md:row-start-1">
          <div className="rise pearl-stops relative rounded-2xl bg-card p-6 shadow-e3 sm:p-7" style={{ ["--i" as string]: 2 }}>
            <span aria-hidden="true" className="pearl-surface pointer-events-none absolute inset-x-8 top-0 h-px" />
            <CheckoutForm
              plan={plan}
              planName={t.planName[plan]}
              currency={currency}
              priceTwd={pricesTwd[plan]}
              priceUsd={usd}
              couponEnabled={currency === "twd" && couponEligiblePlan(plan)}
              method="other"
              signedInEmail={signedInEmail ?? undefined}
              signedInName={signedInName}
              googleClientId={googleClientId()}
              locale={locale}
              card={
                sdk
                  ? {
                      config: { clientKey: sdk.clientKey, merchantId: sdk.merchantId, sandbox: sdk.env === "sandbox" },
                      amountMinor: pricesTwd[plan] * 100,
                      language: locale === "zh-TW" || locale === "zh-CN" ? "zh-TW" : "en",
                      labels: {
                        loading: t.card.loading,
                        loadError: t.card.loadError,
                        submit: t.card.pay(priceLabel),
                        pending: t.card.paying,
                        failed: t.errors.card,
                        cardTitle: t.card.cardTitle,
                      },
                    }
                  : undefined
              }
              t={{
                emailLabel: t.emailLabel,
                emailHint: t.emailHint,
                nameLabel: t.nameLabel,
                nameOptional: t.nameOptional,
                emailInvalid: t.errors.email,
                pay: provider ? t.quick.payAt(provider) : t.pay,
                paying: t.paying,
                payHint: currency === "twd" && !isSubscription(plan) ? methodsHint : undefined,
                sendTo: t.quick.sendTo,
                google: t.google,
                coupon: t.coupon,
              }}
            />
            <ul className="mt-6 grid gap-2.5 border-t border-line pt-5 text-xs text-subtle">
              {t.quick.trust.map((item, i) => (
                <li key={item} className="flex items-center gap-2.5">
                  <TrustIcon kind={i} />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px] leading-relaxed text-subtle/80">{currency === "usd" ? t.secureUsd : t.secure}</p>
          </div>
          <p className="mt-4 px-1 text-xs text-subtle">
            {t.terms}{" "}
            <Link href="/license" className="underline underline-offset-2 hover:text-fg">
              {t.termsLink}
            </Link>
            {options.twd && options.usd && (
              <>
                {" · "}
                <Link href={`/checkout/${plan}?pay=${other}`} replace scroll={false} className="underline underline-offset-2 hover:text-fg">
                  {other === "usd" ? t.quick.switchUsd : t.quick.switchTwd}
                </Link>
              </>
            )}
          </p>
        </aside>
      </div>
    </div>
  );
}

/** 保障列的圖示：退款、鑰匙、鎖 */
function TrustIcon({ kind }: { kind: number }) {
  const paths = [
    "M3 8a5 5 0 1 0 1.5-3.5M3 3v2.5h2.5",
    "M10 3.5a2.5 2.5 0 1 1-2.2 3.7L3.5 11.5V13H5v-1.2h1.2v-1.2h1.2l.8-.8",
    "M4.5 7.5V5.5a3.5 3.5 0 0 1 7 0v2M3.5 7.5h9v6h-9z",
  ];
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5 shrink-0 text-fg">
      <path d={paths[kind] ?? paths[0]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

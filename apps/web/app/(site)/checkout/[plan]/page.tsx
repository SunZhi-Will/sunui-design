import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { checkoutCopy } from "@/lib/checkout-copy";
import { googleClientId } from "@/lib/google-auth";
import { getLocale } from "@/lib/i18n-server";
import { getMessages, intlLocale } from "@/lib/messages";
import { foundingSold } from "@/lib/orders";
import { defaultCurrency, paymentOptions } from "@/lib/payments";
import { shoplineRecurringReady } from "@/lib/shopline";
import { currentUserEmail } from "@/lib/user-auth";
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
  const twd = pricesTwd[plan].toLocaleString("en-US");
  const formatDay = (date: Date) =>
    new Intl.DateTimeFormat(intlLocale(locale), { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Taipei" }).format(date);
  // 創始會員開賣前買 Pro 買斷：保證開賣後可以退差價
  const showGuard = plan === "pro" && foundingState() === "upcoming";
  const shortDate = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", day: "numeric", timeZone: "Asia/Taipei" });
  // 2026-11-27 簡化：不讓買家選付款方式。新台幣買斷一律到 SHOPLINE 付款頁（所有付款方式在那裡選），不綁卡、不自動續購；
  // 更新期結束前寄信提醒。月訂、年訂本來就只有刷卡綁卡一條路。
  const price = currency === "usd" ? `US$${usd}` : `NT$${twd}`;
  const other = currency === "twd" ? "usd" : "twd";
  const signedInEmail = await currentUserEmail().catch(() => null);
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

  return (
    <div className="mx-auto max-w-4xl py-12 sm:py-16">
      <Link href="/pricing" className="text-sm text-subtle transition-colors hover:text-fg">
        ← {t.back}
      </Link>

      {/* 手機：價格、付款卡、清單由上而下，付款按鈕不用滑過整份清單；桌面：左欄價格與清單，右欄付款卡 */}
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_380px] md:items-start md:gap-x-14 md:gap-y-0">
        <section className="order-1 md:col-start-1 md:row-start-1">
          <p className="text-sm font-medium text-subtle">SunUI Pro</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{t.planName[plan]}</h1>
          <p className="mt-2 max-w-md text-subtle">{t.planNote[plan]}</p>

          <div className="mt-8 flex items-baseline gap-3">
            <span className="text-5xl font-semibold tracking-tight tabular-nums">{price}</span>
            {currency === "twd" && <span className="text-sm text-subtle tabular-nums">≈ US${usd}</span>}
          </div>
          {currency === "usd" ? (
            <p className="mt-2 max-w-md text-sm text-subtle">{t.chargedInUsd}</p>
          ) : (
            locale !== "zh-TW" && <p className="mt-2 max-w-md text-sm text-subtle">{t.chargedInTwd(twd, usd)}</p>
          )}

        </section>

        <section className="order-3 md:col-start-1 md:row-start-2">
          {included.length > 0 && (
            <div className="border-t border-line pt-8 md:mt-10">
              <h2 className="text-sm font-medium">{t.quick.included}</h2>
              <ul className="mt-4 space-y-3">
                {included.map((item) => (
                  <li key={item} className="flex gap-3 text-sm">
                    <svg viewBox="0 0 16 16" aria-hidden className="mt-0.5 size-4 shrink-0 text-[color:var(--sunui-success)]">
                      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{item}</span>
                  </li>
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
          <div className="rounded-xl bg-card p-6 shadow-e2 sm:p-7">
            <div className="flex items-baseline justify-between gap-4 border-b border-line pb-5">
              <span className="text-sm font-medium">{t.planName[plan]}</span>
              <span className="text-lg font-semibold tabular-nums">{price}</span>
            </div>
            <div className="pt-5">
              <CheckoutForm
                plan={plan}
                currency={currency}
                method="other"
                signedInEmail={signedInEmail ?? undefined}
                googleClientId={googleClientId()}
                locale={locale}
                t={{
                  emailLabel: t.emailLabel,
                  emailHint: t.emailHint,
                  pay: t.quick.payAmount(price),
                  paying: t.paying,
                  payHint: currency === "twd" && !isSubscription(plan) ? t.quick.twdMethods : undefined,
                  sendTo: t.quick.sendTo,
                  google: t.google,
                }}
              />
            </div>
            <p className="mt-5 flex gap-2 border-t border-line pt-5 text-xs leading-relaxed text-subtle">
              <svg viewBox="0 0 16 16" aria-hidden className="mt-0.5 size-3.5 shrink-0">
                <rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              <span>{currency === "usd" ? t.secureUsd : t.secure}</span>
            </p>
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

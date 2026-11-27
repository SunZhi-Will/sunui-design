import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { checkoutCopy } from "@/lib/checkout-copy";
import { googleClientId } from "@/lib/google-auth";
import { getLocale } from "@/lib/i18n-server";
import { intlLocale } from "@/lib/messages";
import { foundingSold } from "@/lib/orders";
import { defaultCurrency, paymentOptions } from "@/lib/payments";
import { shoplineRecurringReady } from "@/lib/shopline";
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
  termOf,
  updatePlanFor,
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
  searchParams: Promise<{ pay?: string; method?: string }>;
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
  // 新台幣買斷可以選付款方式：刷卡（綁卡，更新到期自動續購）或其他方式（分期、ATM、行動支付、零卡，不續購）。
  // 內嵌式 SDK 沒設定好時只剩其他方式
  const chooseMethod = currency === "twd" && isBuyoutWithUpdates(plan) && shoplineRecurringReady();
  const method: "card" | "other" = chooseMethod && query.method !== "other" ? "card" : "other";
  const update = updatePlanFor(plan);
  const renewTwd = update ? `NT$${pricesTwd[update].toLocaleString("en-US")}` : "";

  return (
    <div className="mx-auto max-w-md py-16 sm:py-20">
      <Link href="/pricing" className="text-sm text-subtle hover:text-fg">
        ← {t.back}
      </Link>
      <div className="mt-6 rounded-lg border border-line bg-card p-6 sm:p-8">
        <p className="text-sm font-medium text-subtle">SunUI Pro</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{t.planName[plan]}</h1>
        <p className="mt-1 text-sm text-subtle">{t.planNote[plan]}</p>

        {options.twd && options.usd && (
          <div className="mt-6">
            <p className="text-xs font-medium text-subtle">{t.payWith.label}</p>
            <div role="radiogroup" aria-label={t.payWith.label} className="mt-2 grid grid-cols-2 gap-2">
              {(["twd", "usd"] as const).map((c) => (
                <Link
                  key={c}
                  href={`/checkout/${plan}?pay=${c}`}
                  replace
                  scroll={false}
                  role="radio"
                  aria-checked={currency === c}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm transition-colors",
                    currency === c ? "border-fg bg-bg" : "border-line text-subtle hover:border-fg/50 hover:text-fg",
                  )}
                >
                  <span className="block font-medium">{t.payWith[c]}</span>
                  <span className="block text-xs text-subtle">{c === "twd" ? t.payWith.twdHint : t.payWith.usdHint}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {currency === "usd" ? (
          <>
            <p className="mt-6 text-4xl font-semibold tracking-tight tabular-nums">US${usd}</p>
            <p className="mt-2 text-sm text-subtle">{t.chargedInUsd}</p>
          </>
        ) : (
          <>
            <p className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-semibold tracking-tight tabular-nums">NT${twd}</span>
              <span className="text-sm text-subtle tabular-nums">≈ US${usd}</span>
            </p>
            {/* 繁中的主價格本來就是台幣，不必再講一次 */}
            {locale !== "zh-TW" && <p className="mt-2 text-sm text-subtle">{t.chargedInTwd(twd, usd)}</p>}
          </>
        )}

        {isSubscription(plan) && (
          <>
            {/* 自動續扣的揭露：付款前就看得到之後每期扣多少、從哪天開始、怎麼取消 */}
            <p className="mt-4 rounded-md border border-line bg-bg p-3 text-xs text-subtle">
              {t.autoRenewNote(currency === "usd" ? `US$${usd}` : `NT$${twd}`, termOf(plan), formatDay(addTerm(plan, new Date())))}
            </p>
            <p className="mt-2 text-xs text-subtle">{t.renewHint}</p>
          </>
        )}
        {chooseMethod && (
          <div className="mt-6">
            <p className="text-xs font-medium text-subtle">{t.method.label}</p>
            <div role="radiogroup" aria-label={t.method.label} className="mt-2 grid gap-2">
              {(["card", "other"] as const).map((m) => (
                <Link
                  key={m}
                  href={`/checkout/${plan}?pay=twd&method=${m}`}
                  replace
                  scroll={false}
                  role="radio"
                  aria-checked={method === m}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm transition-colors",
                    method === m ? "border-fg bg-bg" : "border-line text-subtle hover:border-fg/50 hover:text-fg",
                  )}
                >
                  <span className="block font-medium">{t.method[m]}</span>
                  <span className="block text-xs text-subtle">{m === "card" ? t.method.cardHint(renewTwd) : t.method.otherHint}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        {/* 刷卡買斷的自動續購揭露：付款前就看得到之後每年扣多少、從哪天開始、怎麼關閉 */}
        {chooseMethod && method === "card" && (
          <p className="mt-4 rounded-md border border-line bg-bg p-3 text-xs text-subtle">
            {t.buyoutRenewNote(`NT$${twd}`, renewTwd, formatDay(addTerm(plan, new Date())))}
          </p>
        )}
        {showGuard && (
          <p className="mt-4 rounded-md border border-line bg-bg p-3 text-xs text-subtle">
            {t.priceGuard(
              shortDate.format(foundingWindow.opensAt),
              currency === "usd" ? planPrice("founding", locale).usd : planPrice("founding", locale).twd,
            )}
          </p>
        )}

        <div className="mt-6 border-t border-line pt-6">
          <CheckoutForm
            plan={plan}
            currency={currency}
            method={method}
            googleClientId={googleClientId()}
            locale={locale}
            t={{ emailLabel: t.emailLabel, emailHint: t.emailHint, pay: t.pay, paying: t.paying, google: t.google }}
          />
        </div>
        <p className="mt-4 text-xs text-subtle">
          {t.terms}{" "}
          <Link href="/license" className="underline underline-offset-2 hover:text-fg">
            {t.termsLink}
          </Link>
        </p>
      </div>
      <p className="mt-4 text-center text-xs text-subtle">{currency === "usd" ? t.secureUsd : t.secure}</p>
    </div>
  );
}

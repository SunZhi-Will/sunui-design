import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { checkoutCopy } from "@/lib/checkout-copy";
import { getLocale } from "@/lib/i18n-server";
import { intlLocale } from "@/lib/messages";
import { getOrder, ORDER_COOKIE } from "@/lib/orders";
import { shoplineSdkConfig } from "@/lib/shopline";
import { addTerm, isSubscription, pricesTwd, termOf, updatePlanFor } from "@/lib/site";

import { CardCheckout } from "./client";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = checkoutCopy(await getLocale());
  return { title: t.card.metaTitle, robots: { index: false } };
}

// 新台幣訂閱的刷卡頁：SHOPLINE 內嵌式 SDK 綁卡並付第一期。只有發起結帳的瀏覽器（cookie）看得到。
export default async function CardCheckoutPage({ searchParams }: { searchParams: Promise<{ o?: string }> }) {
  const id = (await searchParams).o ?? "";
  const order = await getOrder(id).catch(() => null);
  const [cookieId, viewToken] = ((await cookies()).get(ORDER_COOKIE)?.value ?? "").split(".");
  if (!order || cookieId !== order.id || !viewToken || viewToken !== order.viewToken) redirect("/pricing");
  if (order.status !== "pending") redirect(`/checkout/done?o=${order.id}`);
  if (order.provider !== "shopline" || !(isSubscription(order.plan) || order.bindCard)) redirect("/pricing");
  const sdk = shoplineSdkConfig();
  if (!sdk) redirect("/pricing");

  const locale = await getLocale();
  const t = checkoutCopy(locale);
  const twd = `NT$${order.amountTwd.toLocaleString("en-US")}`;
  // 刷卡買斷：一年後自動續購更新的價格
  const update = updatePlanFor(order.plan);
  const renewTwd = update ? `NT$${pricesTwd[update].toLocaleString("en-US")}` : "";
  const formatDay = (date: Date) =>
    new Intl.DateTimeFormat(intlLocale(locale), { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Taipei" }).format(date);

  const plan = order.plan;
  const subscription = isSubscription(plan);
  const term = isSubscription(plan) ? termOf(plan) : null;
  const nextDay = formatDay(addTerm(plan, new Date()));
  const per = term ? t.card.per[term] : "";
  const steps = [
    { label: t.card.steps.todayLabel, text: t.card.steps.today(twd), active: true },
    { label: nextDay, text: subscription ? t.card.steps.next(twd) : t.card.steps.nextBuyout(renewTwd), active: false },
    { label: t.card.steps.anytimeLabel, text: subscription ? t.card.steps.cancel : t.card.steps.cancelBuyout, active: false },
  ];

  return (
    <div className="mx-auto max-w-4xl py-12 sm:py-16">
      <Link href={`/checkout/${order.plan}`} className="text-sm text-subtle transition-colors hover:text-fg">
        ← {t.back}
      </Link>

      {/* 手機：方案摘要在上、付款卡在下；桌面：左欄摘要與扣款時間軸，右欄付款卡 */}
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_400px] md:items-start md:gap-x-14">
        <section>
          <p className="text-sm font-medium text-subtle">SunUI Pro</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{t.planName[order.plan]}</h1>
          <p className="mt-6 flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{twd}</span>
            {per && <span className="text-base text-subtle">{per}</span>}
          </p>

          {/* 扣款時間軸：付款前一眼看到今天付多少、下次哪天扣多少、怎麼取消 */}
          <ol className="mt-10 max-w-md">
            {steps.map((step, index) => (
              <li key={index} className="relative flex gap-4 pb-7 last:pb-0">
                {index < steps.length - 1 && <span aria-hidden className="absolute top-5 bottom-0 left-[9px] w-px bg-line" />}
                <span
                  aria-hidden
                  className={
                    step.active
                      ? "relative mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full bg-fg text-bg"
                      : "relative mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border border-line bg-bg"
                  }
                >
                  {step.active ? (
                    <svg viewBox="0 0 16 16" className="size-3">
                      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <span className="size-1.5 rounded-full bg-subtle/60" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{step.label}</p>
                  <p className="mt-0.5 text-sm text-subtle">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 max-w-md border-t border-line pt-6">
            <p className="text-xs text-subtle">{t.quick.sendTo}</p>
            <p className="mt-1 truncate text-sm font-medium">{order.email}</p>
            {/* 完整的自動續扣揭露，文字與結帳頁相同 */}
            <p className="mt-6 text-xs leading-relaxed text-subtle">
              {term ? t.autoRenewNote(twd, term, nextDay) : t.buyoutRenewNote(twd, renewTwd, nextDay)}
            </p>
          </div>
        </section>

        <aside className="md:sticky md:top-24">
          <div className="rounded-xl bg-card p-5 shadow-e2 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium">{t.card.cardTitle}</h2>
              <span className="flex items-center gap-1.5 text-xs text-subtle">
                <svg viewBox="0 0 16 16" aria-hidden className="size-3.5">
                  <rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                SHOPLINE Payments
              </span>
            </div>
            <div className="mt-4">
              <CardCheckout
                orderId={order.id}
                config={{ clientKey: sdk.clientKey, merchantId: sdk.merchantId, sandbox: sdk.env === "sandbox" }}
                amountMinor={order.amountTwd * 100}
                language={locale === "zh-TW" || locale === "zh-CN" ? "zh-TW" : "en"}
                labels={{ loading: t.card.loading, loadError: t.card.loadError, submit: t.card.pay(twd), pending: t.card.paying, failed: t.errors.card }}
              />
            </div>
            <p className="mt-5 border-t border-line pt-5 text-xs leading-relaxed text-subtle">{t.card.secure}</p>
          </div>
          <p className="mt-4 px-1 text-xs text-subtle">
            {t.terms}{" "}
            <Link href="/license" className="underline underline-offset-2 hover:text-fg">
              {t.termsLink}
            </Link>
          </p>
        </aside>
      </div>
    </div>
  );
}

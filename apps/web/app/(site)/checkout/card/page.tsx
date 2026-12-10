import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AnimatedAmount } from "@/components/pricing/motion-bits";
import { RenewTimeline } from "@/components/pricing/renew-timeline";
import { checkoutCopy } from "@/lib/checkout-copy";
import { getLocale } from "@/lib/i18n-server";
import { intlLocale } from "@/lib/messages";
import { getOrder, ORDER_COOKIE } from "@/lib/orders";
import { shoplineSdkConfig } from "@/lib/shopline";
import { addTerm, isSubscription, pricesTwd, termOf, updatePlanFor } from "@/lib/site";
import { cn } from "@/lib/utils";

import { CardCheckout } from "./client";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = checkoutCopy(await getLocale());
  return { title: t.card.metaTitle, robots: { index: false } };
}

/**
 * 新台幣訂閱的刷卡頁：SHOPLINE 內嵌式 SDK 綁卡並付第一期。只有發起結帳的瀏覽器（cookie）看得到。
 * 2026-11-28 改版，和 /checkout/[plan] 同一套：上方三步驟（前兩步已完成）、左欄方案與扣款時間軸、右欄付款卡。
 */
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
  const term = subscription ? termOf(plan) : null;
  const nextDay = formatDay(addTerm(plan, new Date()));
  const per = term ? t.card.per[term] : "";
  const steps = [
    { label: t.card.steps.todayLabel, text: t.card.steps.today(twd), active: true },
    { label: nextDay, text: subscription ? t.card.steps.next(twd) : t.card.steps.nextBuyout(renewTwd), active: false },
    { label: t.card.steps.anytimeLabel, text: subscription ? t.card.steps.cancel : t.card.steps.cancelBuyout, active: false },
  ];

  return (
    <div className="relative mx-auto max-w-5xl py-10 sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[420px] bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_55%_70%_at_30%_0%,black,transparent_75%)]"
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href={`/checkout/${order.plan}`} className="group inline-flex items-center gap-1.5 text-sm text-subtle transition-colors hover:text-fg">
          <span aria-hidden="true" className="transition-transform duration-200 ease-site group-hover:-translate-x-0.5">
            ←
          </span>
          {t.back}
        </Link>
        {/* 三個步驟：方案、信箱都完成了，現在在付款 */}
        <ol className="rise flex items-center gap-2 text-xs">
          {t.quick.flow.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span
                aria-current={i === 2 ? "step" : undefined}
                className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium", i === 2 ? "bg-card text-fg shadow-e1" : "text-subtle")}
              >
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full text-[10px] tabular-nums",
                    i < 2 ? "bg-[color:var(--sunui-success)] text-white" : "bg-fg text-bg",
                  )}
                >
                  {i < 2 ? "✓" : i + 1}
                </span>
                {step}
              </span>
              {i < 2 && <span aria-hidden="true" className="h-px w-4 bg-[color:var(--sunui-success)]/60" />}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_420px] md:items-start md:gap-x-16">
        <section className="min-w-0">
          <p className="rise text-sm font-medium text-subtle">SunUI Pro</p>
          <h1 className="rise mt-1 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl" style={{ ["--i" as string]: 1 }}>
            {t.planName[order.plan]}
          </h1>
          <p className="rise mt-4 flex items-baseline gap-2" style={{ ["--i" as string]: 2 }}>
            <AnimatedAmount
              value={twd}
              className="bg-[linear-gradient(135deg,#1f4fd6,#4d86ff)] bg-clip-text text-4xl font-semibold tracking-[-0.03em] text-transparent tabular-nums sm:text-5xl dark:bg-[linear-gradient(135deg,#7aa2ff,#b3caff)]"
            />
            {per && <span className="text-base text-subtle">{per}</span>}
          </p>

          {/* 扣款時間軸：付款前一眼看到今天付多少、下次哪天扣多少、怎麼取消 */}
          <div className="mt-10 max-w-md rounded-2xl bg-card p-5 shadow-e1 sm:p-6">
            <RenewTimeline steps={steps} />
          </div>

          {/* 授權碼寄到哪：和結帳頁收起來的 email 同一個樣子 */}
          <div className="mt-4 flex max-w-md items-center gap-3 rounded-2xl bg-card p-4 shadow-e1">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-fg text-sm leading-none font-semibold uppercase text-bg">
              {order.email.charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-subtle">{t.quick.sendTo}</span>
              <span className="block truncate text-sm font-medium">{order.email}</span>
            </span>
            <Link href={`/checkout/${order.plan}`} className="shrink-0 text-xs text-subtle underline underline-offset-2 hover:text-fg">
              {t.google.change}
            </Link>
          </div>

          {/* 完整的自動續扣揭露，文字與結帳頁相同 */}
          <p className="mt-6 max-w-md text-xs leading-relaxed text-pretty text-subtle">
            {term ? t.autoRenewNote(twd, term, nextDay) : t.buyoutRenewNote(twd, renewTwd, nextDay)}
          </p>
        </section>

        <aside className="md:sticky md:top-24">
          <div className="rise pearl-stops relative rounded-2xl bg-card p-5 shadow-e3 sm:p-6" style={{ ["--i" as string]: 2 }}>
            <span aria-hidden="true" className="pearl-surface pointer-events-none absolute inset-x-8 top-0 h-px" />
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-medium">{t.card.cardTitle}</h2>
              <span className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-subtle">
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
            <ul className="mt-6 grid gap-2.5 border-t border-line pt-5 text-xs text-subtle">
              {t.quick.trust.map((item, i) => (
                <li key={item} className="flex items-center gap-2.5">
                  <TrustIcon kind={i} />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11px] leading-relaxed text-subtle/80">{t.card.secure}</p>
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

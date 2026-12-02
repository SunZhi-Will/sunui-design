"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "@/components/locale-link";
import { useEffect, useState } from "react";

import { AnimatedAmount, DrawCheck, LiveFrame, Spotlight } from "@/components/pricing/motion-bits";
import { EASE_SITE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Plan = {
  name: string;
  price: string;
  /** 價格後的週期，例如「/ 月」。買斷方案不填 */
  per?: string;
  /** 劃線的對照價（例如年訂旁邊的月訂乘 12），必須是真的價格 */
  anchor?: string;
  secondary?: string;
  note: string;
  /** 綠色小標，例如年訂省多少 */
  badge?: string;
  features: readonly string[];
  cta: { label: string; href: string };
  highlight?: boolean;
  guard?: string;
};

type Mode = "subscription" | "oneTime";

/**
 * 價格頁的方案切換：訂閱 / 買斷兩組卡片共用同一個位置。
 * 網址帶 #lifetime 時直接打開買斷（給外部連結用），帶 #subscribe 時打開訂閱（續訂信件）；都沒有時用 defaultMode。
 * 2026-11-28 改版：推薦卡抬高並加珠光邊框（參考 Raycast 的中間卡），切換時金額從舊值滾到新值，打勾依序畫出。
 */
export function PricingPlans({
  subscription,
  oneTime,
  labels,
  subscriptionNote,
  oneTimeNote,
  defaultMode = "subscription",
}: {
  subscription: Plan[];
  oneTime: Plan[];
  labels: { group: string; subscription: string; oneTime: string; recommended: string; plans: string; subscriptionHint?: string };
  subscriptionNote: string;
  oneTimeNote?: string;
  defaultMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(oneTime.length > 0 ? defaultMode : "subscription");
  const reduce = useReducedMotion();
  const hasOneTime = oneTime.length > 0;

  useEffect(() => {
    if (hasOneTime && window.location.hash === "#lifetime") setMode("oneTime");
    if (window.location.hash === "#subscribe") setMode("subscription");
  }, [hasOneTime]);

  const plans = mode === "subscription" || !hasOneTime ? subscription : oneTime;
  const options: { value: Mode; label: string; hint?: string }[] = [
    { value: "oneTime", label: labels.oneTime },
    { value: "subscription", label: labels.subscription, hint: labels.subscriptionHint },
  ];
  const note = mode === "oneTime" && hasOneTime ? oneTimeNote : subscriptionNote;

  return (
    <section id="subscribe" aria-label={labels.plans} className="mx-auto mt-14 max-w-6xl scroll-mt-24">
      <div className={cn("flex justify-center", !hasOneTime && "hidden")}>
        <div role="radiogroup" aria-label={labels.group} className="relative inline-grid grid-cols-2 rounded-full bg-muted p-1 shadow-[inset_0_1px_2px_rgb(0_0_0/0.08)]">
          {options.map((option) => {
            const active = mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(option.value)}
                className={cn(
                  "relative flex min-w-32 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-fg",
                  active ? "text-fg" : "text-subtle hover:text-fg",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="billing-thumb"
                    aria-hidden="true"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }}
                    className="absolute inset-0 rounded-full bg-card shadow-e1"
                  />
                )}
                <span className="relative">{option.label}</span>
                {option.hint && (
                  <span className="relative rounded-full bg-[color-mix(in_oklab,var(--save)_16%,transparent)] px-1.5 py-px text-[11px] font-semibold text-[var(--save)] tabular-nums">
                    {option.hint}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={cn(
          "grid gap-x-4 gap-y-0 lg:items-stretch",
          hasOneTime ? "mt-12" : "mt-0",
          plans.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3 lg:gap-x-6",
        )}
      >
        {plans.map((plan, i) => (
          <motion.div
            // 同一個位置的卡片不重新掛載：切換時金額從舊值滾到新值
            key={i}
            layout={reduce ? false : "position"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-5% 0px" }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: EASE_SITE, layout: { duration: 0.35, ease: EASE_SITE } }}
            className={cn("row-span-5 grid grid-rows-subgrid max-md:mb-5", plan.highlight && "max-md:order-first")}
          >
            <PlanCard plan={plan} mode={mode} recommended={labels.recommended} />
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {note && (
          <motion.p
            key={mode}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_SITE }}
            className="mx-auto mt-8 max-w-xl text-center text-sm text-pretty text-subtle"
          >
            {note}
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}

function PlanCard({ plan, mode, recommended }: { plan: Plan; mode: Mode; recommended: string }) {
  const ctaClass = cn(
    "relative mt-8 block self-start rounded-lg px-4 py-3 text-center text-sm font-medium",
    plan.highlight ? "btn-primary shine" : "btn-secondary",
  );
  const body = (
    <Spotlight
      className={cn(
        "relative row-span-5 grid grid-rows-subgrid rounded-2xl bg-card p-6 transition-[translate,box-shadow] duration-300 ease-site sm:p-7",
        plan.highlight
          ? "pearl-stops shadow-e3 lg:-my-5 lg:py-11"
          : "shadow-e1 hover:-translate-y-1 hover:shadow-e2 motion-reduce:hover:translate-y-0",
      )}
    >
      {plan.highlight && (
        <>
          <span aria-hidden="true" className="pearl-ring" />
          {/* 頂邊珠光帶，光從正上方打下來 */}
          <span aria-hidden="true" className="pearl-surface pointer-events-none absolute inset-x-10 top-0 h-px opacity-90" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(120%_50%_at_50%_0%,var(--tone-glow),transparent_70%)]"
          />
        </>
      )}
      <div className="relative flex items-center justify-between gap-3">
        <h2 className="font-medium">{plan.name}</h2>
        {plan.highlight && (
          <span className="pearl-surface rounded-full px-2.5 py-0.5 text-xs font-semibold text-[#0a0a0a] shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]">
            {recommended}
          </span>
        )}
      </div>
      <div className="relative mt-6">
        <AnimatePresence initial={false}>
          {plan.anchor && (
            <motion.span
              key={plan.anchor}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: EASE_SITE }}
              className="block overflow-hidden text-sm text-subtle tabular-nums line-through decoration-1"
            >
              {plan.anchor}
            </motion.span>
          )}
        </AnimatePresence>
        <p className="flex items-baseline gap-1.5">
          <Price value={plan.price} className="text-5xl" />
          {plan.per && <span className="text-sm text-subtle">{plan.per}</span>}
        </p>
      </div>
      <div className="relative flex flex-col items-start">
        <p className="mt-2 text-sm text-pretty text-subtle tabular-nums">
          {plan.secondary && <>≈ {plan.secondary} · </>}
          {plan.note}
        </p>
        {plan.badge && (
          <motion.span
            initial={{ scale: 0.8, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 500, damping: 22, delay: 0.5 }}
            className="mt-2 rounded-full bg-[color-mix(in_oklab,var(--save)_14%,transparent)] px-2 py-0.5 text-xs font-medium text-[var(--save)]"
          >
            {plan.badge}
          </motion.span>
        )}
        {plan.guard && <p className="mt-2 text-xs text-pretty text-subtle">{plan.guard}</p>}
      </div>

      {plan.cta.href.startsWith("/go/") || plan.cta.href.startsWith("#") ? (
        <a href={plan.cta.href} className={ctaClass}>
          {plan.cta.label}
        </a>
      ) : (
        <Link href={plan.cta.href} className={ctaClass}>
          {plan.cta.label}
        </Link>
      )}

      <ul key={mode} className="relative mt-8 grid content-start gap-3 border-t border-line pt-6 text-sm">
        {plan.features.map((feature, i) => (
          <li key={feature} className="flex gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
                plan.highlight ? "bg-[color-mix(in_oklab,var(--tone)_16%,transparent)] text-[var(--tone)]" : "bg-accent-soft text-fg",
              )}
            >
              <DrawCheck delay={0.25 + i * 0.06} className="size-2.5" />
            </span>
            <span className="text-pretty">{feature}</span>
          </li>
        ))}
      </ul>
    </Spotlight>
  );
  return plan.highlight ? <LiveFrame className="row-span-5 grid grid-rows-subgrid">{body}</LiveFrame> : body;
}

/** 幣別前綴縮小、數字放大並從舊值滾到新值：NT$4,090 → 小字 NT$ + 大字 4,090 */
function Price({ value, className }: { value: string; className?: string }) {
  const match = value.match(/^([^\d]*)(.*)$/);
  const [, prefix = "", amount = value] = match ?? [];
  return (
    <span className={cn("inline-flex items-baseline font-semibold tracking-[-0.03em] tabular-nums", className)}>
      {prefix && (
        <span className="mr-0.5 text-[max(0.45em,0.8rem)] font-medium tracking-normal text-[var(--tone)]">{prefix}</span>
      )}
      <AnimatedAmount
        value={amount}
        className="bg-[linear-gradient(var(--price-angle),var(--price-a),var(--price-b))] bg-clip-text text-transparent"
      />
    </span>
  );
}

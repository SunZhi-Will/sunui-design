"use client";

import { useActionState, useState, useTransition } from "react";

import { AnimatePresence, motion } from "framer-motion";

import { GoogleButton } from "@/components/google-button";
import { AnimatedAmount } from "@/components/pricing/motion-bits";
import { EASE_SITE } from "@/lib/motion";

import { ShoplineCardForm } from "@/components/shopline-card-form";

import { googleCheckoutEmail, previewCoupon, startCheckout, subscribeWithCard, type CheckoutState } from "../actions";

type GoogleCopy = { button: string; pending: string; loadError: string; failed: string; divider: string; filled: string; change: string };
type CouponCopy = { toggle: string; placeholder: string; apply: string; remove: string; label: string; total: string };
type Applied = { code: string; discountTwd: number; totalTwd: number };

const twd = (n: number) => `NT$${n.toLocaleString("en-US")}`;

/**
 * 結帳頁的付款卡：方案與金額、優惠碼、email、付款按鈕。
 * 金額只在這裡出現：沒有優惠時一行；套用優惠碼後才多出折扣與總計。
 */
export function CheckoutForm({
  plan,
  planName,
  currency,
  priceTwd,
  priceUsd,
  method = "card",
  couponEnabled,
  signedInEmail,
  card,
  signedInName,
  googleClientId,
  locale,
  t,
}: {
  plan: string;
  planName: string;
  currency: "twd" | "usd";
  priceTwd: number;
  priceUsd: number;
  /** 新台幣買斷：card = 內嵌式刷卡並綁卡（更新到期自動續購），other = 導轉式（ATM、行動支付；不開分期） */
  method?: "card" | "other";
  /** 新台幣、一次付清的方案才有優惠碼 */
  couponEnabled: boolean;
  /** 已登入的 email：直接帶入，只顯示「授權碼寄到 …」 */
  signedInEmail?: string;
  /** 帳號上的名字：預先填進選填的名字欄位 */
  signedInName?: string;
  /** 有設定 GOOGLE_CLIENT_ID 才顯示「用 Google 繼續」 */
  googleClientId?: string;
  /**
   * 新台幣訂閱一頁完成：有這個就在 email 下面直接放 SHOPLINE 刷卡欄位，整頁只有刷卡表單的那一顆付款按鈕
   * （reports/結帳兩次付款按鈕深度分析-2026-11-28.md）
   */
  card?: {
    config: { clientKey: string; merchantId: string; sandbox: boolean };
    amountMinor: number;
    language: string;
    labels: { loading: string; loadError: string; submit: string; pending: string; failed: string; cardTitle: string };
    hint?: string;
  };
  locale: string;
  t: {
    emailLabel: string;
    emailHint: string;
    nameLabel: string;
    nameOptional: string;
    pay: string;
    paying: string;
    /** 一頁訂閱：按付款時 email 格式不對 */
    emailInvalid: string;
    /** 付款按鈕下方：下一頁可以選的付款方式 */
    payHint?: string;
    /** 已登入時 email 上方的小標「授權碼寄到」 */
    sendTo: string;
    google: GoogleCopy;
    coupon: CouponCopy;
  };
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});
  const [email, setEmail] = useState(signedInEmail ?? "");
  const [name, setName] = useState(signedInName ?? "");
  // 已登入：收起 email 欄位，按「更換」才展開
  const [editing, setEditing] = useState(!signedInEmail);
  const collapsed = !editing && Boolean(signedInEmail);
  // Google 驗證過的 email；使用者改了欄位內容就不再標示為已驗證
  const [verified, setVerified] = useState<string>();
  const fromGoogle = verified !== undefined && verified === email;

  const [emailError, setEmailError] = useState<string>();
  const [couponOpen, setCouponOpen] = useState(false);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<Applied | null>(null);
  const [couponError, setCouponError] = useState<string>();
  const [checking, startChecking] = useTransition();
  const price = currency === "usd" ? `US$${priceUsd}` : twd(priceTwd);

  function applyCoupon() {
    if (!code.trim()) return;
    setCouponError(undefined);
    startChecking(async () => {
      const result = await previewCoupon(plan, code);
      if (result.code && result.discountTwd !== undefined && result.totalTwd !== undefined) {
        setApplied({ code: result.code, discountTwd: result.discountTwd, totalTwd: result.totalTwd });
        setCouponOpen(false);
      } else {
        setCouponError(result.error);
      }
    });
  }

  return (
    <div>
      {/* 金額：沒有優惠時只有這一行 */}
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{planName}</span>
        <span
          className={
            applied
              ? "text-sm text-subtle tabular-nums line-through transition-[font-size,color] duration-300 ease-site"
              : "text-3xl font-semibold tracking-[-0.03em] tabular-nums transition-[font-size,color] duration-300 ease-site"
          }
        >
          <AnimatedAmount value={price} />
        </span>
      </div>

      {couponEnabled && (
        <div className="mt-3">
          <AnimatePresence mode="wait" initial={false}>
          {applied ? (
            <motion.div
              key="applied"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: EASE_SITE }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="text-subtle">{t.coupon.label}</span>
                  <span className="truncate rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">{applied.code}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setApplied(null);
                      setCode("");
                    }}
                    className="shrink-0 text-xs text-subtle underline underline-offset-2 hover:text-fg"
                  >
                    {t.coupon.remove}
                  </button>
                </span>
                <span className="shrink-0 tabular-nums text-[color:var(--sunui-success)]">−{twd(applied.discountTwd)}</span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-line pt-3">
                <span className="font-medium">{t.coupon.total}</span>
                <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">
                  <AnimatedAmount value={twd(applied.totalTwd)} />
                </span>
              </div>
            </motion.div>
          ) : couponOpen ? (
            <motion.div
              key="open"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: EASE_SITE }}
              className="overflow-hidden p-px"
            >
              <div className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyCoupon();
                    }
                  }}
                  placeholder={t.coupon.placeholder}
                  aria-label={t.coupon.placeholder}
                  autoFocus
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={32}
                  className="h-10 min-w-0 flex-1 rounded-md border border-line bg-bg px-3 font-mono text-sm uppercase outline-none placeholder:font-sans placeholder:normal-case focus:border-fg"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={checking || !code.trim()}
                  className="h-10 shrink-0 rounded-md border border-line px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                >
                  {t.coupon.apply}
                </button>
              </div>
              {couponError && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {couponError}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.button
              key="toggle"
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setCouponOpen(true)}
              className="text-sm text-subtle underline underline-offset-2 hover:text-fg"
            >
              {t.coupon.toggle}
            </motion.button>
          )}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-5 space-y-3 border-t border-line pt-5">
        {googleClientId && !collapsed && (
          <>
            <GoogleButton
              clientId={googleClientId}
              locale={locale}
              className="rounded-md border border-line bg-card text-fg hover:bg-muted"
              labels={{ idle: t.google.button, pending: t.google.pending, loadError: t.google.loadError }}
              onCredential={async (credential) => {
                const result = await googleCheckoutEmail(credential);
                if (!result.email) return result.error ?? t.google.failed;
                setEmail(result.email);
                setVerified(result.email);
                if (result.name) setName((current) => current || result.name || "");
                return undefined;
              }}
            />
            <div className="flex items-center gap-3 text-xs text-subtle">
              <span className="h-px flex-1 bg-line" />
              {t.google.divider}
              <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        <form action={card ? undefined : action} onSubmit={card ? (e) => e.preventDefault() : undefined} className="space-y-3">
          <input type="hidden" name="plan" value={plan} />
          <input type="hidden" name="currency" value={currency} />
          <input type="hidden" name="method" value={method} />
          <input type="hidden" name="coupon" value={applied?.code ?? ""} />
          {collapsed ? (
            <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
              <input type="hidden" name="email" value={email} />
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-fg text-sm font-semibold uppercase text-bg">
                {email.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-subtle">{t.sendTo}</span>
                <span className="block truncate text-sm font-medium">{email}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setEmail("");
                  setEditing(true);
                }}
                className="shrink-0 text-xs text-subtle underline underline-offset-2 hover:text-fg"
              >
                {t.google.change}
              </button>
            </div>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t.emailLabel}</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError(undefined);
                }}
                className="h-11 w-full rounded-md border border-line bg-bg px-3 text-sm shadow-[inset_0_1px_2px_rgb(0_0_0/0.06)] transition-[border-color,box-shadow] outline-none focus:border-fg focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_22%,transparent)]"
              />
              {fromGoogle ? (
                <span className="flex items-center gap-2 text-xs text-subtle">
                  <span className="text-[color:var(--sunui-success)]">✓ {t.google.filled}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("");
                      setVerified(undefined);
                    }}
                    className="underline underline-offset-2 hover:text-fg"
                  >
                    {t.google.change}
                  </button>
                </span>
              ) : (
                <span className="block text-xs text-subtle">{t.emailHint}</span>
              )}
            </label>
          )}
          {/* 名字選填：不擋結帳，只讓後台與客服知道買家是誰 */}
          <label className="block space-y-1.5">
            <span className="flex items-baseline justify-between text-sm font-medium">
              {t.nameLabel}
              <span className="text-xs font-normal text-subtle">{t.nameOptional}</span>
            </span>
            <input
              name="name"
              type="text"
              autoComplete="name"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-md border border-line bg-bg px-3 text-sm shadow-[inset_0_1px_2px_rgb(0_0_0/0.06)] transition-[border-color,box-shadow] outline-none focus:border-fg focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_22%,transparent)]"
            />
          </label>
          {(card ? emailError : state.error) && (
            <p role="alert" className="text-sm text-destructive">
              {card ? emailError : state.error}
            </p>
          )}
          {!card && (
          <button
            type="submit"
            disabled={pending || checking}
            className="group shine flex h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-medium disabled:opacity-60 btn-primary"
          >
            {pending ? (
              <>
                <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
                {t.paying}
              </>
            ) : (
              <>
                {t.pay}
                <span aria-hidden="true" className="transition-transform duration-200 ease-site group-hover:translate-x-0.5">→</span>
              </>
            )}
          </button>
          )}
          {!card && t.payHint && <p className="text-center text-xs text-subtle">{t.payHint}</p>}
        </form>
        {card && (
          <div className="space-y-3 pt-2">
            <p className="text-sm font-medium">{card.labels.cardTitle}</p>
            <ShoplineCardForm
              config={card.config}
              amountMinor={card.amountMinor}
              language={card.language}
              labels={card.labels}
              hint={card.hint}
              doneUrl="/checkout/done"
              validate={() => {
                const value = email.trim();
                const message = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : t.emailInvalid;
                setEmailError(message);
                if (message) setEditing(true);
                return message;
              }}
              onFieldError={(_, message) => {
                setEmailError(message);
                setEditing(true);
              }}
              onPaySession={(paySession) => subscribeWithCard(plan, email, paySession)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

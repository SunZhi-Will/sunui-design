"use client";

import { useActionState, useState } from "react";

import { GoogleButton } from "@/components/google-button";

import { googleCheckoutEmail, startCheckout, type CheckoutState } from "../actions";

type GoogleCopy = { button: string; pending: string; loadError: string; failed: string; divider: string; filled: string; change: string };

export function CheckoutForm({
  plan,
  currency,
  method = "card",
  signedInEmail,
  googleClientId,
  locale,
  t,
}: {
  plan: string;
  currency: "twd" | "usd";
  /** 新台幣買斷：card = 內嵌式刷卡並綁卡（更新到期自動續購），other = 導轉式（分期、ATM、行動支付、零卡） */
  method?: "card" | "other";
  /** 已登入的 email：直接帶入，只顯示「授權碼寄到 …」，頁面上只剩付款按鈕 */
  signedInEmail?: string;
  /** 有設定 GOOGLE_CLIENT_ID 才顯示「用 Google 繼續」 */
  googleClientId?: string;
  locale: string;
  t: {
    emailLabel: string;
    emailHint: string;
    pay: string;
    paying: string;
    /** 付款按鈕下方：下一頁可以選的付款方式 */
    payHint?: string;
    /** 已登入時 email 上方的小標「授權碼寄到」 */
    sendTo: string;
    google: GoogleCopy;
  };
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});
  const [email, setEmail] = useState(signedInEmail ?? "");
  // 已登入：收起 email 欄位，按「更換」才展開
  const [editing, setEditing] = useState(!signedInEmail);
  const collapsed = !editing && Boolean(signedInEmail);
  // Google 驗證過的 email；使用者改了欄位內容就不再標示為已驗證
  const [verified, setVerified] = useState<string>();
  const fromGoogle = verified !== undefined && verified === email;

  return (
    <div className="space-y-3">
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

      <form action={action} className="space-y-3">
        <input type="hidden" name="plan" value={plan} />
        <input type="hidden" name="currency" value={currency} />
        <input type="hidden" name="method" value={method} />
        {collapsed ? (
          <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
            <input type="hidden" name="email" value={email} />
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-fg text-sm font-semibold uppercase text-bg"
            >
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
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-md border border-line bg-bg px-3 text-sm outline-none focus:border-fg"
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
            ) : null}
            <span className="block text-xs text-subtle">{t.emailHint}</span>
          </label>
        )}
        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="h-12 w-full rounded-lg px-4 text-[15px] font-medium disabled:opacity-50 btn-primary"
        >
          {pending ? t.paying : t.pay}
        </button>
        {t.payHint && <p className="text-center text-xs text-subtle">{t.payHint}</p>}
      </form>
    </div>
  );
}

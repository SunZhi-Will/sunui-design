"use client";

import { useEffect, useRef, useState } from "react";

import "@/components/pricing/pricing.css";

// SHOPLINE Payments 內嵌式刷卡表單（綁卡）。SDK 從 SHOPLINE 的 CDN 載入，卡號只在 SHOPLINE 的 iframe 裡。
// 流程：createPayment() 拿 paySession → 交給伺服器呼叫 payment/create → 伺服器回 nextAction → pay(nextAction)
// 完成付款（需要 3D 驗證時 SDK 會自己導去發卡行，再回到 returnUrl）。文件：docs.shoplinepayments.com/guide/quick/

const SDK_URL = "https://cdn.shoplinepayments.com/sdk/v1/payment-web.js";

type SdkError = { code?: string; message?: string };
type SdkPayment = {
  createPayment: () => Promise<{ paySession?: string; error?: SdkError }>;
  pay: (nextAction: unknown) => Promise<{ error?: SdkError } | undefined>;
  destroy?: () => void;
};
type SdkFactory = (options: Record<string, unknown>) => Promise<{ payment?: SdkPayment; error?: SdkError }>;

declare global {
  interface Window {
    ShoplinePayments?: SdkFactory;
  }
}

let loading: Promise<SdkFactory> | null = null;

function loadSdk() {
  if (typeof window !== "undefined" && window.ShoplinePayments) return Promise.resolve(window.ShoplinePayments);
  loading ??= new Promise<SdkFactory>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => (window.ShoplinePayments ? resolve(window.ShoplinePayments) : reject(new Error("sdk")));
    script.onerror = () => {
      loading = null;
      reject(new Error("sdk"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export type CardSubmitResult = { nextAction?: unknown; done?: boolean; error?: string; field?: "email"; doneUrl?: string };

export function ShoplineCardForm({
  config,
  amountMinor,
  language,
  onPaySession,
  doneUrl,
  labels,
  validate,
  onFieldError,
  hint,
}: {
  config: { clientKey: string; merchantId: string; sandbox: boolean };
  /** 新台幣 × 100 */
  amountMinor: number;
  language: string;
  /** 把 paySession 交給伺服器（server action），回 nextAction 或錯誤 */
  onPaySession: (paySession: string) => Promise<CardSubmitResult>;
  /** 不需要 nextAction 就完成時要去的頁面 */
  doneUrl: string;
  labels: { loading: string; loadError: string; submit: string; pending: string; failed: string };
  /** 按下付款、還沒呼叫 SDK 前的檢查（例如結帳頁的 email）；回錯誤訊息就停下來 */
  validate?: () => string | undefined;
  /** 伺服器回的錯誤屬於某個外部欄位（email）時交給呼叫端顯示，卡號欄位不清空 */
  onFieldError?: (field: "email", message: string) => void;
  /** 付款按鈕下方的一行小字 */
  hint?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const payment = useRef<SdkPayment | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    loadSdk()
      .then(async (factory) => {
        if (cancelled || !container.current) return;
        const { payment: instance, error: initError } = await factory({
          clientKey: config.clientKey,
          merchantId: config.merchantId,
          paymentMethod: "CreditCard",
          currency: "TWD",
          amount: amountMinor,
          element: "#slp-card",
          language,
          ...(config.sandbox ? { env: "sandbox" } : {}),
          // 訂閱一定要存卡：不給勾選框（switchVisible false 代表強制綁卡），顯示信用卡與定期扣款協議
          paymentInstrument: {
            bindCard: {
              enable: true,
              protocol: { switchVisible: false, textType: { paymentAgreement: true, subscribeAgreement: true } },
            },
          },
        });
        if (cancelled) return instance?.destroy?.();
        if (!instance || initError) return setState("error");
        payment.current = instance;
        setState("ready");
      })
      .catch(() => !cancelled && setState("error"));
    return () => {
      cancelled = true;
      payment.current?.destroy?.();
      payment.current = null;
    };
  }, [config.clientKey, config.merchantId, config.sandbox, amountMinor, language]);

  async function submit() {
    const instance = payment.current;
    if (!instance || pending) return;
    setError(undefined);
    const invalid = validate?.();
    if (invalid) return;
    setPending(true);
    try {
      // createPayment 要在點擊當下呼叫（文件：不然部分付款方式會失敗）
      const { paySession, error: createError } = await instance.createPayment();
      if (createError || !paySession) {
        setPending(false);
        // 欄位沒填好時 SDK 會在表單上標出來，這裡不重複顯示原始訊息
        return;
      }
      const result = await onPaySession(paySession);
      if (result.error) {
        if (result.field && onFieldError) onFieldError(result.field, result.error);
        else setError(result.error);
        setPending(false);
        return;
      }
      if (result.nextAction) {
        const payResult = await instance.pay(result.nextAction);
        if (payResult?.error) {
          setError(labels.failed);
          setPending(false);
        }
        // 成功時 SDK 會導到 returnUrl
        return;
      }
      window.location.assign(result.doneUrl ?? doneUrl);
    } catch {
      setError(labels.failed);
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* SHOPLINE 的欄位與協議文字是固定的深色字、白色輸入框，不跟網站深色主題。
          所以放在一塊固定淺色的底板上：深色模式也看得清楚，白色輸入框在淺灰底上有邊界。 */}
      <div className="relative overflow-hidden rounded-xl bg-[#f4f4f5] p-3 text-[#2c2c2c] shadow-[inset_0_1px_2px_rgb(0_0_0/0.06),0_0_0_1px_rgb(0_0_0/0.05)] [color-scheme:light] sm:p-4">
        <div
          id="slp-card"
          ref={container}
          className={`transition-opacity duration-300 ease-site ${state === "ready" ? "min-h-24 opacity-100" : "min-h-[13.25rem] opacity-0"}`}
        />
        {state === "loading" && (
          // 佔位和真的欄位一樣高；脈動慢、對比低（SITE-MOTION 第 4 節），載好後表單淡入
          <div className="absolute inset-3 space-y-2.5 sm:inset-4" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 rounded-md bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06)]">
                <div
                  className="m-3.5 h-3 animate-pulse rounded bg-black/[0.06] [animation-duration:2.2s]"
                  style={{ width: `${[38, 46, 32, 26][i]}%`, animationDelay: `${i * 120}ms` }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      {state === "loading" && <p className="text-sm text-subtle">{labels.loading}</p>}
      {state === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {labels.loadError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={submit}
        disabled={state !== "ready" || pending}
        className="shine flex h-12 w-full items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-medium disabled:opacity-50 btn-primary"
      >
        {pending ? (
          <>
            <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
            {labels.pending}
          </>
        ) : (
          <>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            {labels.submit}
          </>
        )}
      </button>
      {hint && <p className="text-center text-xs text-subtle">{hint}</p>}
    </div>
  );
}

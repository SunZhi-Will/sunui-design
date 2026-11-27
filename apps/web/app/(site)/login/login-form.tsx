"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { GoogleButton } from "@/components/google-button";

import { loginWithGoogle, sendCode, verifyCode, type CodeState } from "./actions";

type Labels = {
  google: string;
  googlePending: string;
  googleLoadError: string;
  orEmail: string;
  email: string;
  placeholder: string;
  sendCode: string;
  sending: string;
  codeTitle: string;
  codeSent: string;
  codeLabel: string;
  verify: string;
  verifying: string;
  resend: string;
  resendIn: string;
  changeEmail: string;
  devCode: string;
};

const INPUT =
  "h-11 w-full rounded-md bg-card px-3.5 text-[15px] shadow-e1 outline-none transition-shadow placeholder:text-subtle/60 focus:shadow-[0_0_0_1px_var(--color-fg)]";
const RESEND_SECONDS = 60;

/** Google 在上、電子郵件驗證碼在下（Sunkoro 的順序）。驗證碼分兩步：寄碼、輸入碼。 */
export function LoginForm({
  next,
  join,
  googleClientId,
  locale,
  t,
}: {
  next: string;
  join: boolean;
  googleClientId?: string;
  locale: string;
  t: Labels;
}) {
  const [sent, send, sending] = useActionState<CodeState, FormData>(sendCode, { step: "email" });
  const [checked, verify, verifying] = useActionState<CodeState, FormData>(verifyCode, { step: "code" });
  // 「改用其他信箱」回到第一步：換 key 重掛第一步的表單，不必動 action 的狀態
  const [editing, setEditing] = useState(false);
  const onCodeStep = sent.step === "code" && !editing;

  return (
    <div>
      {googleClientId && !onCodeStep && (
        <>
          <GoogleButton
            clientId={googleClientId}
            locale={locale}
            onCredential={(credential) => loginWithGoogle(credential, next, join)}
            labels={{ idle: t.google, pending: t.googlePending, loadError: t.googleLoadError }}
          />
          <div className="my-6 flex items-center gap-3 text-xs text-subtle">
            <span className="h-px flex-1 bg-line" />
            {t.orEmail}
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      {onCodeStep ? (
        <CodeStep
          key={sent.sentAt}
          email={sent.email ?? ""}
          sentAt={sent.sentAt ?? 0}
          devCode={sent.devCode}
          error={checked.error}
          verify={verify}
          verifying={verifying}
          resend={send}
          resending={sending}
          onChangeEmail={() => setEditing(true)}
          next={next}
          join={join}
          t={t}
        />
      ) : (
        <form
          action={(data) => {
            setEditing(false);
            send(data);
          }}
          className="space-y-3"
        >
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t.email}</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={sent.email}
              placeholder={t.placeholder}
              required
              className={INPUT}
            />
          </label>
          {sent.error && (
            <p role="alert" className="text-sm text-destructive">
              {sent.error}
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className={
              googleClientId
                ? "h-11 w-full rounded-md bg-card px-4 text-[15px] font-medium shadow-e1 transition-colors hover:bg-surface-hover disabled:opacity-50"
                : "h-11 w-full rounded-md px-4 text-[15px] font-medium disabled:opacity-50 btn-primary"
            }
          >
            {sending ? t.sending : t.sendCode}
          </button>
        </form>
      )}
    </div>
  );
}

function CodeStep({
  email,
  sentAt,
  devCode,
  error,
  verify,
  verifying,
  resend,
  resending,
  onChangeEmail,
  next,
  join,
  t,
}: {
  email: string;
  sentAt: number;
  devCode?: string;
  error?: string;
  verify: (data: FormData) => void;
  verifying: boolean;
  resend: (data: FormData) => void;
  resending: boolean;
  onChangeEmail: () => void;
  next: string;
  join: boolean;
  t: Labels;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [left, setLeft] = useState(() => Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - sentAt) / 1000)));
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);

  const [before, after] = t.codeSent.split("{email}");

  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-fg text-bg">
          <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{t.codeTitle}</p>
          <p className="mt-1 text-sm leading-relaxed text-subtle">
            {before}
            <span className="font-medium break-all text-fg">{email}</span>
            {after}
          </p>
        </div>
      </div>

      {devCode && (
        <p className="mt-4 rounded-md border border-dashed border-line px-3 py-2 font-mono text-xs text-subtle">
          {t.devCode.replace("{code}", devCode)}
        </p>
      )}

      <form ref={form} action={verify} className="mt-6 space-y-3">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next} />
        {join && <input type="hidden" name="join" value="1" />}
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t.codeLabel}</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            placeholder="000000"
            aria-invalid={error ? true : undefined}
            onChange={(e) => {
              const digits = e.currentTarget.value.replace(/\D/g, "").slice(0, 6);
              e.currentTarget.value = digits;
              // 貼上或自動填入 6 碼就直接送出
              if (digits.length === 6 && !verifying) form.current?.requestSubmit();
            }}
            className={`${INPUT} h-14 text-center font-mono text-2xl tracking-[0.5em] placeholder:tracking-[0.5em]`}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <button type="submit" disabled={verifying} className="h-11 w-full rounded-md px-4 text-[15px] font-medium disabled:opacity-50 btn-primary">
          {verifying ? t.verifying : t.verify}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" onClick={onChangeEmail} className="text-subtle underline-offset-4 hover:text-fg hover:underline">
          {t.changeEmail}
        </button>
        <form action={resend}>
          <input type="hidden" name="email" value={email} />
          <button
            type="submit"
            disabled={left > 0 || resending}
            className="font-medium underline-offset-4 hover:underline disabled:font-normal disabled:text-subtle disabled:no-underline"
          >
            {left > 0 ? t.resendIn.replace("{s}", String(left)) : resending ? t.sending : t.resend}
          </button>
        </form>
      </div>
    </div>
  );
}

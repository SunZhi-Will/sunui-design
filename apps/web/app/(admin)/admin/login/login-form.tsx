"use client";

import { useActionState } from "react";

import { Icon } from "../icons";
import { GoogleButton } from "@/components/google-button";

import { loginWithGoogle, requestLoginLink, type LoginState } from "./actions";

const INPUT =
  "h-11 w-full rounded-lg border border-line bg-bg px-3.5 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-subtle/60 focus:border-fg focus:shadow-[0_0_0_3px_var(--muted)]";
const PRIMARY =
  "inline-flex h-11 w-full items-center justify-center rounded-lg bg-fg px-4 text-sm font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-50";
const SECONDARY =
  "inline-flex h-11 w-full items-center justify-center rounded-lg border border-line bg-card px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50";

/** 正式站只有 Google；本機開發另外有 email 登入連結（emailLink）。 */
export function LoginForm({
  googleClientId,
  emailLink,
}: {
  googleClientId?: string;
  emailLink: boolean;
}) {
  const [linkState, requestLink, sending] = useActionState<
    LoginState,
    FormData
  >(requestLoginLink, {});

  if (linkState.sent) {
    return (
      <div role="status" className="flex gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Icon name="check" />
        </span>
        <div className="text-sm">
          <p className="font-medium">請到信箱收信</p>
          <p className="mt-1 text-subtle">
            如果這個 email 有權限，登入連結已經寄出（15
            分鐘內有效）。請用這個瀏覽器開啟；沒收到的話看一下垃圾郵件。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {googleClientId && (
        <>
          <GoogleButton
            clientId={googleClientId}
            onCredential={async (credential) =>
              (await loginWithGoogle(credential))?.error
            }
            labels={{
              idle: "使用 Google 帳號登入",
              pending: "驗證 Google 帳號中…",
              loadError: "無法載入 Google 登入，請重新整理再試。",
            }}
          />
          {emailLink && (
            <div className="my-6 flex items-center gap-3 text-xs text-subtle">
              <span className="h-px flex-1 bg-line" />
              或用 email（只有本機）
              <span className="h-px flex-1 bg-line" />
            </div>
          )}
        </>
      )}

      {!googleClientId && !emailLink && (
        <p role="alert" className="text-sm text-destructive">
          Google 登入尚未設定（GOOGLE_CLIENT_ID）。
        </p>
      )}

      {emailLink && (
        <form action={requestLink} className="space-y-3">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-label="Email"
            placeholder="you@example.com"
            className={INPUT}
          />
          {linkState.error && (
            <p role="alert" className="text-sm text-destructive">
              {linkState.error}
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className={googleClientId ? SECONDARY : PRIMARY}
          >
            {sending ? "寄送中…" : "寄送登入連結"}
          </button>
        </form>
      )}
    </div>
  );
}

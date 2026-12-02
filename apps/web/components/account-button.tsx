"use client";

import Link from "@/components/locale-link";

import { useSignedInInitial } from "@/components/signed-in";

type Props = {
  labels: { account: string; signIn: string };
  /** 動態頁面（帳號、結帳）由伺服器給確定的狀態；公開頁面不給，改讀瀏覽器的登入提示。 */
  server?: { email: string | null };
};

/** 頁首的帳號鈕：登入後是信箱首字的圓形，沒登入是人像圖示，都連到帳號或登入頁。 */
export function AccountButton({ labels, server }: Props) {
  const hint = useSignedInInitial();
  const initial = server ? (server.email ? server.email.slice(0, 1) : null) : hint;
  const title = initial ? (server?.email ? `${labels.account} (${server.email})` : labels.account) : labels.signIn;
  return (
    <Link
      href={initial ? "/account" : "/login"}
      aria-label={initial ? labels.account : labels.signIn}
      title={title}
      className="grid size-8 place-items-center rounded-md text-subtle transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
    >
      {initial ? (
        <span className="grid size-6 place-items-center rounded-full bg-fg text-[12px] leading-none font-semibold text-bg uppercase [text-box:trim-both_cap_alphabetic]">
          {initial}
        </span>
      ) : (
        <PersonMark />
      )}
    </Link>
  );
}

function PersonMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.75" />
      <path d="M2.75 13.75c.75-2.5 2.75-3.75 5.25-3.75s4.5 1.25 5.25 3.75" />
    </svg>
  );
}

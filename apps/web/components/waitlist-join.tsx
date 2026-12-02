"use client";

import Link from "@/components/locale-link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { joinWaitlistNow } from "@/app/(site)/login/actions";
import { format } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

type Place = { position: number; total: number } | null;

/**
 * 候補名單：加入要先登入（名次記在帳號上）。
 * 沒登入：一顆「登入並加入」連到 /login?join=1，登入完回到這頁，這裡就會顯示名次。
 * 已登入還沒加入：一鍵加入。已加入：顯示名次。
 */
export function WaitlistJoin({
  email,
  initial,
  next,
  className,
  messages: t,
}: {
  email: string | null;
  initial: Place;
  next: string;
  className?: string;
  messages: Messages["waitlist"];
}) {
  const router = useRouter();
  const [place, setPlace] = useState<Place>(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const loginHref = `/login?join=1&next=${encodeURIComponent(next)}`;

  if (place) {
    return (
      <div role="status" className={cn("flex items-center gap-3 rounded-md bg-card px-4 py-3 shadow-e1", className)}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-fg text-bg">
          <svg viewBox="0 0 16 16" aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        </span>
        <div className="min-w-0 flex-1 text-left">
          <p className="text-sm font-medium">{t.joined}</p>
          <p className="text-sm text-subtle tabular-nums">{format(t.position, { position: place.position, total: place.total })}</p>
        </div>
        <Link href="/account" className="shrink-0 text-sm font-medium underline-offset-4 hover:underline">
          {t.viewAccount}
        </Link>
      </div>
    );
  }

  return (
    <div className={cn("grid gap-2", className)}>
      {email ? (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError("");
              const result = await joinWaitlistNow();
              if (result.ok) setPlace({ position: result.position, total: result.total });
              else if (result.signIn) router.push(loginHref);
              else setError(result.error);
            })
          }
          className="flex h-11 w-full min-w-0 items-center justify-center rounded-md px-4 text-sm font-medium disabled:opacity-60 btn-primary"
        >
          <span className="truncate">{pending ? t.joining : format(t.joinAs, { email })}</span>
        </button>
      ) : (
        <Link href={loginHref} className="flex h-11 w-full items-center justify-center rounded-md px-4 text-sm font-medium btn-primary">
          {t.signInToJoin}
        </Link>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        !email && <p className="text-xs leading-relaxed text-subtle">{t.signInNote}</p>
      )}
    </div>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import { useSignedInInitial } from "@/components/signed-in";
import type { Messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

type Labels = Messages["feedback"];
type Kind = keyof Labels["kinds"];
type Phase = { state: "idle" } | { state: "sending" } | { state: "sent" } | { state: "error"; message: string };

const FIELD =
  "w-full rounded-md bg-bg px-3 text-[15px] text-fg shadow-e1 outline-none transition-shadow placeholder:text-subtle/60 focus:shadow-[0_0_0_1px_var(--color-fg)]";

/** 頁尾的「回報問題」：原生 dialog，送到 /api/feedback。登入的人不用填 email。 */
// signedIn 沒給（公開頁面是靜態快取的）時改看瀏覽器的登入提示
export function FeedbackButton({ t, signedIn: known, className }: { t: Labels; signedIn?: boolean; className?: string }) {
  const hint = useSignedInInitial();
  const signedIn = known ?? Boolean(hint);
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const [kind, setKind] = useState<Kind>("bug");
  const [phase, setPhase] = useState<Phase>({ state: "idle" });

  const open = () => {
    if (phase.state !== "sending") setPhase({ state: "idle" });
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  async function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    setPhase({ state: "sending" });
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        message: data.get("message"),
        email: data.get("email") ?? "",
        website: data.get("website"),
        page: pathname + (typeof window !== "undefined" ? window.location.search : ""),
      }),
    }).catch(() => null);
    const result = (await response?.json().catch(() => null)) as { ok?: boolean; error?: keyof Labels["errors"] } | null;
    if (response?.ok && result?.ok) {
      form.reset();
      setPhase({ state: "sent" });
      return;
    }
    const key = result?.error && result.error in t.errors ? result.error : "failed";
    setPhase({ state: "error", message: t.errors[key] });
  }

  return (
    <>
      <button type="button" onClick={open} className={cn("hover:text-fg", className)}>
        {t.open}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="feedback-title"
        onClick={(event) => event.target === dialog.current && close()}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl bg-card p-0 text-fg shadow-e2 backdrop:bg-black/50"
      >
        {phase.state === "sent" ? (
          <div className="p-6">
            <p role="status" className="text-[15px]">
              {t.thanks}
            </p>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={close} className="h-10 rounded-md bg-fg px-4 text-sm font-medium text-bg">
                {t.close}
              </button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4 p-6"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(event.currentTarget);
            }}
          >
            <div>
              <h2 id="feedback-title" className="text-lg font-semibold">
                {t.title}
              </h2>
              <p className="mt-1 text-sm text-subtle">{t.intro}</p>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{t.kind}</legend>
              <div role="radiogroup" className="flex flex-wrap gap-2">
                {(Object.keys(t.kinds) as Kind[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={kind === key}
                    onClick={() => setKind(key)}
                    className={cn(
                      "h-9 rounded-full px-3.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-fg",
                      kind === key ? "bg-fg text-bg" : "bg-muted text-subtle hover:text-fg",
                    )}
                  >
                    {t.kinds[key]}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t.message}</span>
              <textarea name="message" required minLength={3} maxLength={2000} rows={5} placeholder={t.placeholder} className={cn(FIELD, "py-2.5")} />
            </label>

            {signedIn ? (
              <p className="text-sm text-subtle">{t.signedIn}</p>
            ) : (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">{t.email}</span>
                <input name="email" type="email" autoComplete="email" maxLength={254} className={cn(FIELD, "h-10")} />
              </label>
            )}

            {/* 蜜罐：真人看不到，機器人會填 */}
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

            {phase.state === "error" && (
              <p role="alert" className="text-sm text-destructive">
                {phase.message}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={close} className="h-10 rounded-md px-4 text-sm text-subtle hover:text-fg">
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={phase.state === "sending"}
                className="h-10 rounded-md bg-fg px-4 text-sm font-medium text-bg disabled:opacity-60"
              >
                {phase.state === "sending" ? t.sending : t.send}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

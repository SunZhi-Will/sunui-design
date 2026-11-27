import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { MemberCard } from "@/app/(site)/account/member-card";
import { googleClientId } from "@/lib/google-auth";
import { getI18n } from "@/lib/i18n-server";
import { currentUserEmail } from "@/lib/user-auth";
import { safeNext } from "@/lib/user-session";

import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.login.metaTitle, robots: { index: false } };
}

/**
 * 登入頁 /login?next=…&join=1。版面沿用作者 KapZoom、Sunkoro 的登入頁：一邊是品牌與好處，一邊是表單；手機只留表單。
 * 沒有密碼：Google 或電子郵件驗證碼，第一次登入就建立帳號。標題依 next 與 join 換成貼近情境的一句。
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; join?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const join = params.join === "1";
  if (await currentUserEmail()) redirect(next);

  const { locale, m } = await getI18n();
  const t = m.login;
  const [title, lead] = join
    ? [t.titleJoin, t.leadJoin]
    : next.startsWith("/checkout") || next.startsWith("/go/checkout")
      ? [t.titleCheckout, t.leadCheckout]
      : [t.titleDefault, t.leadDefault];

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 py-12 sm:py-20 md:grid-cols-[1fr_1.05fr] md:gap-16">
      {/* 品牌側：會員卡與三個好處。手機收起來，表單放最前面 */}
      <aside className="hidden md:block">
        <div className="mx-auto max-w-[420px]">
          <MemberCard plan="SunUI" keyText="sunui_••••••••" blank />
        </div>
        <ul className="mx-auto mt-10 max-w-[420px] space-y-5">
          {t.benefits.map((item, i) => (
            <li key={item.title} className="flex gap-3.5">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-card text-xs font-semibold tabular-nums shadow-e1">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-subtle">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      <section className="mx-auto w-full max-w-[400px] md:mx-0 md:justify-self-end">
        <p className="text-xs font-medium tracking-[0.16em] text-subtle uppercase">{t.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-pretty text-subtle">{lead}</p>
        <div className="mt-8">
          <LoginForm
            next={next}
            join={join}
            googleClientId={googleClientId()}
            locale={locale}
            t={{
              google: t.google,
              googlePending: t.googlePending,
              googleLoadError: t.googleLoadError,
              orEmail: t.orEmail,
              email: t.email,
              placeholder: t.placeholder,
              sendCode: t.sendCode,
              sending: t.sending,
              codeTitle: t.codeTitle,
              codeSent: t.codeSent,
              codeLabel: t.codeLabel,
              verify: t.verify,
              verifying: t.verifying,
              resend: t.resend,
              resendIn: t.resendIn,
              changeEmail: t.changeEmail,
              devCode: t.devCode,
            }}
          />
        </div>
        <p className="mt-8 border-t border-line pt-6 text-xs leading-relaxed text-subtle">{t.firstTime}</p>
        <p className="mt-2 text-xs leading-relaxed text-subtle">{t.privacy}</p>
      </section>
    </div>
  );
}

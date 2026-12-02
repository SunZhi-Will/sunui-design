import Link from "@/components/locale-link";

import { format } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { anyCheckoutReady } from "@/lib/payments";
import { getUser, waitlistPosition } from "@/lib/users";

import { signOut } from "../login/actions";
import { JoinWaitlistButton, SavedCount } from "./overview-client";

type Me = Messages["login"]["me"];

/**
 * 登入後 /account 最上面的總覽：打招呼、登入的信箱、候補名單、收藏、（沒有授權時）Pro。
 * 有 Pro 授權時，授權卡片接在這段下面（page.tsx）。
 */
export async function AccountOverview({ email, t, signOutLabel, hasLicense }: { email: string; t: Me; signOutLabel: string; hasLicense: boolean }) {
  const [user, place] = await Promise.all([getUser(email).catch(() => null), waitlistPosition(email).catch(() => null)]);
  const name = user?.name || email.split("@")[0];
  // 開賣後不再收候補，帳戶頁也不顯示候補名單卡片
  const salesOpen = anyCheckoutReady();

  return (
    <section>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar name={name} picture={user?.picture} />
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-[0.16em] text-subtle uppercase">{t.eyebrow}</p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight sm:text-4xl">{format(t.hello, { name })}</h1>
            <p className="mt-1.5 text-sm break-all text-subtle">{format(t.signedInAs, { email })}</p>
          </div>
        </div>
        <form action={signOut}>
          <button type="submit" className="h-9 rounded-md bg-card px-3.5 text-sm font-medium shadow-e1 transition-colors hover:bg-surface-hover">
            {signOutLabel}
          </button>
        </form>
      </header>

      <div className={`mt-10 grid gap-4 ${hasLicense ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {!salesOpen && (
          <Card title={t.waitlistTitle}>
            <JoinWaitlistButton
              initial={place}
              labels={{ on: t.waitlistOn, note: t.waitlistNote, off: t.waitlistOff, joinedNow: t.joinedNow, join: t.join, joining: t.joining }}
            />
          </Card>
        )}
        <Card title={t.savedTitle}>
          <SavedCount labels={{ count: t.savedCount, none: t.savedNone }} />
          <Link href="/blocks?saved=1" className="mt-5 inline-flex h-9 items-center rounded-md bg-bg px-3.5 text-sm font-medium shadow-e1 transition-colors hover:bg-surface-hover">
            {t.browse}
          </Link>
        </Card>
        {!hasLicense && (
          <Card title={t.proTitle}>
            <p className="text-sm leading-relaxed text-subtle">{t.proNone}</p>
            <Link href="/pricing" className="mt-5 inline-flex h-9 items-center rounded-md px-3.5 text-sm font-medium btn-primary">
              {t.seePlans}
            </Link>
          </Card>
        )}
      </div>
    </section>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start rounded-xl bg-card p-6 shadow-e1">
      <h2 className="mb-3 text-xs font-medium tracking-[0.16em] text-subtle uppercase">{title}</h2>
      {children}
    </div>
  );
}

function Avatar({ name, picture }: { name: string; picture?: string }) {
  if (picture) {
    // Google 頭像來自 googleusercontent.com，不經過 next/image 的網域白名單
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={picture} alt="" referrerPolicy="no-referrer" className="size-14 shrink-0 rounded-full shadow-e1" />;
  }
  return (
    <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-fg text-xl font-semibold text-bg uppercase">
      {name.slice(0, 1)}
    </span>
  );
}

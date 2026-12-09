import Link from "@/components/locale-link";

import { FeedbackButton } from "@/components/feedback-button";
import { getI18n } from "@/lib/i18n-server";
import { githubUrl } from "@/lib/site";

/** signedIn 由動態頁面傳入；公開頁面不傳，意見回饋改在瀏覽器端判斷登入狀態。 */
export async function SiteFooter({ signedIn }: { signedIn?: boolean }) {
  const { m } = await getI18n();
  return (
    <footer className="border-t border-line">
      <div className="site-shell mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-subtle sm:px-6">
        <p>{m.footer.tagline}</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/icons" className="hover:text-fg">
            {m.nav.icons}
          </Link>
          <Link href="/docs" className="hover:text-fg">
            {m.nav.docs}
          </Link>
          <Link href="/docs/changelog" className="hover:text-fg">
            {m.footer.changelog}
          </Link>
          <Link href="/pricing" className="hover:text-fg">
            {m.nav.pricing}
          </Link>
          <Link href="/license" className="hover:text-fg">
            {m.footer.license}
          </Link>
          <Link href="/account" className="hover:text-fg">
            {m.footer.account}
          </Link>
          <FeedbackButton t={m.feedback} signedIn={signedIn} />
          <a href={githubUrl} className="hover:text-fg">
            {m.nav.github}
          </a>
        </nav>
      </div>
    </footer>
  );
}

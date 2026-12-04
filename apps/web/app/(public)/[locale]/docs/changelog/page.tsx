import { existsSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/locale-link";

import { TierBadge } from "@/components/tier-badge";
import { getChangelog, type ChangelogRow } from "@/lib/changelog";
import { getI18n } from "@/lib/i18n-server";
import { mediaUrl } from "@/lib/media";
import { intlLocale, type Messages } from "@/lib/messages";
import type { RegistryItem } from "@/lib/registry";
import { initLocale, localeAlternates, type LocaleParams } from "@/lib/locale-params";

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  await initLocale(params);
  const { locale, m } = await getI18n();
  return { alternates: localeAlternates(locale, "/docs/changelog"), title: m.docsChangelog.title, description: m.docsChangelog.metaDescription };
}

const hasPoster = (name: string) => existsSync(path.join(process.cwd(), "public/og/blocks", `${name}.jpg`));

/** A redesign can touch two dozen blocks; one row of cards says which, the count says how many */
const CHANGE_THUMBS = 3;

export default async function ChangelogPage({ params }: { params: LocaleParams }) {
  await initLocale(params);
  const { locale, m } = await getI18n();
  const dateFormat = new Intl.DateTimeFormat(intlLocale(locale), {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      <h1>{m.docsChangelog.title}</h1>
      <p>{m.docsChangelog.lead}</p>
      {getChangelog(locale).map(({ date, rows }) => (
        <section key={date}>
          <h2>{dateFormat.format(new Date(`${date}T00:00:00Z`))}</h2>
          <div className="!mt-4 flex flex-col gap-8">
            {rows.map((row) => (
              <Row key={row.id} row={row} m={m} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function Row({ row, m }: { row: ChangelogRow; m: Messages }) {
  const isChange = row.kind !== "new" && row.kind !== "launch";
  const shown = isChange ? row.blocks.slice(0, CHANGE_THUMBS) : row.blocks;
  const hidden = row.blocks.length - shown.length;
  return (
    <div className="min-w-0">
      {/* 沒標題的新區塊格也要有類型標：否則緊接在有標題的條目後面，看起來像那一條的一部分 */}
      <div className="flex items-baseline gap-3">
        <span className="shrink-0 rounded-sm border border-line px-1.5 py-px text-[11px] font-medium uppercase tracking-wide text-subtle">
          {m.docsChangelog.kinds[row.kind]}
        </span>
        {row.title && <p className="!m-0 font-medium text-fg">{row.title}</p>}
      </div>
      {row.body && <p className="!mt-1.5 !mb-0 text-sm">{row.body}</p>}
      {shown.length > 0 && (
        // 縮圖卡沿用 5:4 大小：60px 的小圖試過，深色預覽圖縮到那麼小只剩一塊黑
        <ul className="!mt-3 !mb-0 !grid-cols-2 !list-none !gap-x-3 !gap-y-5 !pl-0 sm:!grid-cols-3">
          {shown.map((item) => (
            <Thumb key={item.name} item={item} />
          ))}
        </ul>
      )}
      {hidden > 0 && <p className="!mt-2 !mb-0 text-sm text-subtle">{m.docsChangelog.moreBlocks(hidden)}</p>}
      {row.more ? (
        <p className="!mt-3 !mb-0 text-sm">
          <Link href="/blocks">{m.docsChangelog.seeAll(row.more)}</Link>
        </p>
      ) : null}
    </div>
  );
}

function Thumb({ item }: { item: RegistryItem }) {
  return (
    <li className="min-w-0">
      <Link href={`/blocks/${item.name}`} className="group block !no-underline">
        <span className="relative block aspect-[5/4] overflow-hidden rounded-lg bg-[#0e0e0e] shadow-e1 transition-shadow group-hover:shadow-e2">
          {hasPoster(item.name) && (
            <Image src={mediaUrl(`/og/blocks/${item.name}.jpg`)} alt="" fill sizes="(min-width: 640px) 220px, 45vw" className="object-cover" />
          )}
        </span>
        <span className="mt-2 flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-sm font-medium text-fg">{item.title}</span>
          <TierBadge tier={item.meta.tier} />
        </span>
      </Link>
    </li>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import { formatDate, requireAdmin } from "@/lib/admin";
import { listFeedback, type Feedback } from "@/lib/feedback";
import { redisEnabled } from "@/lib/redis";
import { cn } from "@/lib/utils";

import { EmptyState, KpiGrid, Notice, PageHeader, Section, setupItems, SetupRequired, StatTile } from "../ui";
import { markFeedback, removeFeedback } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "問題回報" };

const KIND: Record<Feedback["kind"], string> = { bug: "問題", idea: "建議", other: "其他" };

function Item({ item }: { item: Feedback }) {
  const done = item.status === "done";
  return (
    <li id={item.id} className={cn("scroll-mt-20 border-b border-line px-5 py-4 last:border-0", done && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
        <span className={cn("rounded-full px-2 py-0.5 font-medium", item.kind === "bug" ? "bg-[var(--bad)]/15 text-[var(--bad)]" : "bg-muted text-fg")}>
          {KIND[item.kind]}
        </span>
        <span>{formatDate(item.createdAt)}</span>
        {item.page && (
          <Link href={item.page} target="_blank" className="font-mono underline-offset-2 hover:underline">
            {item.page}
          </Link>
        )}
        <span>{item.locale}</span>
        {done && <span>已處理 {formatDate(item.doneAt)}</span>}
      </div>
      <p className="mt-2 text-sm whitespace-pre-wrap break-words">{item.message}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {item.email ? (
          <a href={`mailto:${item.email}?subject=${encodeURIComponent("回覆你的 SunUI 回報")}`} className="rounded-md border border-line px-2.5 py-1 hover:bg-muted">
            回信給 {item.email}
          </a>
        ) : (
          <span className="text-[var(--faint)]">沒留聯絡方式</span>
        )}
        <form action={markFeedback}>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="status" value={done ? "open" : "done"} />
          <button type="submit" className="rounded-md border border-line px-2.5 py-1 hover:bg-muted">
            {done ? "重新打開" : "標為已處理"}
          </button>
        </form>
        <form action={removeFeedback}>
          <input type="hidden" name="id" value={item.id} />
          <button type="submit" className="rounded-md px-2.5 py-1 text-[var(--faint)] hover:text-[var(--bad)]">
            刪除
          </button>
        </form>
      </div>
    </li>
  );
}

export default async function AdminFeedback() {
  await requireAdmin();
  const header = <PageHeader title="問題回報" description="網站頁尾「回報問題」送進來的內容。每一則也會寄一封信到你的信箱。" />;
  if (!redisEnabled()) {
    return (
      <>
        {header}
        <SetupRequired title="接上 Upstash Redis 後才收得到回報" description="回報存在 Redis。" items={setupItems().filter((item) => item.label === "Upstash Redis")} />
      </>
    );
  }
  const items = await listFeedback().catch(() => null);
  const open = (items ?? []).filter((f) => f.status === "open");
  const done = (items ?? []).filter((f) => f.status === "done");
  const week = (items ?? []).filter((f) => Date.parse(f.createdAt) >= Date.now() - 7 * 86_400_000);

  return (
    <>
      {header}
      {items === null && <Notice tone="bad">讀取回報失敗，稍後重新整理。</Notice>}
      <KpiGrid cols={3}>
        <StatTile label="待處理" value={open.length} tone={open.length > 0 ? "warn" : undefined} />
        <StatTile label="近 7 天收到" value={week.length} />
        <StatTile label="已處理" value={done.length} />
      </KpiGrid>
      <Section title="待處理" description="新的在前" flush>
        {open.length ? <ul>{open.map((f) => <Item key={f.id} item={f} />)}</ul> : <EmptyState title="沒有待處理的回報" icon="check" />}
      </Section>
      {done.length > 0 && (
        <Section title="已處理" flush>
          <ul>{done.map((f) => <Item key={f.id} item={f} />)}</ul>
        </Section>
      )}
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { format } from "@/lib/i18n";
import { useSaved } from "@/lib/saved";

import { joinWaitlistNow } from "../login/actions";

type Place = { position: number; total: number } | null;

export function JoinWaitlistButton({
  initial,
  labels,
}: {
  initial: Place;
  labels: { on: string; note: string; off: string; joinedNow: string; join: string; joining: string };
}) {
  const router = useRouter();
  const [place, setPlace] = useState<Place>(initial);
  const [justJoined, setJustJoined] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (place) {
    return (
      <>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">#{place.position}</p>
        <p className="mt-1 text-sm text-subtle">
          {justJoined && <span className="font-medium text-fg">{labels.joinedNow} </span>}
          {format(labels.on, { position: place.position, total: place.total })}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-subtle">{labels.note}</p>
      </>
    );
  }

  return (
    <>
      <p className="text-sm leading-relaxed text-subtle">{labels.off}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            const result = await joinWaitlistNow();
            if (result.ok) {
              setPlace({ position: result.position, total: result.total });
              setJustJoined(true);
            } else if (result.signIn) router.push("/login?next=/account&join=1");
            else setError(result.error);
          })
        }
        className="mt-5 inline-flex h-9 items-center rounded-md px-3.5 text-sm font-medium disabled:opacity-50 btn-primary"
      >
        {pending ? labels.joining : labels.join}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

/** 收藏數：讀這個瀏覽器的收藏（SavedSync 已和帳號合併過），所以跟型錄上看到的一致。 */
export function SavedCount({ labels }: { labels: { count: string; none: string } }) {
  const { saved } = useSaved();
  if (saved.length === 0) return <p className="text-sm leading-relaxed text-subtle">{labels.none}</p>;
  return (
    <>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{saved.length}</p>
      <p className="mt-1 text-sm text-subtle">{format(labels.count, { n: saved.length })}</p>
    </>
  );
}

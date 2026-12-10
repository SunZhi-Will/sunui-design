// TEMPORARY, never commit: renders the full Pro demo so scripts/reel/director.mjs can record the 30 s promo.
// Deploys build from a clean HEAD copy, so this untracked file does not ship; it also 404s in production.
import { notFound } from "next/navigation";

import { DemoLocaleProvider } from "@/lib/demo-locale";
import Demo from "@/registry/pro/anime-preregister/demo";

export default function RecAnimePreregister() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div data-preview-stage className="stage-dots flex min-h-dvh items-center justify-center p-4 sm:p-8">
      <div className="flex w-full justify-center">
        <DemoLocaleProvider>
          <Demo />
        </DemoLocaleProvider>
      </div>
    </div>
  );
}

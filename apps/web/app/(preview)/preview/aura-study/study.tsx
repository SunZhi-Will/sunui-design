"use client";

import { useState, type ReactNode } from "react";

import { AuraElement, setAura, type AuraSettings } from "@/registry/lab/aura-clash/aura-core";

const cells: [string, string, ReactNode][] = [
  ["01 · Button", "Hold, then let go", <AuraElement key="b" name="button" demo status />],
  ["02 · Slider", "Two beams pushing", <AuraElement key="s" name="slider" demo status />],
  ["03 · Progress", "Three power levels", <AuraElement key="m" name="meter" demo status />],
  ["04 · Checkboxes", "Parry, crush, chain", <AuraElement key="c" name="checkbox" demo status />],
  ["05 · Toggle", "Flash step", <AuraElement key="t" name="toggle" demo status />],
  ["06 · Tabs", "Stance switch", <AuraElement key="ta" name="tabs" demo status />],
  ["07 · Text input", "Charge while you type", <AuraElement key="i" name="input" demo status />],
  ["08 · Radio group", "Homing bolts", <AuraElement key="r" name="radio" demo status />],
  ["09 · Hold to confirm", "Implode, then detonate", <AuraElement key="h" name="hold" demo status />],
  ["10 · Notification", "Cut-in, sliced away", <AuraElement key="to" name="toast" demo status />],
  ["11 · File dropzone", "Forge on drop", <AuraElement key="d" name="dropzone" demo status />],
  ["12 · Copy button", "Lightning cleave", <AuraElement key="co" name="copy" demo status />],
];

export function AuraStudy() {
  const [s, setS] = useState<Required<AuraSettings>>({ theme: "paper", motion: "smooth", element: "cobalt", skin: "sunui", muted: true });
  const [compare, setCompare] = useState(true);
  const set = (p: AuraSettings) => {
    const next = { ...s, ...p };
    setS(next);
    setAura(p);
  };
  const pill = (on: boolean) =>
    `rounded-full border-[2.5px] border-[#151421] px-3 py-1 text-[12.5px] font-extrabold shadow-[0_2.5px_0_#151421] ${on ? "bg-[#151421] text-white" : "bg-white text-[#151421]"}`;
  const dark = s.theme === "dark";

  return (
    <div className={dark ? "min-h-dvh bg-[#0d0c14] text-white" : "min-h-dvh bg-[#f4f1ea] text-[#151421]"}>
      <div className="sticky top-0 z-50 flex flex-wrap items-center gap-2 border-b border-black/10 bg-inherit px-5 py-3">
        <strong className="mr-2 text-sm italic">SunUI · Aura study</strong>
        <button type="button" className={pill(s.skin === "sunui")} onClick={() => set(s.skin === "sunui" ? { skin: "classic", element: "arcane" } : { skin: "sunui", element: "cobalt" })}>
          {s.skin === "sunui" ? "SunUI 版" : "原作樣子"}
        </button>
        {(s.skin === "sunui" ? (["cobalt", "ember", "verdant"] as const) : (["arcane", "thunder", "solar"] as const)).map((e) => (
          <button key={e} type="button" className={pill(s.element === e)} onClick={() => set({ element: e })}>
            {e}
          </button>
        ))}
        <button type="button" className={pill(dark)} onClick={() => set({ theme: dark ? "paper" : "dark" })}>
          Midnight
        </button>
        <button type="button" className={pill(s.motion === "twos")} onClick={() => set({ motion: s.motion === "twos" ? "smooth" : "twos" })}>
          On twos
        </button>
        <button type="button" className={pill(!s.muted)} onClick={() => set({ muted: !s.muted })}>
          Sound
        </button>
        <button type="button" className={pill(compare)} onClick={() => setCompare(!compare)}>
          並排原作
        </button>
      </div>
      <div className={compare ? "grid grid-cols-2" : ""}>
        <main className="grid gap-x-6 gap-y-14 px-5 py-8" style={{ gridTemplateColumns: compare ? "1fr" : "repeat(auto-fill, minmax(360px, 1fr))" }}>
          {cells.map(([title, sub, node]) => (
            <section key={title}>
              <h2 className="mb-2 flex justify-between text-sm font-extrabold">
                {title}
                <span className="text-[11.5px] font-bold opacity-60">{sub}</span>
              </h2>
              {node}
            </section>
          ))}
        </main>
        {compare && (
          <div className="sticky top-[57px] h-[calc(100dvh-57px)] border-l border-black/10">
            <iframe title="Aura Clash UI original" src="https://aura-clash-ui.vercel.app/gallery/" className="size-full" />
          </div>
        )}
      </div>
    </div>
  );
}

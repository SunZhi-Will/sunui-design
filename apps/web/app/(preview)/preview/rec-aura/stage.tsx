"use client";

import { useEffect, useRef, useState } from "react";

import { AuraElement, setAura, type AuraKey } from "@/registry/lab/aura-clash/aura-core";

/**
 * /preview/rec-aura?c=hold&el=cobalt&l=zh-TW&theme=dark
 *
 * director.mjs finds targets with document.querySelectorAll, which cannot see inside a shadow root. So every button and
 * label inside the control, its .stage and the host get an invisible proxy in the light DOM, laid over the real thing:
 * [data-proxy="<text or aria-label>"], [data-proxy="@stage"], [data-proxy="@host"]. A click or pointer event dispatched on
 * a proxy is passed on to the real element. Demo chips and the status line are made invisible but stay clickable.
 */
// SunUI copy for the promo (Chinese and English), so no original sample text (author names, repo paths) shows on screen
const ZH: Partial<Record<AuraKey, Record<string, string>>> = {
  button: { label: "開打" },
  hold: { label: "長按確認" },
  tabs: { tabs: "劍士|法師|弓手", panels: "近戰架式，正面硬碰。|元素架式，雷光纏身。|遠程架式，一箭穿雲。" },
  checkbox: { items: "完成教學|擊敗首領|三連勝" },
  toggle: { label: "加速" },
  input: { placeholder: "輸入兌換碼", label: "兌換碼" },
  toast: { heading: "挑戰者出現", message: "配對完成，五秒後開戰。" },
  dropzone: { label: "拖進來上傳" },
  copy: { text: "npx shadcn add @sunui-pro/aura-copy" },
};
const EN: Partial<Record<AuraKey, Record<string, string>>> = {
  button: { label: "FIGHT" },
  hold: { label: "Hold to confirm" },
  tabs: { tabs: "Sword|Mage|Archer", panels: "Close range, head on.|Elements, wrapped in lightning.|Long range, one arrow." },
  checkbox: { items: "Finish the tutorial|Beat the boss|Win three in a row" },
  toggle: { label: "TURBO" },
  input: { placeholder: "Enter a code", label: "Code" },
  toast: { heading: "CHALLENGER!", message: "Match found. Fight starts in 5 s." },
  dropzone: { label: "Drop to upload" },
  copy: { text: "npx shadcn add @sunui-pro/aura-copy" },
};

// Proxies that call the element's own methods: a click on [data-proxy="@fire"] and so on
const CALLS: Record<string, (host: HTMLElement & Record<string, (...a: unknown[]) => unknown>) => void> = {
  "@fire": (h) => h.fire?.(1.45),
  "@type": (h) => h.type?.("SKY7Q2X"),
  "@arrive": (h) => h.arrive?.(document.documentElement.lang.startsWith("zh") ? "配對完成，五秒後開戰。" : "Match found. Fight starts in 5 s."),
  "@dismiss": (h) => h.dismiss?.(),
};

export function RecAura() {
  const [cfg, setCfg] = useState<{ c: AuraKey; zh: boolean } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const lang = q.get("l") || "zh-TW";
    document.documentElement.lang = lang;
    const dark = (q.get("theme") || "dark") === "dark";
    document.documentElement.classList.toggle("dark", dark);
    setAura({ theme: dark ? "dark" : "paper", element: (q.get("el") as never) || "cobalt", skin: (q.get("skin") as never) || "sunui", muted: true, motion: q.get("twos") ? "twos" : "smooth" });
    // The original calls setPointerCapture on synthetic pointers, which throws for a pointer the browser never saw
    const cap = Element.prototype.setPointerCapture;
    Element.prototype.setPointerCapture = function (id: number) {
      try {
        cap.call(this, id);
      } catch {}
    };
    setCfg({ c: (q.get("c") as AuraKey) || "button", zh: lang.startsWith("zh") });
  }, []);

  useEffect(() => {
    if (!cfg) return;
    let raf = 0;
    const proxies = new Map<Element, HTMLDivElement>();
    const sync = () => {
      raf = requestAnimationFrame(sync);
      const host = wrap.current?.querySelector(`aura-${cfg.c}`) as HTMLElement | null;
      const root = host?.shadowRoot;
      if (!host || !root || !layer.current) return;
      if (!root.querySelector("style[data-rec]")) {
        const st = document.createElement("style");
        st.dataset.rec = "";
        st.textContent = "[class*=chips],.chip,.line{opacity:0!important}";
        root.append(st);
      }
      const targets: [Element, string][] = [[host, "@host"]];
      const stage = root.querySelector(".stage");
      if (stage) targets.push([stage, "@stage"]);
      root.querySelectorAll("button, label, input, .seal-btn, .drop-zone, .drop-file, [role=tab], [role=switch]").forEach((el) => {
        const name = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ");
        if (name) targets.push([el, name]);
      });
      for (const name of Object.keys(CALLS)) if (!layer.current.querySelector(`[data-proxy="${name}"]`)) {
        const p = document.createElement("div");
        p.dataset.proxy = name;
        p.style.cssText = "position:fixed;pointer-events:none;";
        p.addEventListener("click", () => CALLS[name](host as never));
        layer.current.append(p);
        proxies.set(p, p);
        targets.push([p, name]);
      }
      for (const [el, name] of targets) {
        if (name.startsWith("@") && name in CALLS) {
          // Method proxies sit over the stage, so the drawn cursor goes somewhere sensible
          const r = (stage ?? host).getBoundingClientRect();
          Object.assign((el as HTMLElement).style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` });
          continue;
        }
        let p = proxies.get(el);
        if (!p) {
          p = document.createElement("div");
          p.dataset.proxy = name;
          p.style.cssText = "position:fixed;pointer-events:none;";
          const real = el as HTMLElement;
          p.addEventListener("click", () => real.click());
          for (const t of ["pointerdown", "pointerup", "pointercancel", "pointerenter", "pointerleave", "pointermove"]) {
            p.addEventListener(t, (e) => {
              const pe = e as PointerEvent;
              const r = real.getBoundingClientRect();
              real.dispatchEvent(new PointerEvent(t, { bubbles: true, composed: true, button: pe.button, buttons: pe.buttons, pointerId: pe.pointerId, isPrimary: true, pointerType: "mouse", clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }));
            });
          }
          layer.current.append(p);
          proxies.set(el, p);
        }
        const r = el.getBoundingClientRect();
        Object.assign(p.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` });
      }
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, [cfg]);

  if (!cfg) return null;
  return (
    <div data-preview-stage className="flex min-h-dvh items-center justify-center bg-background p-8">
      <div ref={wrap} className="w-full max-w-[560px] origin-center scale-[1.35]">
        <AuraElement name={cfg.c} attrs={(cfg.zh ? ZH : EN)[cfg.c]} demo featured />
      </div>
      <div ref={layer} aria-hidden />
    </div>
  );
}

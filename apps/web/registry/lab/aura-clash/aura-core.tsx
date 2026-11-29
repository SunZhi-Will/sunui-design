"use client";

// React glue for the vendored Aura Clash UI controls (MIT, github.com/finktheartist/aura-clash-ui).
// Each control module defines a custom element and touches window on load, so it is imported in the browser only,
// after mount. Attributes go through as strings; the element's events come back as callbacks.
// The SunUI Pro aura-* blocks build their typed components on useAura.

import { createElement, useEffect, useRef, useState, type CSSProperties } from "react";

type Loader = () => Promise<unknown>;

const loaders = {
  button: () => import("./controls/button"),
  slider: () => import("./controls/slider"),
  meter: () => import("./controls/meter"),
  checkbox: () => import("./controls/checkbox"),
  toggle: () => import("./controls/toggle"),
  tabs: () => import("./controls/tabs"),
  input: () => import("./controls/input"),
  radio: () => import("./controls/radio"),
  hold: () => import("./controls/hold"),
  toast: () => import("./controls/toast"),
  dropzone: () => import("./controls/dropzone"),
  copy: () => import("./controls/copy"),
} satisfies Record<string, Loader>;

export type AuraKey = keyof typeof loaders;

export type AuraSettings = {
  theme?: "paper" | "dark";
  motion?: "smooth" | "twos";
  /** SunUI elements (cobalt is the default) or the original three */
  element?: "cobalt" | "ember" | "verdant" | "arcane" | "thunder" | "solar";
  /** "sunui" (default): ink shell, SunUI colours and lettering. "classic": the original look */
  skin?: "sunui" | "classic";
  muted?: boolean;
};

type Runtime = { setTheme(m: string): void; setMotion(m: string): void; setElement(k: string): string; setSkin(m: string): void; muted: boolean };
const runtime = () => (typeof window === "undefined" ? undefined : (window as unknown as { AuraClash?: Runtime }).AuraClash);

/** Page-wide settings shared by every Aura control on the page. */
export function setAura(s: AuraSettings) {
  const html = document.documentElement;
  if (s.theme) html.dataset.auraTheme = s.theme === "dark" ? "dark" : "paper";
  if (s.motion) html.dataset.auraMotion = s.motion;
  if (s.element) html.dataset.auraElement = s.element;
  if (s.muted !== undefined) html.dataset.auraSound = s.muted ? "off" : "on";
  if (s.skin) html.dataset.auraSkin = s.skin;
  const R = runtime();
  if (!R) return;
  if (s.skin) R.setSkin(s.skin);
  if (s.theme) R.setTheme(s.theme);
  if (s.motion) R.setMotion(s.motion);
  if (s.element) R.setElement(s.element);
  if (s.muted !== undefined) R.muted = s.muted;
}

export type AuraBase = {
  /** Show the control's preset demo buttons */
  demo?: boolean;
  /** Show the commentary line under the control */
  status?: boolean;
  /** The bigger, calmer idle of a single showcased control */
  featured?: boolean;
  className?: string;
  style?: CSSProperties;
  /** The custom element, for its methods (fire, set, arrive, reset...) */
  elementRef?: (el: HTMLElement | null) => void;
};

export function useAura(key: AuraKey, attrs: Record<string, string | boolean | number | undefined>, events: Record<string, ((e: CustomEvent) => void) | undefined>, base: AuraBase) {
  const ref = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);
  const ev = useRef(events);
  ev.current = events;

  useEffect(() => {
    let live = true;
    loaders[key]().then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [key]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;
    const names = Object.keys(ev.current);
    const fns = names.map((n) => (e: Event) => ev.current[n]?.(e as CustomEvent));
    names.forEach((n, i) => el.addEventListener(n, fns[i]));
    return () => names.forEach((n, i) => el.removeEventListener(n, fns[i]));
  }, [ready]);

  useEffect(() => {
    base.elementRef?.(ready ? ref.current : null);
  }, [ready, base]);

  const props: Record<string, unknown> = { ref, class: base.className, style: base.style };
  for (const [k, v] of Object.entries({ ...attrs, demo: base.demo, status: base.status, featured: base.featured })) {
    if (v === undefined || v === false) continue;
    props[k] = v === true ? "" : String(v);
  }
  // The element is built once, from its attributes at connect time; remount it when they change
  const key2 = JSON.stringify(attrs);
  return ready ? createElement(`aura-${key}`, { ...props, key: key2 }) : <span className={base.className} style={{ display: "block", minHeight: 160, ...base.style }} aria-hidden />;
}

/** Any control by name, with raw attributes: for showcase pages. */
export function AuraElement({ name, attrs = {}, ...b }: AuraBase & { name: AuraKey; attrs?: Record<string, string | boolean | number | undefined> }) {
  return useAura(name, attrs, {}, b);
}

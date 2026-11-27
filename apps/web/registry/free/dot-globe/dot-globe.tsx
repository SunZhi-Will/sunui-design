"use client";

import { useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { clamp, drawEarth, flight, geo, nearestTurn, readGlobePalette, type Camera, type GlobePalette, type View } from "./dot-globe-core";

export * from "./dot-globe-core";

export type GlobeMarker = {
  id: string;
  label: string;
  lat: number;
  lon: number;
  /** Short figure after the label, such as "12 stores" or "105%" */
  value?: string;
  /** Highlighted markers use the accent colour; the rest are muted */
  highlight?: boolean;
  /** Which side of the dot the label sits on; use it to separate two close markers */
  side?: "left" | "right";
};

export interface DotGlobeProps {
  markers?: GlobeMarker[];
  /** Controlled focused marker id; the camera flies to it. null shows the whole globe. */
  focus?: string | null;
  defaultFocus?: string | null;
  onFocusChange?: (id: string | null) => void;
  /** Where the globe faces with nothing focused, as [lat, lon]. Defaults to the centre of the markers. */
  home?: [number, number];
  /** Camera distance with nothing focused (radius 1). Larger is smaller on screen. Default 2.8 */
  distance?: number;
  /** Camera distance when a marker is focused. Default 1.7 */
  focusDistance?: number;
  /** Highlight colour: ink is the text colour (default), brand is --sunui-spot */
  accent?: "ink" | "brand";
  /** Accessible name of the globe */
  label?: string;
  /** Content laid over the globe, such as a heading; it does not block dragging */
  children?: ReactNode;
  className?: string;
}

const spot = "var(--sunui-spot, var(--primary))";
const glass = "bg-card/85 backdrop-blur-xl shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_8px_24px_-12px_rgb(0_0_0/0.18)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.09),0_0_0_1px_rgb(255_255_255/0.09)]";

export function DotGlobe({
  markers = [], focus, defaultFocus = null, onFocusChange, home, distance = 2.8, focusDistance = 1.7, accent = "ink", label = "Globe", children, className,
}: DotGlobeProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState<string | null>(defaultFocus);
  const focused = focus !== undefined ? focus : inner;
  const target = markers.find((m) => m.id === focused) ?? null;
  const accentCss = accent === "brand" ? spot : "var(--foreground)";
  const choose = useCallback((id: string | null) => { setInner(id); onFocusChange?.(id); }, [onFocusChange]);

  // Callers often build markers inline, so a new array arrives on every render: depend on the numbers, not the array
  const [homeLat, homeLon] = home ?? [
    markers.reduce((a, m) => a + m.lat, 0) / (markers.length || 1),
    markers.reduce((a, m) => a + m.lon, 0) / (markers.length || 1),
  ];
  const homeView = useMemo<Camera>(() => ({ lat: homeLat, lon: homeLon, dist: distance, tilt: 0, heading: 0, lift: 0 }), [homeLat, homeLon, distance]);
  const markersRef = useRef(markers);
  markersRef.current = markers;

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef(new Map<string, HTMLElement>());
  const sim = useRef({ camera: homeView, from: homeView, to: homeView, start: 0, ms: 0, frame: 0, size: [0, 0] as [number, number], palette: null as GlobePalette | null, view: null as View | null });

  const render = useCallback(() => {
    const s = sim.current;
    s.frame = 0;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !s.palette || !s.size[0]) return;
    let moving = false;
    if (s.ms) {
      const t = Math.min(1, (performance.now() - s.start) / s.ms);
      s.camera = flight(s.from, s.to, t);
      if (t < 1) moving = true;
      else s.ms = 0;
    }
    const [w, h] = s.size;
    const view = drawEarth(ctx, s.camera, s.palette, w, h);
    s.view = view;
    // Labels are written straight to style, not React state
    for (const m of markersRef.current) {
      const el = pins.current.get(m.id);
      if (!el) continue;
      const p = view.project(geo(m.lat, m.lon));
      const show = p.visible && p.x > 8 && p.x < w - 8 && p.y > 8 && p.y < h - 8;
      el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      el.style.visibility = show ? "visible" : "hidden";
    }
    if (moving) s.frame = requestAnimationFrame(render);
  }, []);
  const paint = useCallback(() => { if (!sim.current.frame) sim.current.frame = requestAnimationFrame(render); }, [render]);

  // Size and theme
  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!el || !cv) return;
    const s = sim.current;
    const recolor = () => { s.palette = readGlobePalette(el); paint(); };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [cv.clientWidth, cv.clientHeight];
      const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
      s.size = [w, h];
      if (cv.width === pw && cv.height === ph) return;
      // Setting the size clears the canvas, so draw again in the same frame instead of waiting for the next one
      cv.width = pw;
      cv.height = ph;
      cv.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      cancelAnimationFrame(s.frame);
      render();
    };
    recolor();
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const mo = new MutationObserver(recolor);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", recolor);
    return () => {
      ro.disconnect();
      mo.disconnect();
      media.removeEventListener("change", recolor);
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
    // accent changes the colour read from the theme
  }, [paint, render, accent]);

  // New or moved markers: place their labels on the next frame
  const markerKey = markers.map((m) => `${m.id}:${m.lat}:${m.lon}`).join("|");
  useEffect(() => { paint(); }, [markerKey, paint]);

  // Fly to the focused marker, or back out
  const first = useRef(true);
  useEffect(() => {
    const s = sim.current;
    const to: Camera = target ? { lat: target.lat, lon: target.lon, dist: focusDistance, tilt: 0, heading: 0, lift: 0 } : homeView;
    const instant = reduce || first.current;
    first.current = false;
    s.from = { ...s.camera, heading: nearestTurn(s.camera.heading, to.heading) };
    s.to = to;
    s.start = performance.now();
    s.ms = instant ? 0 : 1100;
    if (instant) s.camera = to;
    paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id, homeView, focusDistance, reduce, paint]);

  // Drag turns the globe
  const drag = useRef<{ x: number; y: number } | null>(null);
  const turn = (dx: number, dy: number) => {
    const s = sim.current;
    if (s.ms) return;
    const k = 0.1 * s.camera.dist;
    s.camera = { ...s.camera, lon: s.camera.lon - dx * k, lat: clamp(s.camera.lat + dy * k * 0.8, -65, 75) };
    paint();
  };
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = { x: e.clientX, y: e.clientY };
    turn(e.clientX - d.x, e.clientY - d.y);
  };
  const onKey = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] };
    if (e.key === "Escape" && focused) { e.preventDefault(); choose(null); return; }
    if (!step[e.key]) return;
    e.preventDefault();
    turn(...step[e.key]!);
  };

  return (
    <div ref={root} className={cn("relative h-[26rem] w-full overflow-hidden text-foreground", className)}>
      {/* The canvas reads its colours from these: surface, text and accent */}
      <span hidden>
        <span data-ink="card" style={{ color: "var(--card)" }} />
        <span data-ink="ink" style={{ color: "var(--foreground)" }} />
        <span data-ink="spot" style={{ color: accentCss }} />
      </span>
      <canvas ref={canvas} role="img" tabIndex={0} aria-label={label} onKeyDown={onKey}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}
        className="absolute inset-0 size-full cursor-grab touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset active:cursor-grabbing" />
      {markers.map((m) => (
        <button key={m.id} type="button" aria-pressed={m.id === focused} aria-label={[m.label, m.value].filter(Boolean).join(", ")}
          ref={(el) => { if (el) pins.current.set(m.id, el); else pins.current.delete(m.id); }}
          onClick={() => choose(m.id === focused ? null : m.id)} style={{ visibility: "hidden" }}
          className="group absolute top-0 left-0 size-0 outline-none">
          <span aria-hidden className="absolute -top-1 -left-1 size-2 rounded-full ring-2 ring-card" style={{ background: m.highlight ? accentCss : "color-mix(in oklch, var(--foreground) 40%, var(--card))" }} />
          <span aria-hidden className={cn("absolute top-0 flex -translate-y-1/2 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs whitespace-nowrap transition-[scale] duration-150",
            "group-hover:scale-[1.04] group-focus-visible:ring-2 group-focus-visible:ring-ring/60 motion-safe:group-active:scale-[0.97]", glass,
            m.side === "left" ? "right-2.5" : "left-2.5", m.id === focused && "ring-1 ring-foreground/40")}>
            <span className="font-medium">{m.label}</span>
            {m.value && <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{m.value}</span>}
          </span>
        </button>
      ))}
      {children && <div className="pointer-events-none absolute inset-0 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">{children}</div>}
    </div>
  );
}

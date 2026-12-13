// Frame-exact shot recorder for promo videos. Each shot replays its take (page + scripted clicks) from the start on a
// virtual clock, then captures only the shot's window, one screenshot per output frame, with the camera applied as a
// screenshot clip rendered at output resolution (close-ups stay sharp). Slow motion is a smaller clock step, so every
// slow frame is a real frame.
//
//   node apps/web/scripts/reel/director.mjs <plan.mjs> <aspect: 16x9|1x1|9x16> [--only shotId] [--base http://localhost:3100]
//   node apps/web/scripts/reel/director.mjs <plan.mjs> <aspect> --type      (kinetic text layer, transparent PNGs)
//   python3 -I apps/web/scripts/reel/director-compose.py <plan.mjs> <aspect> <out.mp4>
//
// Clock: Emulation virtual time drives performance.now, Date, timers and requestAnimationFrame timestamps; every CSS
// animation and transition is paused and seeked to the virtual time before each capture. Chrome's BeginFrame control
// would do this natively but is not supported on macOS.
// The plan module exports { name, locale, fps, sizes, takes, shots }; see promo-anime-preregister.plan.mjs.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { findChrome } from "../find-chrome.mjs";

const [planPath, aspect] = process.argv.slice(2);
const flag = (n) => {
  const i = process.argv.indexOf(n);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const plan = (await import(pathToFileURL(path.resolve(planPath)).href)).default;
const BASE = (flag("--base") || process.env.SUNUI_BASE || "http://localhost:3100").replace(/\/$/, "");
const ONLY = flag("--only");
const root = path.resolve(import.meta.dirname, "..", "..");
const OUT = path.join(root, "check-out", "director", plan.name, aspect);
fs.mkdirSync(OUT, { recursive: true });
const [W, H] = plan.sizes[aspect];
const FPS = plan.fps;
const VIEW = plan.view; // CSS viewport of the page
// Page rendered at 4x; each frame is a clip at that density, resized to the output size by director-compose.py
// take.dsf overrides it: the Pro demo page crashes the renderer at 3x (a taller page with more effect canvases)
const DSF = plan.dsf || 4;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { chrome, shell } = findChrome();
const proc = spawn(chrome, [...(shell ? [] : ["--headless=new"]), "--hide-scrollbars", "--no-first-run", "--remote-debugging-port=0", `--window-size=${VIEW.width},${VIEW.height}`, `--user-data-dir=${path.join(root, "check-out", "director", `profile-${Date.now()}-${process.pid}`)}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const wsUrl = await new Promise((resolve) => {
  let buf = "";
  proc.stderr.on("data", (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
});
const ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const pending = new Map();
const listeners = new Set();
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (DEBUG) console.log("<-", msg.id || msg.method);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(`${msg.error.message}`)) : resolve(msg.result);
  } else for (const l of listeners) l(msg);
};
const DEBUG = process.env.DIRECTOR_DEBUG === "1";
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    if (DEBUG) console.log("->", id, method, params.type || "", params.budget || "");
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

const ease = {
  linear: (k) => k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  outExpo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
};

// plan.clock "js": the page's own clock (performance.now, Date, timers, animation frames) is replaced and stepped by hand, so the
// renderer itself never pauses. element.animate is removed so framer-motion runs every value on animation frames instead of WAAPI
// (paused WAAPI animations never report that they finished, and exits hang). Use it when a page stalls under Emulation's virtual time (several craft blocks did, 2026-12-13).
const JS_CLOCK = `(()=>{const N=performance.now.bind(performance),R=window.requestAnimationFrame.bind(window),ST=window.setTimeout.bind(window),CT=window.clearTimeout.bind(window),D0=Date.now();
let on=false,t=0,off=0,id=1e7,raf=new Map(),tm=new Map();const now=()=>on?t:N();const base=D0-N();
delete Element.prototype.animate;let sd=7;Math.random=()=>(sd=(sd*16807)%2147483647)/2147483647;performance.now=now;const D=Date;window.Date=new Proxy(D,{construct:(T,a)=>a.length?new T(...a):new T(base+now()),get:(T,k)=>k==="now"?()=>base+now():Reflect.get(T,k),apply:()=>new D(base+now()).toString()});
window.requestAnimationFrame=cb=>{const i=++id;raf.set(i,cb);if(!on)R(()=>{if(!on&&raf.delete(i))cb(now());});return i;};window.cancelAnimationFrame=i=>{raf.delete(i);};
const add=(cb,ms,a,every)=>{const i=++id;const e={cb,a,every,at:now()+(+ms||0),real:0};tm.set(i,e);const arm=()=>{e.real=ST(()=>{if(on||!tm.has(i))return;if(every===undefined)tm.delete(i);else{e.at=now()+every;arm();}typeof cb==="function"&&cb(...a);},Math.max(0,e.at-now()));};if(!on)arm();return i;};
window.setTimeout=(cb,ms,...a)=>add(cb,ms,a);window.setInterval=(cb,ms,...a)=>add(cb,ms,a,Math.max(4,+ms||0));window.clearTimeout=window.clearInterval=i=>{const e=tm.get(i);if(e){CT(e.real);tm.delete(i);}};
const ch=new MessageChannel();let wake=null;ch.port1.onmessage=()=>{const w=wake;wake=null;w&&w();};const turn=()=>new Promise(r=>{wake=r;ch.port2.postMessage(0);});const flush=async()=>{for(let i=0;i<4;i++)await turn();};
window.__freeze=()=>{t=N();on=true;};
window.__advance=async ms=>{const end=t+ms;while(t<end-1e-6){const to=Math.min(end,t+1000/60+1e-6);for(;;){let k=null,m=null;for(const[i,e]of tm)if(e.at<=to&&(!m||e.at<m.at)){k=i;m=e;}if(!m)break;t=Math.max(t,m.at);if(m.every===undefined)tm.delete(k);else m.at=t+m.every;typeof m.cb==="function"&&m.cb(...m.a);await flush();}
t=to>=end-1e-6?end:to;const q=[...raf];raf.clear();for(const[,c]of q)c(t);await flush();}};})();`;

// Cursor drawn in the page; larger than life like a screen-recording tool would draw it
const INIT = (take) => `
try{localStorage.setItem("sunui-theme",${JSON.stringify(take.theme || "dark")})}catch(e){}
${plan.clock === "js" ? JS_CLOCK : "(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(()=>cb(performance.now()));})();"}
window.__syncAnims=()=>{const n=performance.now();for(const a of document.getAnimations()){if(a.__s===undefined){a.__s=n-(Number(a.currentTime)||0);}try{const e=a.effect.getComputedTiming().endTime;if(n-a.__s>=e)a.finish();else{a.pause();a.currentTime=Math.max(0,n-a.__s);}}catch(e){}}};
addEventListener("DOMContentLoaded",()=>{
  const st=document.createElement("style");
  st.textContent="nextjs-portal{display:none!important}.stage-dots{background:none!important}#__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:30px;height:30px;transform:translate(-200px,-200px);filter:drop-shadow(0 3px 4px rgb(0 0 0/.55))}"+${JSON.stringify(take.css || "")};
  document.head.appendChild(st);
  const c=document.createElement("div");c.id="__cur";
  c.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 3l14 8-6.5 1.5L9.5 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
  window.__cur=(x,y,down)=>{c.style.transform="translate("+(x-5)+"px,"+(y-3)+"px) scale("+(down?0.86:1)+")";};
  // A screenshot waits for a new frame, and a still page under a paused clock never makes one: nudge a 1 px dot every step
  const dot=document.createElement("div");dot.style.cssText="position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:.01;pointer-events:none;z-index:2147483647";document.body.appendChild(dot);
  let flip=0;window.__nudge=()=>{dot.style.transform="translateX("+(flip^=1)+"px)";};
});`;

async function newPage(take) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const page = (m, p) => send(m, p, sessionId);
  const evaluate = async (expr) => {
    const r = await page("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await page("Page.enable");
  await page("Runtime.enable");
  await page("Emulation.setDeviceMetricsOverride", { width: VIEW.width, height: VIEW.height, deviceScaleFactor: Number(process.env.DSF) || take.dsf || DSF, mobile: false });
  if (take.reducedMotion) await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await page("Page.addScriptToEvaluateOnNewDocument", { source: INIT(take) });
  const url = take.url.startsWith("http") || take.url.startsWith("file:") ? take.url : `${BASE}${take.url}`;
  await page("Page.navigate", { url });
  for (let i = 0; i < 80 && !(await evaluate("document.readyState==='complete' && !!document.querySelector(" + JSON.stringify(take.ready || "body") + ")").catch(() => false)); i++) await sleep(250);
  await evaluate("document.fonts.ready.then(()=>1)");
  await sleep(take.settle ?? 1500);
  const close = () => send("Target.closeTarget", { targetId });
  return { page, evaluate, close, sessionId };
}

async function box(evaluate, sel) {
  if (!sel) return null;
  const sels = Array.isArray(sel) ? sel : [sel];
  const rects = [];
  for (const s of sels) {
    const [q, nth] = typeof s === "string" ? [s, 0] : [s.sel, s.nth ?? 0];
    const r = await evaluate(`(()=>{const e=document.querySelectorAll(${JSON.stringify(q)})[${nth}];if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})()`);
    if (!r) throw new Error(`missing ${q} [${nth}]`);
    rects.push(r);
  }
  const x = Math.min(...rects.map((r) => r.x)), y = Math.min(...rects.map((r) => r.y));
  const x2 = Math.max(...rects.map((r) => r.x + r.w)), y2 = Math.max(...rects.map((r) => r.y + r.h));
  return { x, y, w: x2 - x, h: y2 - y };
}

/** Camera key: { at (0..1 of shot), target, fill (share of frame width the target spans), dx, dy (CSS px), ease } */
function cameraAt(keys, k) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].at <= k) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  if (a === b || b.at === a.at) return a.view;
  const u = (ease[b.ease || "inOut"])((k - a.at) / (b.at - a.at));
  const lerp = (p, q) => p + (q - p) * u;
  return { cx: lerp(a.view.cx, b.view.cx), cy: lerp(a.view.cy, b.view.cy), w: lerp(a.view.w, b.view.w) };
}

async function recordShot(shot) {
  const take = plan.takes[shot.take];
  const dir = path.join(OUT, shot.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const { page, evaluate, close, sessionId } = await newPage(take);

  // Resolve camera targets and click targets before the clock starts
  const keys = [];
  // shot.cameraByAspect replaces the camera for one aspect (a wide shot in 9x16 needs its own framing)
  for (const key of shot.cameraByAspect?.[aspect] ?? shot.camera) {
    const b = await box(evaluate, key.target);
    // Tall frames waste height on close-ups, so they zoom in further (plan.closeUpZoom per aspect)
    const base = key.fill ?? 0.6;
    const fill = base < 0.7 ? Math.min(0.92, base * (plan.closeUpZoom?.[aspect] ?? 1)) : base;
    // fill is the target's share of the frame width, or of the height when the target is the taller fit
    let w = b.w / fill;
    if ((b.h / fill) * (W / H) > w && key.fitHeight !== false) w = (b.h / fill) * (W / H);
    keys.push({ ...key, view: { cx: b.x + b.w / 2 + (key.dx || 0), cy: b.y + b.h / 2 + (key.dy || 0), w } });
  }
  // Layout can move mid-take (the invite box appears after a sign-up and the centred card shifts up): keys and cursor
  // targets were measured at load, so follow the anchor's offset since then (plan.anchor, if the page has it)
  const anchor = take.anchor ?? plan.anchor;
  const base = anchor ? await box(evaluate, anchor).catch(() => null) : null;
  let sh = { x: 0, y: 0 };
  const follow = async () => {
    if (!base) return;
    const cur = await box(evaluate, anchor);
    sh = { x: cur.x - base.x, y: cur.y - base.y };
  };
  const actions = [];
  // a.pos ({x,y} CSS px) replaces the measured target for things that are not on the page yet at load; a.js runs instead of a click
  for (const a of take.actions || []) actions.push({ ...a, b: a.pos ? { x: a.pos.x, y: a.pos.y, w: 0, h: 0 } : await box(evaluate, a.sel) });

  // Cursor path: rest point, then glide to each click so it arrives just before the press
  const rest = take.cursorStart || { x: VIEW.width * 0.86, y: VIEW.height * 0.9 };
  const pts = actions.map((a) => ({ t: a.t, x: a.b.x + a.b.w * (a.fx ?? 0.5), y: a.b.y + a.b.h * (a.fy ?? 0.55), glide: a.glide ?? 0.55 }));
  const cursorAt = (t) => {
    let p = { ...rest };
    for (const q of pts) {
      const t0 = q.t - 0.08 - q.glide;
      if (t < t0) break;
      const u = ease.inOut(Math.min(1, (t - t0) / q.glide));
      p = { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u };
    }
    return p;
  };
  const hideCursor = take.cursor === false;

  // take.realtime: run on the wall clock (the reduced-motion take stalls the renderer under a paused clock)
  if (plan.clock === "js") await evaluate("window.__freeze()");
  else if (!take.realtime) await page("Emulation.setVirtualTimePolicy", { policy: "pause" });
  const advance = async (ms) => {
    if (ms <= 0) return;
    if (plan.clock === "js") return evaluate(`window.__advance(${ms})`);
    if (take.realtime) return new Promise((r) => setTimeout(r, ms));
    const done = new Promise((r) => {
      const l = (m) => {
        if (m.method === "Emulation.virtualTimeBudgetExpired" && m.sessionId === sessionId) {
          listeners.delete(l);
          r();
        }
      };
      listeners.add(l);
    });
    await page("Emulation.setVirtualTimePolicy", { policy: "pauseIfNetworkFetchesPending", budget: ms });
    await done;
  };
  // A paused page draws no frames by itself after a clock step; a screenshot forces one (animation frames run, then paint)
  // A tiny clip can stall when the page's only change is elsewhere (seen with a focused input), so pump the full view
  // A pump only flushes frames: if the page has nothing new to draw, give up after 0.3 s and let the next clock step draw
  const pump = () => plan.clock === "js" ? undefined : Promise.race([page("Page.captureScreenshot", { format: "jpeg", quality: 1, clip: { x: 0, y: 0, width: VIEW.width, height: VIEW.height, scale: 1 } }), new Promise((r) => setTimeout(r, 300))]);

  let t = 0;
  const pressed = new Set();
  // Clicks are fired in the page (element.click()): CDP mouse input stalls the renderer while the clock is paused.
  // The drawn cursor still travels to the target and dips on press, so the video reads the same.
  const tick = async (dt) => {
    for (const [i, a] of actions.entries()) {
      if (a.js) {
        if (!pressed.has(i) && t + dt >= a.t + 0.06) {
          pressed.add(i);
          await evaluate(`${a.js};1`);
        }
        continue;
      }
      const [q, nth] = typeof a.sel === "string" ? [a.sel, 0] : [a.sel.sel, a.sel.nth ?? 0];
      const el = `document.querySelectorAll(${JSON.stringify(q)})[${nth}]`;
      if (a.kind === "type") {
        // Typing into a React-controlled input: native value setter plus an input event, one character at a time
        const keep = a.keep ?? 0;
        const n = t + dt < a.t ? -1 : Math.min(a.text.length, keep + Math.floor(((t + dt - a.t) / a.dur) * (a.text.length - keep + 1)));
        if (n >= 0 && n !== a.typed) {
          a.typed = n;
          await evaluate(`(()=>{const e=${el};e.focus();const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;set.call(e,${JSON.stringify(a.text)}.slice(0,${n}));e.dispatchEvent(new Event("input",{bubbles:true}));})()`);
        }
        continue;
      }
      if (!pressed.has(i) && t + dt >= a.t + 0.06) {
        pressed.add(i);
        // a.hold: press and hold for that many seconds (pointer events, as a finger would), else a click.
        // a.submit: no events on the button, the drawn cursor only holds it; the form is submitted when the hold would
        // land (dispatched holds stall the renderer on the Pro demo page)
        if (!a.submit) await evaluate(a.hold ? `${el}.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,button:0,buttons:1,pointerId:1,isPrimary:true,pointerType:"mouse"}))` : `${el}.click()`);
      }
      if (a.hold && !a.released && t + dt >= a.t + 0.06 + a.hold) {
        a.released = true;
        await evaluate(a.submit ? `${el}.closest("form").requestSubmit()` : `${el}?.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,button:0,buttons:0,pointerId:1,isPrimary:true,pointerType:"mouse"}))`);
      }
    }
    await advance(dt * 1000);
    t += dt;
  };

  const render = async () => {
    await follow();
    const c0 = cursorAt(t);
    const c = { x: c0.x + sh.x, y: c0.y + sh.y };
    const down = actions.some((a) => a.kind !== "type" && !a.quiet && t >= a.t && t < a.t + (a.hold ? a.hold + 0.06 : 0.12));
    await evaluate(`window.__cur&&window.__cur(${hideCursor ? -400 : c.x},${hideCursor ? -400 : c.y},${down});window.__syncAnims();window.__nudge&&window.__nudge();1`);
  };
  const start = shot.from;
  // Pre-roll to the window start in 1/60 s steps, rendering each step (effects run on animation frames) but not capturing
  while (t < start - 1e-6) {
    await render();
    await pump();
    await tick(Math.min(1 / 60, start - t));
  }
  // Frame counts come from cumulative boundaries so cuts stay on the beat grid (same rule as the type pass and compose)
  const span = timeline(plan).shots[shot.id];
  const n = Math.round(span.end * FPS) - Math.round(span.start * FPS) - Math.round((shot.hold || 0) * FPS);
  const speed = shot.speed ?? 1;
  for (let f = 0; f < n; f++) {
    const k = n > 1 ? f / (n - 1) : 0;
    await render();
    const v = cameraAt(keys, k);
    const cw = v.w, ch = (v.w * H) / W;
    const shotRes = await page("Page.captureScreenshot", {
      format: "jpeg",
      quality: 94,
      captureBeyondViewport: false,
      clip: { x: v.cx + sh.x - cw / 2, y: v.cy + sh.y - ch / 2, width: cw, height: ch, scale: 1 },
    });
    fs.writeFileSync(path.join(dir, `${String(f).padStart(4, "0")}.jpg`), Buffer.from(shotRes.data, "base64"));
    await tick((speed / FPS));
  }
  await close();
  console.log(`${shot.id}: ${n} frames`);
}

/** Output timeline: each shot's start and end in seconds (a held last frame counts toward the shot) */
export function timeline(p) {
  let at = 0;
  const out = {};
  for (const s of p.shots) {
    const len = s.dur + (s.hold || 0);
    out[s.id] = { start: at, end: at + len };
    at += len;
  }
  return { shots: out, total: at };
}

// Type pass: the kinetic text layer as transparent PNGs, one per output frame
async function typePass() {
  const tl = timeline(plan);
  const cues = plan.cues.map((c) => {
    const s = tl.shots[c.shot];
    const end = c.span ? tl.shots[c.span[1]].end : c.out !== undefined ? s.start + c.out : s.end;
    return { ...c, start: s.start + (c.at || 0), end };
  });
  const dir = path.join(OUT, "_type");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const page = (m, p) => send(m, p, sessionId);
  await page("Page.enable");
  await page("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  await page("Page.navigate", { url: pathToFileURL(path.join(import.meta.dirname, "type", plan.typeLayer || "promo-type.html")).href });
  await sleep(800);
  const ev = (e) => page("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true });
  await ev(`document.fonts.ready.then(()=>setup(${JSON.stringify({ W, H, spot: plan.spot || "#7DA3FF", bg: plan.bg, ink: plan.ink, cues })}))`);
  const n = Math.round(tl.total * FPS);
  for (let f = 0; f < n; f++) {
    await ev(`render(${f / FPS})`);
    const r = await page("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(dir, `${String(f).padStart(4, "0")}.png`), Buffer.from(r.data, "base64"));
  }
  fs.writeFileSync(path.join(OUT, "timeline.json"), JSON.stringify({ ...tl, fps: FPS, size: [W, H] }, null, 2));
  console.log(`type: ${n} frames, ${tl.total.toFixed(2)} s`);
}

if (process.argv.includes("--type")) await typePass();
else
  for (const shot of plan.shots) {
    if (shot.type === "card") continue; // text-only shots are drawn by the type pass
    if (ONLY && shot.id !== ONLY) continue;
    await recordShot(shot);
  }
ws.close();
proc.kill();
process.exit(0);

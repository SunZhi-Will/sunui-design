// Frame-exact recorder for the Aura promo. Same plan format and output folders as director.mjs, so director.mjs --type and
// director-compose.py finish the cut; the difference is the clock. Chrome's virtual time stalls a few steps in once the
// aura controls' WebGL canvases are running, so this recorder installs its own clock in the page instead: once a take
// starts recording, performance.now, Date.now, timers and requestAnimationFrame run on a manual clock that is stepped
// between screenshots, and every Web Animation (shadow roots included) is paused and seeked to it.
//
//   node apps/web/scripts/reel/aura-record.mjs <plan.mjs> <aspect> [--only shotId] [--base http://localhost:3100]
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
const VIEW = plan.view;
const DSF = plan.dsf || 3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = {
  linear: (k) => k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  outExpo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
};

// The page clock. Real until __clock.start(), manual after it.
const CLOCK = `
(()=>{
  const realNow=performance.now.bind(performance), realDate=Date.now, rRaf=requestAnimationFrame.bind(window), rCaf=cancelAnimationFrame.bind(window);
  const rST=setTimeout.bind(window), rCT=clearTimeout.bind(window), rSI=setInterval.bind(window), rCI=clearInterval.bind(window);
  let manual=false, now=0, dateBase=0, seq=1;
  const timers=new Map(), frames=new Map();
  performance.now=()=>manual?now:realNow();
  Date.now=()=>manual?dateBase+now:realDate();
  window.requestAnimationFrame=(cb)=>{ if(!manual) return rRaf((t)=>cb(performance.now())); const id=seq++; frames.set(id,cb); return id; };
  window.cancelAnimationFrame=(id)=>{ frames.delete(id); rCaf(id); };
  window.setTimeout=(f,ms=0,...a)=>{ if(!manual) return rST(f,ms,...a); const id=seq++; timers.set(id,{at:now+Math.max(0,ms),f,a}); return id; };
  window.setInterval=(f,ms=0,...a)=>{ if(!manual) return rSI(f,ms,...a); const id=seq++; timers.set(id,{at:now+Math.max(1,ms),f,a,every:Math.max(1,ms)}); return id; };
  window.clearTimeout=(id)=>{ timers.delete(id); rCT(id); };
  window.clearInterval=(id)=>{ timers.delete(id); rCI(id); };
  const anims=()=>{ const out=[...document.getAnimations()]; const walk=(r)=>r.querySelectorAll('*').forEach(e=>{ if(e.shadowRoot){ out.push(...e.shadowRoot.getAnimations()); walk(e.shadowRoot);} }); walk(document); return out; };
  const sync=()=>{ for(const a of anims()){ if(a.__s===undefined) a.__s=now-(Number(a.currentTime)||0); try{ a.pause(); a.currentTime=Math.max(0,now-a.__s); }catch(e){} } };
  const runTimers=(until)=>{ for(;;){ let next=null; for(const [id,t] of timers) if(t.at<=until&&(!next||t.at<next[1].at)) next=[id,t]; if(!next) break; const [id,t]=next; now=Math.max(now,t.at); if(t.every) t.at+=t.every; else timers.delete(id); try{ typeof t.f==='function'?t.f(...t.a):0; }catch(e){ console.error(e); } } };
  window.__clock={
    start(){ if(manual) return; manual=true; dateBase=realDate()-0; now=realNow(); },
    step(ms){ const end=now+ms; const sub=1000/60; while(now<end-1e-6){ const t=Math.min(end, now+sub); runTimers(t); now=t; const cbs=[...frames.values()]; frames.clear(); for(const cb of cbs){ try{ cb(now); }catch(e){ console.error(e); } } } sync(); },
    get now(){ return now; },
  };
})();`;

const { chrome, shell } = findChrome();
const proc = spawn(chrome, [...(shell ? [] : ["--headless=new"]), "--hide-scrollbars", "--no-first-run", "--use-angle=metal", "--enable-gpu-rasterization", "--remote-debugging-port=0", `--window-size=${VIEW.width},${VIEW.height}`, `--user-data-dir=${path.join(root, "check-out", "director", `profile-aura-${Date.now()}`)}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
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
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

function timeline(p) {
  let at = 0;
  const out = {};
  for (const s of p.shots) {
    const len = s.dur + (s.hold || 0);
    out[s.id] = { start: at, end: at + len };
    at += len;
  }
  return { shots: out, total: at };
}

async function recordShot(shot) {
  const take = plan.takes[shot.take];
  const dir = path.join(OUT, shot.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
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
  await page("Emulation.setDeviceMetricsOverride", { width: VIEW.width, height: VIEW.height, deviceScaleFactor: DSF, mobile: false });
  await page("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("sunui-theme",${JSON.stringify(take.theme || "dark")})}catch(e){}${CLOCK}addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent="nextjs-portal{display:none!important}";document.head.appendChild(s);});` });
  await page("Page.navigate", { url: `${BASE}${take.url}` });
  for (let i = 0; i < 120 && !(await evaluate(`document.readyState==='complete' && !!document.querySelector(${JSON.stringify(take.ready || "body")})`).catch(() => false)); i++) await sleep(250);
  await sleep(take.settle ?? 2500);

  const box = async (sel) => {
    if (Array.isArray(sel)) {
      const rs = await Promise.all(sel.map((x) => box(x)));
      const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y));
      return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
    }
    const [q, nth] = typeof sel === "string" ? [sel, 0] : [sel.sel, sel.nth ?? 0];
    const r = await evaluate(`(()=>{const e=document.querySelectorAll(${JSON.stringify(q)})[${nth}];if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})()`);
    if (!r) throw new Error(`${shot.id}: missing ${q}`);
    return r;
  };
  const keys = [];
  for (const key of shot.camera) {
    const b = await box(key.target);
    const base = key.fill ?? 0.6;
    const fill = base < 0.7 ? Math.min(0.92, base * (plan.closeUpZoom?.[aspect] ?? 1)) : base;
    let w = b.w / fill;
    if ((b.h / fill) * (W / H) > w) w = (b.h / fill) * (W / H);
    keys.push({ ...key, view: { cx: b.x + b.w / 2 + (key.dx || 0), cy: b.y + b.h / 2 + (key.dy || 0), w } });
  }
  const cameraAt = (k) => {
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1].at <= k) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    if (a === b || b.at === a.at) return a.view;
    const u = ease[b.ease || "inOut"]((k - a.at) / (b.at - a.at));
    const l = (p, q) => p + (q - p) * u;
    return { cx: l(a.view.cx, b.view.cx), cy: l(a.view.cy, b.view.cy), w: l(a.view.w, b.view.w) };
  };

  await evaluate("window.__clock.start()");
  const actions = (take.actions || []).map((a) => ({ ...a }));
  let t = 0;
  const tick = async (dt) => {
    for (const a of actions) {
      const el = `document.querySelectorAll(${JSON.stringify(typeof a.sel === "string" ? a.sel : a.sel.sel)})[${typeof a.sel === "string" ? 0 : a.sel.nth ?? 0}]`;
      if (!a.done && t + dt >= a.t) {
        a.done = true;
        await evaluate(a.hold ? `${el}.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,button:0,buttons:1,pointerId:1,isPrimary:true,pointerType:"mouse"}))` : `${el}.click()`);
      }
      if (a.hold && !a.up && t + dt >= a.t + a.hold) {
        a.up = true;
        await evaluate(`${el}.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,button:0,buttons:0,pointerId:1,isPrimary:true,pointerType:"mouse"}))`);
      }
    }
    await evaluate(`window.__clock.step(${dt * 1000})`);
    t += dt;
  };
  while (t < shot.from - 1e-6) await tick(Math.min(1 / 30, shot.from - t));
  const span = timeline(plan).shots[shot.id];
  const n = Math.round(span.end * FPS) - Math.round(span.start * FPS) - Math.round((shot.hold || 0) * FPS);
  const speed = shot.speed ?? 1;
  for (let f = 0; f < n; f++) {
    const v = cameraAt(n > 1 ? f / (n - 1) : 0);
    const cw = v.w, ch = (v.w * H) / W;
    const r = await page("Page.captureScreenshot", { format: "jpeg", quality: 94, clip: { x: v.cx - cw / 2, y: v.cy - ch / 2, width: cw, height: ch, scale: 1 } });
    fs.writeFileSync(path.join(dir, `${String(f).padStart(4, "0")}.jpg`), Buffer.from(r.data, "base64"));
    await tick(speed / FPS);
  }
  await send("Target.closeTarget", { targetId });
  console.log(`${shot.id}: ${n} frames`);
}

// --measure: print every proxy's box on each take's page, to choose camera targets
if (process.argv.includes("--measure")) {
  for (const [name, take] of Object.entries(plan.takes)) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const page = (m, p) => send(m, p, sessionId);
    await page("Emulation.setDeviceMetricsOverride", { width: VIEW.width, height: VIEW.height, deviceScaleFactor: 1, mobile: false });
    await page("Page.navigate", { url: `${BASE}${take.url}` });
    await sleep(9000);
    const r = await page("Runtime.evaluate", { expression: `[...document.querySelectorAll('[data-proxy]')].map(p=>{const r=p.getBoundingClientRect();return p.dataset.proxy.slice(0,24)+' '+[r.x,r.y,r.width,r.height].map(Math.round).join(',')}).join('\\n')`, returnByValue: true });
    console.log(`== ${name}\n${r.result.value}`);
    await send("Target.closeTarget", { targetId });
  }
  ws.close();
  proc.kill();
  process.exit(0);
}

for (const shot of plan.shots) {
  if (shot.type === "card") continue;
  if (ONLY && shot.id !== ONLY) continue;
  // --from shotId: start at that shot (resume after a failure)
  if (flag("--from") && plan.shots.findIndex((x) => x.id === flag("--from")) > plan.shots.indexOf(shot)) continue;
  await recordShot(shot);
}
ws.close();
proc.kill();
process.exit(0);

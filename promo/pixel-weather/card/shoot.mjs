// frame-exact catalog card and share images: node shoot.mjs <outDir> video|og-light|og-dark
import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process";
const web = process.cwd(), [out, mode] = process.argv.slice(2);
const { findChrome } = await import(path.join(web, "scripts/find-chrome.mjs"));
const CLOCK = fs.readFileSync(path.join(web, "scripts/reel/director.mjs"), "utf8").match(/const JS_CLOCK = `([\s\S]*?)`;\n/)[1];
fs.mkdirSync(out, { recursive: true });
const found = findChrome();
const proc = spawn(found.chrome, [...(found.shell ? [] : ["--headless=new"]), "--hide-scrollbars", "--no-first-run", "--allow-file-access-from-files", "--remote-debugging-port=0", `--user-data-dir=${out}/profile`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const url = await new Promise((res) => { let b = ""; proc.stderr.on("data", (d) => { b += d; const m = b.match(/listening on (ws:\S+)/); if (m) res(m[1]); }); });
const ws = new WebSocket(url); await new Promise((r) => (ws.onopen = r));
let seq = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); const p = pend.get(m.id); if (p) { pend.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); } };
const send = (method, params = {}, sessionId) => new Promise((a, b) => { const id = ++seq; pend.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
const page = (m, p) => send(m, p, sessionId);
const ev = async (expression) => { const r = await page("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const theme = mode === "og-dark" ? "dark" : "light";
await page("Page.enable");
await page("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
await page("Page.addScriptToEvaluateOnNewDocument", { source: CLOCK });
await page("Page.navigate", { url: `file://${web}/check-out/pixel-weather-card/index.html?l=en` });
for (let i = 0; !(await ev("!!document.querySelector('[role=slider]') && document.fonts.status==='loaded'")); i++) { if (i > 100) throw new Error("not rendered"); await new Promise((r) => setTimeout(r, 200)); }
await ev(`document.documentElement.className=${JSON.stringify(theme)};1`);
await ev("window.__freeze();window.__advance(1500).then(()=>1)");
if (mode === "video") await ev(`document.querySelector("[role=slider]").closest(".\\\\@container.mx-auto").lastElementChild.style.display="none";1`);
const b0 = await ev(`(()=>{const w=document.querySelector("[role=slider]").closest(".\\\\@container.mx-auto").getBoundingClientRect();return {l:w.left,t:w.top,r:w.right,b:w.bottom,dh:document.documentElement.scrollHeight}})()`);
const b = mode === "video" ? { ...b0, l: 360, r: 920 } : b0;
const PAD = mode === "video" ? 28 : 48, asp = mode === "video" ? 1.6 : 640 / 550;
let w = b.r - b.l + PAD * 2, h = b.b - b.t + PAD * 2; if (w / h < asp) w = h * asp; else h = w / asp;
if (h > b.dh) { h = b.dh; w = h * asp; }
const clip = { x: (b.l + b.r) / 2 - w / 2, y: Math.max(0, Math.min((b.t + b.b) / 2 - h / 2, b.dh - h)), width: w, height: h, scale: 1 };
console.log("box", JSON.stringify(b), "clip", JSON.stringify(clip));
const pt = await ev(`(()=>{const s=document.querySelector("[role=slider]").parentElement.getBoundingClientRect(),slot=(s.width-32)/24;const t=[...document.querySelectorAll("button")].map(e=>{const r=e.getBoundingClientRect();return [e.getAttribute("aria-label"),r.x+r.width/2,r.y+r.height/2]});return {x0:s.left+16,slot,y:s.bottom-34,t}})()`);
console.log("fractions 7h", ((pt.x0 + pt.slot * 7.5 - clip.x) / w).toFixed(3), "19h", ((pt.x0 + pt.slot * 19.5 - clip.x) / w).toFixed(3), "y", ((pt.y - clip.y) / h).toFixed(3), JSON.stringify(pt.t));
const shot = async (f, q = 95) => fs.writeFileSync(f, Buffer.from((await page("Page.captureScreenshot", { format: "jpeg", quality: q, clip })).data, "base64"));
if (mode !== "video") await shot(path.join(out, `${mode}.jpg`));
else {
  const fire = (type, hour) => ev(`(()=>{const s=document.querySelector("[role=slider]").parentElement;s.dispatchEvent(new PointerEvent("${type}",{bubbles:true,cancelable:true,button:${type === "pointermove" ? -1 : 0},buttons:${type === "pointerup" ? 0 : 1},pointerId:1,isPrimary:true,pointerType:"mouse",clientX:${pt.x0 + pt.slot * (hour + 0.5)},clientY:${pt.y}}));return 1})()`);
  const FPS = 30, SECONDS = Number(process.env.SECONDS ?? 9), limit = Number(process.env.LIMIT ?? 1e9);
  let down = false, up = false, picked = false; const T0 = Date.now();
  for (let i = 0; i < SECONDS * FPS && i < limit; i++) {
    const t = i / FPS;
    if (t >= 0.6 && !up) { const k = Math.min(1, (t - 0.6) / 3.4), e = k * k * (3 - 2 * k), hr = 7 + 12.5 * e; if (!down) { down = true; await fire("pointerdown", 7); } await fire("pointermove", hr); if (k === 1) { up = true; await fire("pointerup", hr); } }
    if (t >= 5.2 && !picked) { picked = true; await ev(`document.querySelectorAll("button")[0].click();1`); }
    await shot(path.join(out, `f${String(i).padStart(4, "0")}.jpg`), 92);
    await ev(`window.__advance(${1000 / FPS}).then(()=>1)`);
  }
  console.log("frames ms each", Math.round((Date.now() - T0) / Math.min(limit, SECONDS * FPS)));
}
ws.close(); proc.kill("SIGKILL");

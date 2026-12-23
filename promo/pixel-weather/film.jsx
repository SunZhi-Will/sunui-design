// The stage of the pixel-weather film: the real Pro component, dragged with real pointer events along a scripted path.
// Built by build-film.mjs into apps/web/check-out (not committed: it contains Pro source).
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";

import { DemoLocaleProvider } from "@/lib/demo-locale";
import Demo from "@/registry/pro/pixel-weather/demo";
import { PixelWeather } from "@/registry/pro/pixel-weather/pixel-weather";

const q = new URLSearchParams(location.search), zh = q.get("l") !== "en", shot = q.get("shot");
const S = { c: "clear", o: "cloudy", f: "fog", r: "rain", t: "storm", s: "snow" };
const day = (temps, skies) => temps.map((temp, hour) => ({ hour, temp, sky: S[skies[hour]] }));
const P = {
  harbour: { place: zh ? "鷗灣港" : "Gullhaven", hours: day([9, 9, 8, 8, 7, 7, 7, 7, 9, 11, 13, 15, 16, 17, 15, 14, 14, 15, 14, 13, 12, 11, 10, 10], "cccfffccccoorrocccccccccc") },
  hilltown: { place: zh ? "燈籠嶺" : "Lantern Pass", hours: day([6, 6, 5, 5, 4, 4, 4, 5, 6, 7, 9, 10, 10, 11, 11, 12, 13, 13, 12, 10, 9, 8, 7, 7], "ooooffffffforrrccccccccc") },
  city: { place: zh ? "楓橋城" : "Alderwick", hours: day([18, 18, 17, 17, 17, 16, 17, 18, 20, 22, 24, 26, 27, 28, 29, 28, 27, 24, 21, 20, 20, 19, 19, 18], "cccoooooocccccccorttttro") },
  onsen: { place: zh ? "雪見湯鄉" : "Snowmere", hours: day([-9, -9, -10, -10, -11, -11, -10, -8, -7, -5, -4, -3, -2, -2, -3, -4, -4, -5, -6, -7, -7, -8, -8, -9], "ooossssssssooosssccccccc") },
};
// [scene before, scene, [seconds, hour] points of the hand]
const SHOTS = {
  day: ["harbour", "harbour", [[0, 7], [0.5, 7], [3.2, 13], [5.4, 18.3], [6.8, 22]]],
  hill: ["harbour", "hilltown", [[0, 22], [0.35, 22], [1.1, 16.4], [1.3, 16.4], [2.7, 19.4], [4.8, 20.6]]],
  city: ["hilltown", "city", [[0, 20], [0.35, 20], [1, 15], [1.2, 15], [2.4, 19], [4.6, 20.4]]],
  onsen: ["city", "onsen", [[0, 20], [0.35, 20], [1, 15.6], [1.2, 15.6], [2.6, 21], [4.6, 22.4]]],
  all: [null, null, [[0, 7], [0.6, 7], [4.2, 22], [6, 22]]],
};
const [before, scene, path] = SHOTS[shot];
const hourAt = (t) => {
  let i = 0;
  while (i < path.length - 2 && path[i + 1][0] <= t) i++;
  const [[a, p], [b, r]] = [path[i], path[i + 1]], k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return p + (r - p) * (k * k * (3 - 2 * k));
};

function Film() {
  const [name, setName] = useState(before);
  useEffect(() => {
    window.__cut = () => setName(scene);
  }, []);
  if (shot === "all") return <div style={{ position: "absolute", left: 320, top: 272, width: 760 }}><DemoLocaleProvider><Demo /></DemoLocaleProvider></div>;
  return (
    <div style={{ position: "absolute", left: 240, top: 292, width: 920 }}>
      <PixelWeather variant="banner" locale={zh ? "zh-TW" : "en"} defaultValue={path[0][1]} scene={name} {...P[name]} />
    </div>
  );
}

// a scripted pointer cannot be captured by the browser
Element.prototype.setPointerCapture = () => {};
createRoot(document.getElementById("r")).render(<Film />);

const hand = document.createElement("div");
hand.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 3l14 8-6.5 1.5L9.5 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
hand.style.cssText = "position:fixed;left:-7px;top:-4px;z-index:9;pointer-events:none;filter:drop-shadow(0 3px 4px rgb(0 0 0/.5))";
document.body.append(hand);

let start = 0, held = false;
const at = (t) => {
  const strip = document.querySelector("[role=slider]").parentElement, r = strip.getBoundingClientRect(), slot = (r.width - 32) / 24;
  return { strip, x: r.left + 16 + slot * (hourAt(t) + 0.5), y: r.bottom - 34 };
};
const loop = () => {
  const slider = document.querySelector("[role=slider]");
  if (slider) {
    const t = start ? (performance.now() - start) / 1000 : 0, { strip, x, y } = at(t);
    const fire = (type) => strip.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: type === "pointermove" ? -1 : 0, buttons: 1, pointerId: 1, isPrimary: true, pointerType: "mouse", clientX: x, clientY: y }));
    if (start && !held && t > 0.05) {
      held = true;
      fire("pointerdown");
    }
    if (held) fire("pointermove");
    hand.style.transform = `translate(${x + 4}px,${y + 6}px) scale(${held ? 0.9 : 1})`;
    // the page takes the colour of the mat, so the card fills the frame
    document.body.style.background = slider.closest("[style*='--pw-3']").style.getPropertyValue("--pw-3");
  }
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
window.__go = () => {
  start = performance.now();
  if (scene) window.__cut();
};

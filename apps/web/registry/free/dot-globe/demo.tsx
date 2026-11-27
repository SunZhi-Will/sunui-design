"use client";

import { useState } from "react";

import { useDemoText } from "@/lib/demo-locale";

import { DotGlobe, type GlobeMarker } from "./dot-globe";

const CITIES: [string, number, number, number, "left" | "right"][] = [
  ["taipei", 25.04, 121.52, 8, "right"],
  ["tokyo", 35.68, 139.72, 6, "right"],
  ["seoul", 37.55, 126.99, 5, "left"],
  ["hongkong", 22.32, 114.17, 5, "left"],
  ["bangkok", 13.75, 100.52, 4, "left"],
  ["singapore", 1.33, 103.83, 4, "right"],
];

/** A store locator section: copy on the left, the globe on the right, a city card where the action happened */
export default function DotGlobeDemo() {
  const t = useDemoText({
    en: { eyebrow: "Our shops", title: "Six cities, one roastery", body: "Every shop gets beans roasted the same week. Pick a city to see where to find us.",
      names: ["Taipei", "Tokyo", "Seoul", "Hong Kong", "Bangkok", "Singapore"], shops: (n: number) => `${n} shops`, all: "All cities", label: "Map of our shops" },
    "zh-TW": { eyebrow: "門市據點", title: "六個城市，同一間烘焙廠", body: "每間門市都用同一週烘的豆子。點一個城市，看看我們在哪裡。",
      names: ["台北", "東京", "首爾", "香港", "曼谷", "新加坡"], shops: (n: number) => `${n} 間`, all: "全部城市", label: "門市地圖" },
    "zh-CN": { eyebrow: "门店据点", title: "六个城市，同一间烘焙厂", body: "每家门店都用同一周烘的豆子。点一个城市，看看我们在哪里。",
      names: ["台北", "东京", "首尔", "香港", "曼谷", "新加坡"], shops: (n: number) => `${n} 家`, all: "全部城市", label: "门店地图" },
    ja: { eyebrow: "店舗", title: "6 都市、ひとつの焙煎所", body: "どの店舗も同じ週に焙煎した豆を使っています。都市を選ぶと場所が出ます。",
      names: ["台北", "東京", "ソウル", "香港", "バンコク", "シンガポール"], shops: (n: number) => `${n} 店`, all: "すべての都市", label: "店舗マップ" },
  });
  const [focus, setFocus] = useState<string | null>(null);
  const markers: GlobeMarker[] = CITIES.map(([id, lat, lon, n, side], i) => ({ id, lat, lon, side, label: t.names[i]!, value: t.shops(n), highlight: n >= 5 }));
  const picked = markers.find((m) => m.id === focus);
  return (
    <section className="mx-auto grid w-full max-w-5xl items-center gap-6 overflow-hidden rounded-2xl border border-foreground/10 bg-card p-6 md:grid-cols-[1fr_1.3fr] md:p-10">
      <div>
        <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">{t.eyebrow}</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t.title}</h2>
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">{t.body}</p>
        <div className="mt-6 h-12 text-sm" aria-live="polite">
          {picked ? (
            <p className="flex items-center gap-3">
              <span className="font-medium">{picked.label}</span>
              <span className="font-mono text-xs text-muted-foreground">{picked.value}</span>
              <button type="button" onClick={() => setFocus(null)} className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-[background-color,scale] hover:bg-muted motion-safe:active:scale-[0.97]">{t.all}</button>
            </p>
          ) : null}
        </div>
      </div>
      <DotGlobe markers={markers} focus={focus} onFocusChange={setFocus} home={[20, 116]} label={t.label} className="h-[22rem] md:h-[28rem]" />
    </section>
  );
}

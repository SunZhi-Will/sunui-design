"use client";

import { useDemoText } from "@/lib/demo-locale";

import { DotGlobe } from "./dot-globe";

/** Catalog card: the globe with three city markers */
export default function DotGlobeCard() {
  const names = useDemoText({ en: ["Taipei", "Tokyo", "Singapore"], "zh-TW": ["台北", "東京", "新加坡"], "zh-CN": ["台北", "东京", "新加坡"], ja: ["台北", "東京", "シンガポール"] });
  return (
    <div className="mx-auto w-[30rem] max-w-full">
      <DotGlobe
        home={[22, 118]}
        distance={2.6}
        markers={[
          { id: "tpe", label: names[0]!, lat: 25.04, lon: 121.52, highlight: true },
          { id: "tyo", label: names[1]!, lat: 35.68, lon: 139.72, highlight: true },
          { id: "sin", label: names[2]!, lat: 1.33, lon: 103.83 },
        ]}
        className="h-[20rem]"
      />
    </div>
  );
}

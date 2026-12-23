import { readFile } from "node:fs/promises";
import path from "node:path";

import { propsSignature } from "@/lib/agent/props";
import { motionLibName } from "@/lib/motion-lib";
import { getItem, readRegistryFile, type RegistryFile, type RegistryItem } from "@/lib/registry";
import { siteUrl } from "@/lib/site";

// 給 AI 建站工具（Lovable、v0、Bolt）的提示詞：使用者多半不是工程師，不會開終端機跑 shadcn CLI，
// 所以把要建立的檔案、套件和顏色變數的處理方式一次寫清楚，貼進建站工具的聊天框就能用。
// 和移植指南一樣，原始碼就是內容：Pro 版只在 /r/builder/<name>.md 驗過授權後組出來。
// 為什麼做這個：reports/打非工程師的商業模式深度分析-2026-12-06.md

type SourceFile = { target: string; code: string };

// shadcn 的顏色變數。Lovable 這類專案可能把它們寫成 HSL 數字（`222 47% 11%`），直接 var() 會變成無效顏色。
const shadcnVars = [
  "background", "foreground", "card", "card-foreground", "popover", "popover-foreground",
  "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground",
  "accent", "accent-foreground", "destructive", "border", "input", "ring",
  "chart-1", "chart-2", "chart-3", "chart-4", "chart-5",
];

/** 安裝到使用者專案的路徑（Vite 專案有 src/；Next.js 專案在提示詞裡請它拿掉 src/）。 */
function targetOf(file: RegistryFile) {
  if (file.target) return `src/${file.target.replace(/^(src\/)?/, "")}`;
  const base = path.basename(file.path);
  if (file.type === "registry:ui") return `src/components/ui/${base}`;
  if (file.type === "registry:lib") return `src/lib/${base}`;
  return `src/components/${base}`;
}

async function sourcesOf(item: RegistryItem): Promise<SourceFile[]> {
  const files = item.files.filter((file, i, all) => /\.tsx?$/.test(file.path) && all.findIndex((f) => f.path === file.path) === i);
  return Promise.all(files.map(async (file) => ({ target: targetOf(file), code: await readRegistryFile(file) })));
}

/** 這個 block 連帶要建立的 SunUI 共用檔（stamp、anime-fx、sunui-motion…），遞迴一層就夠：共用檔彼此只會再引用 utils。 */
async function sharedOf(item: RegistryItem, main: SourceFile[]) {
  const names = (item.registryDependencies ?? []).filter((dep) => dep.startsWith("@sunui/")).map((dep) => dep.slice("@sunui/".length));
  const out: SourceFile[] = [];
  for (const name of names) {
    if (name === motionLibName) continue;
    const dep = getItem(name, "free");
    if (dep) out.push(...(await sourcesOf(dep)));
  }
  if (names.includes(motionLibName) || [...main, ...out].some((file) => file.code.includes("@/lib/sunui-motion"))) {
    const motionPath = "registry/lib/sunui-motion/motion.ts";
    out.push({ target: "src/lib/sunui-motion.ts", code: await readFile(path.join(process.cwd(), motionPath), "utf8") });
  }
  return out.filter((file, i, all) => all.findIndex((f) => f.target === file.target) === i);
}

const fence = (file: SourceFile) => `### \`${file.target}\`\n\n\`\`\`tsx\n${file.code.trimEnd()}\n\`\`\``;

/** 原始碼裡用到哪些需要說明的寫法：只把用得到的段落放進提示詞，免得非工程師貼一大段雜訊。 */
function needsOf(code: string) {
  // block 自己在樣式裡重新定義的變數（`--card: #141414`）讀的是自己的值，不是專案主題，不能包 hsl()
  const usedVars = shadcnVars.filter(
    (name) => new RegExp(`var\\(--${name}\\)`).test(code) && !new RegExp(`(^|[\\s{;"'\`])--${name}\\s*:`).test(code),
  );
  return {
    usedVars,
    spotFallback: usedVars.includes("primary") && /var\(--sunui-spot[a-z-]*,\s*var\(--primary/.test(code),
    container: /@container|@(?:xs|sm|md|lg|xl|2xl):/.test(code),
    varShorthand: /[a-z]-\(--[a-z0-9-]+\)/.test(code),
    inert: /\binert:/.test(code),
    bang: /[a-z0-9\]]!(?=["'`\s])/.test(code),
    motion: /from "framer-motion"/.test(code),
    // React 19 起 ref 是一般 prop；React 18 的專案要包 forwardRef
    refProp: /\bref\?:\s*(?:React\.)?Ref</.test(code),
  };
}

const UTILS = `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}`;

/**
 * 完整的建站工具提示詞。Pro block 必須傳 `licensed`，否則丟錯（和 portPrompt 同一道防線）。
 */
export async function builderPrompt(item: RegistryItem, licensed?: { displayKey: string }) {
  const isPro = item.meta.tier === "pro";
  if (isPro && !licensed) throw new Error(`builderPrompt: "${item.name}" is a Pro block and needs a checked license`);

  const main = await sourcesOf(item);
  const shared = await sharedOf(item, main);
  const all = [...main, ...shared];
  const code = all.map((file) => file.code).join("\n");
  const need = needsOf(code);
  const props = main[0] ? propsSignature(main[0].code, item.name) : null;
  const packages = [...new Set([...(item.dependencies ?? []), ...(need.motion ? ["framer-motion"] : []), "clsx", "tailwind-merge"])];
  const base = siteUrl();
  const usage = item.meta.usage;

  const tailwindV3 = [
    need.container ? "- Container queries (`@container`, `@md:` and similar): add the official `@tailwindcss/container-queries` plugin to the Tailwind config." : null,
    need.varShorthand ? "- `name-(--var)` is short for `name-[var(--var)]`: write the long form." : null,
    need.inert ? "- `inert:` is not a v3 variant: write `[&[inert]]:` instead." : null,
    need.bang ? "- A trailing `!` (`p-0!`) means important: move it to the front (`!p-0`)." : null,
  ].filter(Boolean);

  return [
    `# Add the SunUI block "${item.title}" to my site`,
    "**Where to put it:** (write here where it should go, for example: the top of the home page, under the header)",
    [
      `This is a finished, hand-tuned React + Tailwind component from SunUI (${base}/blocks/${item.name}). Create the files below exactly as written. Do not redesign it, rename its classes, swap the animation library or "simplify" the motion: the look and the motion are the reason I picked it.`,
      `Live preview to compare with: ${base}/preview/${item.name}`,
      licensed
        ? `License: SunUI Pro, licensed copy (${licensed.displayKey}). It may be used in the license holder's own and client sites. Do not publish or redistribute this text or the source except as the license allows. Terms: ${base}/license`
        : `License: MIT.`,
    ]
      .filter(Boolean)
      .join("\n\n"),
    [
      "## 1. Packages",
      `Install these if the project does not have them yet: ${packages.map((p) => `\`${p}\``).join(", ")}.`,
      need.refProp
        ? "Some components here take `ref` as a normal prop, which needs React 19. On React 18, leave those files as they are and simply do not pass a `ref` to them; only if you must pass one, wrap that component in `forwardRef`."
        : null,
    ]
      .filter(Boolean)
      .join("\n\n"),
    [
      "## 2. Helper",
      "If `src/lib/utils.ts` does not exist or has no `cn` export, create it with:",
      `\`\`\`ts\n${UTILS}\n\`\`\``,
      "This project may be Next.js without a `src/` folder: then put every file in this message at the same path without `src/` (for example `components/...`, `lib/utils.ts`). The `@/` import alias must point at that folder; it does in Lovable, v0 and Bolt projects.",
    ].join("\n\n"),
    need.usedVars.length
      ? [
          "## 3. Colours (check before writing the files)",
          `The code uses the project's theme colours as CSS variables directly, for example \`var(--foreground)\`. Open the main CSS file (\`src/index.css\`, \`src/globals.css\` or \`app/globals.css\`) and look at how \`--foreground\` is defined:`,
          "- A full colour such as `oklch(0.145 0 0)`, `hsl(222 47% 11%)` or `#111`: write the files exactly as below.",
          `- Bare numbers such as \`222.2 84% 4.9%\` (common with Tailwind v3): in the files below, wrap each of these variables in \`hsl()\`: ${need.usedVars.map((v) => `\`--${v}\``).join(", ")}. \`var(--${need.usedVars[0]})\` becomes \`hsl(var(--${need.usedVars[0]}))\`${need.spotFallback ? ", and \`var(--sunui-spot,var(--primary))\` becomes \`var(--sunui-spot,hsl(var(--primary)))\`" : ""}. Do this in class names and in inline styles. Leave every other \`var(--...)\` alone: those are the block's own variables and already hold full colours.`,
          "Optional brand colour: SunUI uses `--sunui-spot` (and `--sunui-spot-foreground`) for selected states and highlights, and falls back to `--primary`. To use my brand colour, define `--sunui-spot` as a full colour in the main CSS file.",
        ].join("\n\n")
      : null,
    tailwindV3.length
      ? [`## ${need.usedVars.length ? 4 : 3}. If the project uses Tailwind v3`, "The code is written for Tailwind v4. If `package.json` has `tailwindcss` 3.x, adjust these, and only these:", ...tailwindV3].join("\n\n")
      : null,
    ["## Files", "Create each file at the path shown, with exactly this content.", ...main.map(fence), ...shared.map(fence)].join("\n\n"),
    [
      "## How to use it",
      props
        ? [`Import: \`import { ${props.component} } from "@/components/${path.basename(main[0].target, ".tsx")}";\``, "Props:", "```tsx", props.code, "```"].join("\n")
        : "Read the props at the top of the main file before using it.",
      usage?.whenToUse?.length ? `**Good for**\n${usage.whenToUse.map((line) => `- ${line}`).join("\n")}` : null,
      usage?.watchOut?.length ? `**Watch out**\n${usage.watchOut.map((line) => `- ${line}`).join("\n")}` : null,
      "Fill the props with my own text, prices, dates, links and images. Some props have sample defaults (a price, a discount, an end date, a button link): never ship those as if they were mine. If I have not given a value, ask me before finishing. To hide an optional part, first read how the component treats a missing value instead of passing an empty string. If the page is not in English, pass the matching `locale` prop where the component has one.",
    ]
      .filter(Boolean)
      .join("\n\n"),
    [
      "## Before you finish",
      "1. The page builds without errors and the block appears where I asked.",
      "2. It looks like the live preview linked above (spacing, colours, motion), on a phone-width screen too.",
      "3. Text stays readable in dark mode if the site has one.",
      isPro ? null : `More blocks like this: ${base}/blocks`,
    ]
      .filter(Boolean)
      .join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function builderPromptUrl(item: Pick<RegistryItem, "name">) {
  return `${siteUrl()}/r/builder/${item.name}.md`;
}

import type { Locale } from "@/lib/i18n";

/**
 * Hand-written changelog entries. New blocks are listed automatically from `meta.addedAt` in the registry;
 * write an entry here for what the registry cannot say: redesigns, fixes, breaking changes and site features,
 * or to give a batch of new blocks a title and a sentence.
 *
 * Rules (reports/更新日誌頁面深度分析-2026-11-28.md, section 4):
 * - Write what looks or works differently, not how it was built. Never Pro source or details that give it away.
 * - No checkout, admin, deploy or pricing entries.
 * - A block named in `blocks` is not listed again by the automatic new-block list.
 * - All four locales, one line of title and at most two sentences of body.
 */
export type ChangelogKind = "new" | "improved" | "fixed" | "breaking" | "site";

type Localized = Record<Locale, string>;

export type ChangelogEntry = {
  /** YYYY-MM-DD */
  date: string;
  kind: ChangelogKind;
  tier?: "free" | "pro";
  /** Registry names; unknown names (a Pro block when the Pro registry is missing) are skipped */
  blocks?: string[];
  title: Localized;
  body?: Localized;
};

/** Everything added on or before this date was the move into the new registry, shown as one launch entry */
export const LAUNCH_DATE = "2026-11-05";

/** Blocks shown on the launch entry; the rest are behind a link to /blocks */
export const LAUNCH_PICKS = ["add-to-cart-button", "coupon-wallet", "product-media", "order-history", "toast-stack", "scroll-timeline"];

export const launchEntry: Pick<ChangelogEntry, "title" | "body"> = {
  title: {
    en: "SunUI opens",
    "zh-TW": "SunUI 上線",
    "zh-CN": "SunUI 上线",
    ja: "SunUI 公開",
  },
  body: {
    en: "The first catalog moved into one shadcn registry: free blocks under MIT and Pro scenes for stores and campaign pages.",
    "zh-TW": "第一批目錄搬進同一個 shadcn registry：MIT 授權的免費區塊，加上給商店與活動頁用的 Pro 場景。",
    "zh-CN": "第一批目录搬进同一个 shadcn registry：MIT 许可的免费区块，加上给商店与活动页用的 Pro 场景。",
    ja: "最初のカタログを 1 つの shadcn レジストリにまとめました。MIT の無料ブロックと、ストアやキャンペーンページ向けの Pro シーンです。",
  },
};

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-12-25",
    kind: "improved",
    tier: "free",
    blocks: ["micro-interactions"],
    title: {
      en: "Micro Interactions: eight more controls that push back",
      "zh-TW": "微互動：再加八個有手感的控制項",
      "zh-CN": "微交互：再加八个有手感的控件",
      ja: "マイクロインタラクション：手応えのあるコントロールを 8 個追加",
    },
    body: {
      en: "A slider that holds at every stop, a segmented control that stretches as it moves, a send button that becomes its own progress bar, pull to refresh and more. Hold to confirm now lands in solid red.",
      "zh-TW": "每一格都會吸住的滑桿、移動時會拉伸的分段控制、變成進度條的送出鍵、下拉更新等等。長按確認完成時會落定成實心紅色。",
      "zh-CN": "每一格都会吸住的滑块、移动时会拉伸的分段控件、变成进度条的发送键、下拉刷新等等。长按确认完成时会落定成实心红色。",
      ja: "目盛りごとに吸い付くスライダー、動くと伸びるセグメント、進捗バーに変わる送信ボタン、プル更新など。長押しの確定は赤い塗りで収まるようになりました。",
    },
  },
  {
    date: "2026-12-13",
    kind: "new",
    tier: "pro",
    title: {
      en: "Solid icons: 24 colour icons, each with a full animated story",
      "zh-TW": "色面圖示：24 個彩色圖示，每個都有一段完整動作",
      "zh-CN": "色面图标：24 个彩色图标，每个都有一段完整动作",
      ja: "ソリッドアイコン：24 個のカラーアイコン、どれも短い物語つき",
    },
    body: {
      en: "The envelope opens and a letter is written, the truck drives off and comes back. Same names as the line set, in colour or mono. Pro.",
      "zh-TW": "信封打開寫好一封信，貨車開走再回來。名稱和線條版相同，有彩色與黑白。Pro。",
      "zh-CN": "信封打开写好一封信，货车开走再回来。名称和线条版相同，有彩色与黑白。Pro。",
      ja: "封筒が開いて手紙が書かれ、トラックは走り去って戻ってきます。名前は線のセットと同じで、カラーとモノクロがあります。Pro。",
    },
  },
  {
    date: "2026-11-30",
    kind: "new",
    tier: "pro",
    blocks: ["aura-button", "aura-slider", "aura-meter", "aura-checkbox", "aura-toggle", "aura-tabs", "aura-input", "aura-radio", "aura-hold", "aura-toast", "aura-dropzone", "aura-copy", "aura-fx"],
    title: {
      en: "Aura series: twelve fighting-game controls with live WebGL effects",
      "zh-TW": "Aura 格鬥系列：十二個帶即時 WebGL 特效的格鬥遊戲控制項",
      "zh-CN": "Aura 格斗系列：十二个带实时 WebGL 特效的格斗游戏控件",
      ja: "Aura 格闘シリーズ：リアルタイム WebGL エフェクトの格闘ゲーム風コントロール 12 種",
    },
    body: {
      en: "Ki flames, clashing beams, impact frames and cut-ins from Aura Clash UI (MIT), as typed React components. Pro.",
      "zh-TW": "氣焰、光束對頂、衝擊格與切入，取自 Aura Clash UI（MIT），做成有型別的 React 元件。Pro。",
      "zh-CN": "气焰、光束对顶、冲击格与切入，取自 Aura Clash UI（MIT），做成有类型的 React 组件。Pro。",
      ja: "Aura Clash UI（MIT）の気炎、ビームのぶつかり合い、インパクトフレーム、カットインを型付きの React コンポーネントに。Pro。",
    },
  },
  {
    date: "2026-11-30",
    kind: "new",
    blocks: ["anime-hold", "anime-copy", "anime-dropzone"],
    title: {
      en: "Anime series: hold to confirm, copy and a file dropzone",
      "zh-TW": "動漫系列：長按確認、複製與檔案拖放",
      "zh-CN": "动漫系列：长按确认、复制与文件拖放",
      ja: "アニメシリーズ：長押し確認、コピー、ファイルドロップ",
    },
    body: {
      en: "Hold to confirm traces its edge as you hold and detonates at 100%; copy cleaves the bar in one stroke. The toast gains a cut-in entrance that is sliced in half on close, and every effect can now step on twos.",
      "zh-TW": "長按確認會邊按邊描外框，滿格時引爆；複製會一刀斬過整條。通知多了切入開場，關閉時被斬成兩半；所有特效也能改成一拍二的手繪節奏。",
      "zh-CN": "长按确认会边按边描外框，满格时引爆；复制会一刀斩过整条。通知多了切入开场，关闭时被斩成两半；所有特效也能改成一拍二的手绘节奏。",
      ja: "長押し確認は押す間に縁をなぞり、100% で炸裂します。コピーはバーを一太刀で斬ります。トーストにはカットイン登場と閉じるときの真っ二つが加わり、すべてのエフェクトを 2 コマ打ちにできます。",
    },
  },
  {
    date: "2026-11-28",
    kind: "site",
    title: {
      en: "Lighter header and a bottom tab bar on phones",
      "zh-TW": "更輕的頁首，手機改用底部分頁列",
      "zh-CN": "更轻的页头，手机改用底部标签栏",
      ja: "ヘッダーを軽くし、スマホは下部タブバーに",
    },
  },
  {
    date: "2026-11-26",
    kind: "new",
    blocks: [
      "anime-fx",
      "anime-button",
      "anime-checkbox",
      "anime-input",
      "anime-loader",
      "anime-progress",
      "anime-radio",
      "anime-rating",
      "anime-slider",
      "anime-tabs",
      "anime-toast",
      "anime-toggle",
      "anime-tooltip",
      "anime-preregister",
    ],
    title: {
      en: "Anime series: an effects engine, twelve controls and a pre-register scene",
      "zh-TW": "動漫系列：特效引擎、十二個控制項與一個事前登錄場景",
      "zh-CN": "动漫系列：特效引擎、十二个控件与一个预约登记场景",
      ja: "アニメシリーズ：エフェクトエンジン、12 のコントロール、事前登録シーン",
    },
    body: {
      en: "Inked outlines and hard spot shadows, with reactions timed like hand-drawn key frames. The engine and controls are free; the pre-register page is Pro.",
      "zh-TW": "墨線外框配專色硬陰影，回饋動作照手繪原畫的節奏排。引擎與控制項免費，事前登錄頁是 Pro。",
      "zh-CN": "墨线外框配专色硬阴影，反馈动作按手绘原画的节奏排。引擎与控件免费，预约登记页是 Pro。",
      ja: "墨線の輪郭とスポットカラーの硬い影。反応は手描き原画のタイミングで動きます。エンジンとコントロールは無料、事前登録ページは Pro です。",
    },
  },
  {
    date: "2026-11-25",
    kind: "site",
    tier: "pro",
    title: {
      en: "Pro icon packs: six seasonal and practical sets",
      "zh-TW": "Pro 圖示包：六套節慶與實用主題",
      "zh-CN": "Pro 图标包：六套节庆与实用主题",
      ja: "Pro アイコンパック：季節と実用の 6 セット",
    },
    body: {
      en: "Lunar New Year, Valentine's Day, Halloween, Christmas, commerce operations and SaaS product UI, each in pixel, two-tone and line. /icons is now one canvas you can pan.",
      "zh-TW": "農曆新年、情人節、萬聖節、聖誕節、電商營運與 SaaS 產品介面，每套都有點陣、雙色與線條三種。/icons 改成一張可以拖動的畫布。",
      "zh-CN": "农历新年、情人节、万圣节、圣诞节、电商运营与 SaaS 产品界面，每套都有点阵、双色与线条三种。/icons 改成一张可以拖动的画布。",
      ja: "旧正月、バレンタイン、ハロウィン、クリスマス、EC 運営、SaaS プロダクト UI。どれもピクセル、2 トーン、線の 3 種類です。/icons はドラッグできる 1 枚のキャンバスになりました。",
    },
  },
  {
    date: "2026-11-23",
    kind: "site",
    title: {
      en: "Port guides for Vue, Svelte, SwiftUI, Flutter and React Native",
      "zh-TW": "移植指南：Vue、Svelte、SwiftUI、Flutter、React Native",
      "zh-CN": "移植指南：Vue、Svelte、SwiftUI、Flutter、React Native",
      ja: "移植ガイド：Vue、Svelte、SwiftUI、Flutter、React Native",
    },
    body: {
      en: "Hand a block to your agent with one guide and it rebuilds it on your platform. 42 ports passed on the first round, checked against the original, and their guides say so.",
      "zh-TW": "把一份指南交給你的 agent，它就能在你的平台重做這個區塊。42 個移植第一輪就通過與原版的比對，指南裡標成已驗證。",
      "zh-CN": "把一份指南交给你的 agent，它就能在你的平台重做这个区块。42 个移植第一轮就通过与原版的比对，指南里标为已验证。",
      ja: "ガイドを 1 つエージェントに渡すと、あなたのプラットフォームでブロックを作り直します。原版との比較に初回で通った 42 件は、ガイドで検証済みと表示されます。",
    },
  },
  {
    date: "2026-11-23",
    kind: "improved",
    tier: "free",
    blocks: ["animated-number", "browser-frame", "confirm-button", "morph-menu", "scripted-demo", "scroll-story", "social-button", "step-demo", "toast-stack"],
    title: {
      en: "Visible material at rest",
      "zh-TW": "靜止時也看得出材質",
      "zh-CN": "静止时也看得出材质",
      ja: "止まっていても質感が見える",
    },
    body: {
      en: "Blocks that only came alive on hover now show their surface, edge and depth before anyone touches them.",
      "zh-TW": "原本要滑過才有質感的區塊，現在沒碰之前就看得到表面、邊緣與層次。",
      "zh-CN": "原本要悬停才有质感的区块，现在没碰之前就看得到表面、边缘与层次。",
      ja: "ホバーして初めて表情が出ていたブロックが、触る前から表面、エッジ、奥行きを見せるようになりました。",
    },
  },
  {
    date: "2026-11-23",
    kind: "fixed",
    tier: "free",
    blocks: ["quantity-stepper"],
    title: {
      en: "Quantity Stepper: pressing minus at 2 no longer removes the line",
      "zh-TW": "數量步進器：在 2 按減號不會再整行刪除",
      "zh-CN": "数量步进器：在 2 按减号不会再整行删除",
      ja: "数量ステッパー：2 でマイナスを押しても行が消えなくなりました",
    },
    body: {
      en: "If you installed it before November 23, add it again.",
      "zh-TW": "11 月 23 日前安裝過的，請重新加入一次。",
      "zh-CN": "11 月 23 日前安装过的，请重新添加一次。",
      ja: "11 月 23 日より前にインストールした場合は、もう一度追加してください。",
    },
  },
  {
    date: "2026-11-22",
    kind: "new",
    tier: "free",
    blocks: ["social-button", "floating-social", "skill-grid"],
    title: {
      en: "Classic SunUI components return",
      "zh-TW": "經典 SunUI 元件回歸",
      "zh-CN": "经典 SunUI 组件回归",
      ja: "クラシック SunUI コンポーネントが復活",
    },
    body: {
      en: "SocialButton, FloatingButton and FilterGrid from the old npm packages, rebuilt as registry blocks.",
      "zh-TW": "舊 npm 套件裡的 SocialButton、FloatingButton 與 FilterGrid，重做成 registry 區塊。",
      "zh-CN": "旧 npm 包里的 SocialButton、FloatingButton 与 FilterGrid，重做成 registry 区块。",
      ja: "旧 npm パッケージの SocialButton、FloatingButton、FilterGrid をレジストリのブロックとして作り直しました。",
    },
  },
  {
    date: "2026-11-22",
    kind: "improved",
    blocks: ["avatar-stack", "chart-effects", "notification-bell"],
    title: {
      en: "One colour system: cobalt plus red, amber and green",
      "zh-TW": "統一色系：鈷藍加紅、琥珀、綠",
      "zh-CN": "统一色系：钴蓝加红、琥珀、绿",
      ja: "色を 1 つの体系に：コバルトと赤、琥珀、緑",
    },
    body: {
      en: "Every block follows your spot colour, hearts are red, stars amber and success green, and content carries colour even at rest.",
      "zh-TW": "所有區塊都跟著你的專色，愛心是紅、星星是琥珀、成功是綠，內容在靜止時也帶顏色。",
      "zh-CN": "所有区块都跟着你的专色，爱心是红、星星是琥珀、成功是绿，内容在静止时也带颜色。",
      ja: "すべてのブロックがあなたのスポットカラーに従い、ハートは赤、星は琥珀、成功は緑。止まっていてもコンテンツに色があります。",
    },
  },
  {
    date: "2026-11-22",
    kind: "site",
    title: {
      en: "Install without shadcn",
      "zh-TW": "不用 shadcn 也能安裝",
      "zh-CN": "不用 shadcn 也能安装",
      ja: "shadcn なしでもインストール可能に",
    },
    body: {
      en: "One stylesheet, sunui-theme.css, supplies every colour token the blocks use. The installation page has the four steps.",
      "zh-TW": "一份 sunui-theme.css 提供區塊用到的所有顏色變數，安裝頁寫了四個步驟。",
      "zh-CN": "一份 sunui-theme.css 提供区块用到的所有颜色变量，安装页写了四个步骤。",
      ja: "sunui-theme.css 1 枚でブロックが使う色トークンがすべて揃います。手順はインストールページの 4 ステップです。",
    },
  },
  {
    date: "2026-11-22",
    kind: "site",
    tier: "free",
    title: {
      en: "Two-tone icons: 99 icons, all animated",
      "zh-TW": "雙色圖示：99 個，全部會動",
      "zh-CN": "双色图标：99 个，全部会动",
      ja: "2 トーンアイコン：99 個、すべてアニメーション付き",
    },
    body: {
      en: "A third style beside pixel and line. Agents can find and fetch them through the MCP server.",
      "zh-TW": "點陣與線條之外的第三種風格，agent 可以透過 MCP 伺服器搜尋與取用。",
      "zh-CN": "点阵与线条之外的第三种风格，agent 可以通过 MCP 服务器搜索与取用。",
      ja: "ピクセルと線に続く 3 つ目のスタイル。エージェントは MCP サーバーから検索して取得できます。",
    },
  },
  {
    date: "2026-11-20",
    kind: "new",
    tier: "free",
    blocks: ["command-palette", "notification-bell", "logo-marquee", "live-bento", "link-preview-card", "social-links", "chapter-seekbar"],
    title: {
      en: "Seven blocks back, redone in the craft style",
      "zh-TW": "七個區塊以質感風格重做回歸",
      "zh-CN": "七个区块以质感风格重做回归",
      ja: "7 つのブロックがクラフトスタイルで復活",
    },
  },
  {
    date: "2026-11-20",
    kind: "improved",
    tier: "free",
    blocks: ["phone-frame", "browser-frame", "card-effects", "floating-field", "loading-effects", "morph-menu", "ribbon-carousel", "sliding-tabs", "testimonial-marquee"],
    title: {
      en: "The best ideas of eleven retired blocks, folded into existing ones",
      "zh-TW": "十一個退役區塊的好點子，併進現有區塊",
      "zh-CN": "十一个退役区块的好点子，并入现有区块",
      ja: "引退した 11 ブロックの良いアイデアを既存ブロックに統合",
    },
    body: {
      en: "Phone Frame now has real iPhone proportions, and demos use studio product photos instead of line art.",
      "zh-TW": "手機框改成真實 iPhone 比例，示範改用棚拍商品照，不再是線稿。",
      "zh-CN": "手机框改成真实 iPhone 比例，演示改用棚拍商品照，不再是线稿。",
      ja: "フォンフレームは実際の iPhone の比率に。デモは線画ではなくスタジオ撮影の商品写真になりました。",
    },
  },
  {
    date: "2026-11-19",
    kind: "improved",
    tier: "free",
    blocks: [
      "add-to-cart-button",
      "coupon-wallet",
      "order-history",
      "product-media",
      "star-rating",
      "toast-stack",
      "variant-picker",
      "otp-input",
      "dialog-sheet",
      "side-panel",
      "tier-progress",
      "stamp",
      "avatar-stack",
      "hover-card",
      "lightbox",
      "range-slider",
      "quantity-stepper",
      "pagination",
      "skeleton-set",
      "sliding-tabs",
      "store-header",
      "terms-consent",
      "tiny-chart",
      "typewriter",
    ],
    title: {
      en: "Craft redo of the core free blocks",
      "zh-TW": "核心免費區塊全面質感重做",
      "zh-CN": "核心免费区块全面质感重做",
      ja: "コア無料ブロックをクラフトスタイルで作り直し",
    },
    body: {
      en: "Paper textures, perforations and stamps are gone. Presses have weight, corners are concentric, and Stamp is now Result mark.",
      "zh-TW": "拿掉紙紋、齒孔與印章。按壓有重量，圓角同心，Stamp 改名為結果標記。",
      "zh-CN": "去掉纸纹、齿孔与印章。按压有重量，圆角同心，Stamp 改名为结果标记。",
      ja: "紙の質感、ミシン目、スタンプをなくしました。押した感触に重さがあり、角は同心円に。Stamp は結果マークになりました。",
    },
  },
];

// 測試直接載入網站的 lib 與 route：別名與副檔名交給 scripts/ts-resolve.mjs，next/server 換成測試替身。
// 用法：在測試檔最前面 import "./support/resolve.mjs"，之後用 await import() 載入。
import { registerHooks } from "node:module";

import "../../scripts/ts-resolve.mjs";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") return { url: new URL("./next-server.ts", import.meta.url).href, shortCircuit: true };
    return next(specifier, context);
  },
});

// 讓 node 直接載入 lib/*.ts：補上 "@/..." 別名與省略的副檔名（Node 22.18 以上會自己去掉型別）。
// 用法：最前面 import "./ts-resolve.mjs"，之後用 await import() 載入。
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isFile = (file) => existsSync(file) && statSync(file).isFile();

registerHooks({
  resolve(specifier, context, next) {
    const inApp = context.parentURL?.startsWith("file:") && !context.parentURL.includes("/node_modules/");
    let base = null;
    if (inApp && specifier.startsWith("@/")) base = path.join(root, specifier.slice(2));
    else if (inApp && /^\.\.?\//.test(specifier)) base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    if (base) {
      for (const file of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (isFile(file)) return next(pathToFileURL(file).href, context);
      }
    }
    return next(specifier, context);
  },
});

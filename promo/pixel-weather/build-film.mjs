// Bundle film.jsx and its Tailwind classes into one local page for the recorder: node promo/pixel-weather/build-film.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const here = import.meta.dirname, web = path.resolve(here, "../../apps/web"), out = path.join(web, "check-out/pixel-weather-film");
const req = createRequire(path.join(web, "package.json")), pro = path.join(web, "registry/pro/pixel-weather");
fs.mkdirSync(out, { recursive: true });
await req("esbuild").build({
  entryPoints: [path.join(here, "film.jsx")], bundle: true, outfile: path.join(out, "film.js"), jsx: "automatic", minify: true, logLevel: "error",
  define: { "process.env.NODE_ENV": '"production"' }, nodePaths: [path.join(web, "node_modules"), path.resolve(web, "../../node_modules")], alias: { "@": web },
});
const css = await req("@tailwindcss/node").compile('@import "tailwindcss";', { base: web, onDependency() {} });
const words = ["pixel-weather.tsx", "demo.tsx"].map((f) => fs.readFileSync(path.join(pro, f), "utf8")).join("\n").split(/[\s"'`{}]+/);
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><meta charset="utf-8"><style>${css.build(words)}body{margin:0;width:1400px;height:900px;overflow:hidden;font-family:-apple-system,"PingFang TC",sans-serif}</style><div id="r"></div><script src="film.js"></script>`);
console.log(out);

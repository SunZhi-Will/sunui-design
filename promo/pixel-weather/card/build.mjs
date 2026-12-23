// Run from apps/web: node ../../promo/pixel-weather/card/build.mjs ../../promo/pixel-weather/card/card.jsx <Geist latin .woff2 from .next*/static/media>
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const web = process.cwd(), out = path.join(web, "check-out/pixel-weather-card"), req = createRequire(path.join(web, "package.json")), pro = path.join(web, "registry/pro/pixel-weather");
await req("esbuild").build({ entryPoints: [process.argv[2]], bundle: true, outfile: path.join(out, "card.js"), jsx: "automatic", minify: true, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' }, nodePaths: [path.join(web, "node_modules"), path.resolve(web, "../../node_modules")], alias: { "@": web } });
const css = await req("@tailwindcss/node").compile(fs.readFileSync("app/globals.css", "utf8"), { base: path.join(web, "app"), onDependency() {} });
const words = ["pixel-weather.tsx", "demo.tsx"].map((f) => fs.readFileSync(path.join(pro, f), "utf8")).concat(fs.readFileSync(process.argv[2], "utf8")).join("\n").split(/[\s"'`{}]+/);
fs.copyFileSync(process.argv[3], path.join(out, "geist.woff2"));
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><style>@font-face{font-family:Geist;src:url(geist.woff2);font-weight:100 900}${css.build(words)}body{--font-geist-sans:Geist;margin:0}</style><div id="r"></div><script src="card.js"></script></html>`);

// Loaded with `node -r` before the Next standalone server (see apps/web/Dockerfile).
//
// Google's front end in front of Cloud Run decodes `%40` to `@` but leaves `%5B` and `%5D` as they are.
// A chunk of a parallel route with a dynamic segment, such as
//   /_next/static/chunks/app/(site)/%40modal/(.)blocks/%5Bslug%5D/page-<hash>.js
// therefore arrives half decoded (`@modal/(.)blocks/%5Bslug%5D`). Next 15 looks static files up as the raw
// path, the fully decoded path or the fully encoded path, so a half decoded one matches none of them and
// returns 404. The browser then throws ChunkLoadError and opening a block from the home page crashes.
//
// Fix: for /_next/static/ requests, decode each path segment and encode it again the way Next lists the
// files (encodeURIComponent per segment), so every spelling reaches the same key.
"use strict";

const http = require("node:http");

const PREFIX = "/_next/static/";

function normalize(url) {
  if (typeof url !== "string" || !url.startsWith(PREFIX)) return url;
  const q = url.search(/[?#]/);
  const path = q === -1 ? url : url.slice(0, q);
  const rest = q === -1 ? "" : url.slice(q);
  try {
    const fixed = path
      .split("/")
      .map((seg) => encodeURIComponent(decodeURIComponent(seg)))
      .join("/");
    return fixed + rest;
  } catch {
    return url;
  }
}

const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (event, req, ...args) {
  if (event === "request" && req) req.url = normalize(req.url);
  return emit.call(this, event, req, ...args);
};

module.exports = { normalize };

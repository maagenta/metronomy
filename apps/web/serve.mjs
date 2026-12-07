// Serves dist/ on http://localhost:8000 for trying the app: fetch, the AudioWorklet and OPFS do not
// work from file://. Any static server does the same, if it sends .wasm as application/wasm.
//   node serve.mjs [port]

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");
const port = Number(process.argv[2] ?? 8000);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".wasm": "application/wasm", ".svg": "image/svg+xml", ".ogg": "audio/ogg", ".ttf": "font/ttf", ".otf": "font/otf",
  ".map": "application/json", ".txt": "text/plain; charset=utf-8",
};

http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let file = path.normalize(path.join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(body);
  });
}).listen(port, "127.0.0.1", () => console.log(`Metronomy on http://localhost:${port}`));

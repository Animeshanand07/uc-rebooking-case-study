// Plain Node server for Render (or local): serves the static pages and the /api functions.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(fileURLToPath(import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".csv": "text/csv; charset=utf-8", ".md": "text/plain; charset=utf-8", ".py": "text/plain; charset=utf-8", ".json": "application/json" };
const API = { health: () => import("./api/health.js"), agent: () => import("./api/agent.js"), label: () => import("./api/label.js") };
http.createServer(async (req, res) => {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
  const url = new URL(req.url, "http://x");
  const m = url.pathname.match(/^\/api\/([a-z]+)$/);
  if (m && API[m[1]]) {
    let body = ""; for await (const c of req) { body += c; if (body.length > 1e5) break; }
    try { req.body = body ? JSON.parse(body) : {}; } catch { req.body = {}; }
    return (await API[m[1]]()).default(req, res);
  }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[\/\\])+/, "");
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(root, p);
  if (!file.startsWith(root) || /\/(lib|api|node_modules)\//.test(file) || path.basename(file).startsWith(".")) { res.statusCode = 404; return res.end("Not found"); }
  try { const data = await readFile(file); res.setHeader("content-type", TYPES[path.extname(file)] || "application/octet-stream"); res.end(data); }
  catch { try { const d = await readFile(path.join(file, "index.html")); res.setHeader("content-type", TYPES[".html"]); res.end(d); } catch { res.statusCode = 404; res.end("Not found"); } }
}).listen(process.env.PORT || 3000, () => console.log("listening on " + (process.env.PORT || 3000)));

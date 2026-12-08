import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
export function serve(routes) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://x").pathname;
    const file = routes[path];
    if (!file || !existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

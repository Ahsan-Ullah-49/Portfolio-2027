// Serves the finished site (`out`) on this computer only: http://localhost:4500
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
const base = path.join(import.meta.dirname, "..", "out"),
  port = Number(process.argv[2] ?? 4500);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
};
createServer(async (req, res) => {
  try {
    let file = path.normalize(
      path.join(base, decodeURIComponent(new URL(req.url, "http://localhost").pathname)),
    );
    if (file !== base && !file.startsWith(base + path.sep)) return res.writeHead(403).end();
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    const body = await readFile(path.join(base, "404.html")).catch(() => "Not found");
    res.writeHead(404, { "content-type": types[".html"] }).end(body);
  }
})
  .on("error", (e) =>
    console.log(e.code === "EADDRINUSE" ? `Port ${port} is already open in another window` : e.message),
  )
  .listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));

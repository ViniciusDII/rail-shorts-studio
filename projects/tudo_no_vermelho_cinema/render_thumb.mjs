// Renders projects/tudo_no_vermelho_cinema/web/thumb.html at 1080x1920 -> out/thumb_3d_raw.png
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const PROJ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")));
const ROOT = path.resolve(PROJ, "../..");
const STUDIO_KIT = path.join(ROOT, "studio_kit");
const STUDIO_ASSETS = path.join(ROOT, "studio_assets");
const WEB_DIR = path.join(PROJ, "web");
const OUT_FILE = path.join(PROJ, "out", "thumb_3d_raw.png");
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, "project/node_modules/playwright"));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  let filePath;
  if (urlPath.startsWith("/studio_kit/")) filePath = path.join(STUDIO_KIT, urlPath.slice("/studio_kit/".length));
  else if (urlPath.startsWith("/studio_assets/")) filePath = path.join(STUDIO_ASSETS, urlPath.slice("/studio_assets/".length));
  else filePath = path.join(WEB_DIR, urlPath === "/" ? "thumb.html" : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end("Not found: " + urlPath); return;
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(0, "127.0.0.1", async () => {
  const port = server.address().port;
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => console.error("PAGEERROR:", e));
    page.on("console", (m) => { if (m.type() === "error") console.error("ERR:", m.text()); });
    await page.goto(`http://127.0.0.1:${port}/thumb.html`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForFunction(() => window.__THUMB_READY__ === true, { timeout: 30000 });
    await page.screenshot({ path: OUT_FILE, type: "png", animations: "disabled" });
    console.log("Saved raw 3D cover ->", OUT_FILE);
  } finally {
    await browser.close();
    server.close();
  }
});

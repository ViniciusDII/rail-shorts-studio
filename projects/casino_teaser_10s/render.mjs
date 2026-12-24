// Headless Playwright renderer for casino_teaser_10s (720x1280 @ 30fps, shared Three.js r170 instance)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const PROJ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")));
const ROOT = path.resolve(PROJ, "../..");
const STUDIO_KIT = path.join(ROOT, "studio_kit");
const STUDIO_ASSETS = path.join(ROOT, "studio_assets");
const WEB_DIR = path.join(PROJ, "web");
const THREE_BUILD = path.join(PROJ, "node_modules/three/build");
const THREE_ADDONS = path.join(PROJ, "node_modules/three/examples/jsm");

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, "project/node_modules/playwright"));

const outArg = process.argv[2] || "stills/look";
const rangeArg = process.argv[3] || "0";
const OUT_DIR = path.isAbsolute(outArg) ? outArg : path.join(PROJ, outArg);
fs.mkdirSync(OUT_DIR, { recursive: true });

function parseFrames(spec) {
  const res = [];
  for (const part of spec.split(",")) {
    const s = part.trim();
    if (!s) continue;
    if (s.includes("-")) {
      const [a, b] = s.split("-").map(Number);
      for (let i = a; i <= b; i++) res.push(i);
    } else res.push(Number(s));
  }
  return res;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      let filePath;
      if (urlPath.startsWith("/lib/")) filePath = path.join(THREE_BUILD, urlPath.slice("/lib/".length));
      else if (urlPath.startsWith("/addons/")) filePath = path.join(THREE_ADDONS, urlPath.slice("/addons/".length));
      else if (urlPath.startsWith("/studio_kit/")) filePath = path.join(STUDIO_KIT, urlPath.slice("/studio_kit/".length));
      else if (urlPath.startsWith("/studio_assets/")) filePath = path.join(STUDIO_ASSETS, urlPath.slice("/studio_assets/".length));
      else filePath = path.join(WEB_DIR, urlPath === "/" ? "index.html" : urlPath);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end("Not found: " + urlPath); return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const frames = parseFrames(rangeArg);
  console.log(`Rendering ${frames.length} frame(s) -> ${OUT_DIR}`);
  const { server, port } = await startServer();
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => { errors.push(String(e)); console.error("PAGEERROR:", e); });
    page.on("console", (m) => { if (m.type() === "error") { errors.push(m.text()); console.error("CONSOLE_ERR:", m.text()); } });
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForFunction(() => window.__READY__ === true, { timeout: 30000 });

    const t0 = Date.now();
    let done = 0;
    for (const f of frames) {
      const file = path.join(OUT_DIR, `frame_${String(f).padStart(4, "0")}.png`);
      await page.evaluate((frame) => window.__RENDER_FRAME__(frame), f);
      await page.screenshot({ path: file, type: "png", animations: "disabled" });
      done++;
      if (done === 1 || done % 30 === 0 || done === frames.length) {
        const el = (Date.now() - t0) / 1000;
        console.log(`  [${done}/${frames.length}] frame ${f} (${(el / done).toFixed(2)}s/frame, elapsed ${el.toFixed(1)}s)`);
      }
    }
    if (errors.length > 0) console.warn(`Finished with ${errors.length} browser error(s).`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

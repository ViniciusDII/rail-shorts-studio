// Universal Playwright renderer for style_test_4s (supports both scene2d.html and scene3d.html).
// Usage:
//   node render.mjs scene2d.html stills/look2d "12,52,80,108"
//   node render.mjs scene3d.html frames_3d "0-119"
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")));
const STUDIO_KIT = path.resolve(ROOT, "../../studio_kit");
const require = createRequire(import.meta.url);
const { chromium } = require(path.resolve(ROOT, "../../project/node_modules/playwright"));

const WEB_DIR = path.join(ROOT, "web");
const pageArg = process.argv[2] || "scene2d.html";
const outArg = process.argv[3] || "stills/check";
const rangeArg = process.argv[4] || "0";
const OUT_DIR = path.isAbsolute(outArg) ? outArg : path.join(ROOT, outArg);
fs.mkdirSync(OUT_DIR, { recursive: true });

function parseFrames(spec) {
  const result = [];
  for (const part of spec.split(",")) {
    const s = part.trim();
    if (!s) continue;
    if (s.includes("-")) {
      const [a, b] = s.split("-").map(Number);
      for (let i = a; i <= b; i++) result.push(i);
    } else result.push(Number(s));
  }
  return result;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      let filePath;
      if (urlPath.startsWith("/studio_kit/")) {
        filePath = path.join(STUDIO_KIT, urlPath.slice("/studio_kit/".length));
        if (!filePath.startsWith(STUDIO_KIT) || !fs.existsSync(filePath)) {
          res.writeHead(404); res.end("Kit file not found"); return;
        }
      } else {
        filePath = path.join(WEB_DIR, urlPath === "/" ? pageArg : urlPath);
        if (!filePath.startsWith(WEB_DIR) || !fs.existsSync(filePath)) {
          res.writeHead(404); res.end("Not found"); return;
        }
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const frames = parseFrames(rangeArg);
  console.log(`Rendering ${frames.length} frame(s) [${pageArg}] -> ${OUT_DIR}`);
  const { server, port } = await startServer();
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage",
      "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
    ],
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => { errors.push(String(e)); console.error("PAGEERROR:", e); });
    page.on("console", (m) => { if (m.type() === "error") { errors.push(m.text()); console.error("CONSOLE_ERR:", m.text()); } });
    await page.goto(`http://127.0.0.1:${port}/${pageArg}`, { waitUntil: "domcontentloaded", timeout: 30000 });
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

main().catch((err) => { console.error(err); process.exit(1); });

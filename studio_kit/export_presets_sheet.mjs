// Renders a clean visual inspection sheet of ALL 10 expression presets on 3D heads/torsos:
//   Row 1: Boy (human narrator)
//   Row 2: Bear (tuxedo + mustache)
//   Row 3: Bear (tuxedo + full_beard)
// Output: biblioteca/expressoes/presets_10_expressoes.png
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const STUDIO_KIT = path.join(ROOT, "studio_kit");
const LIB_THREE = path.join(ROOT, "project/web/lib/three.module.js");
const OUT_FILE = path.join(ROOT, "biblioteca/expressoes/presets_10_expressoes.png");
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(ROOT, "project/node_modules/playwright"));

const HTML = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>
  body { margin: 0; background: #221c2a; color: #fff; font-family: Arial, sans-serif; }
  canvas { display: block; }
  .label { position: absolute; font-weight: 800; font-size: 16px; color: #ffe87a; text-shadow: 0 2px 4px #000; }
</style></head>
<body>
<script type="module">
  import { CAST, withOutfit } from "/studio_kit/cast.js";
  import { EXPRESSION_NAMES } from "/studio_kit/expressions.js";
  import { drawFace } from "/studio_kit/face.js";

  const CW = 200, CH = 220;
  const COLS = 5, ROWS = 6; // 2 rows of 5 per character (Boy, Bear mustache, Bear full_beard)
  const W = COLS * CW, H = ROWS * CH + 44;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  document.body.appendChild(c);
  const g = c.getContext("2d");

  g.fillStyle = "#221a28";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffe866";
  g.font = "900 18px Arial Black, Arial";
  g.textAlign = "center";
  g.fillText("10 PRESETS SIMETRICOS — BOY | BEAR BIGODE | BEAR BARBA CHEIA", W / 2, 28);

  const bearMust = {
    ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#e6242d", colors: { shirt: "#22202b" } }),
    beardStyle: "mustache", beardColor: "#3b2316",
  };
  const bearFull = {
    ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#e6242d", colors: { shirt: "#22202b" } }),
    beardStyle: "full_beard", beardColor: "#4a2c1c",
  };

  const CHARS = [
    { name: "BOY", spec: CAST.human, bg: "#3a2944" },
    { name: "BEAR BIGODE", spec: bearMust, bg: "#2c2438" },
    { name: "BEAR BARBA", spec: bearFull, bg: "#282230" },
  ];

  CHARS.forEach((ch, ci) => {
    const spec = ch.spec;
    const col = spec.colors;
    const isHuman = spec.kind === "human";

    EXPRESSION_NAMES.forEach((expr, ei) => {
      const rOff = ci * 2 + Math.floor(ei / 5);
      const cc = ei % 5;
      const ox = cc * CW, oy = 44 + rOff * CH;

      g.fillStyle = ch.bg;
      g.fillRect(ox + 3, oy + 3, CW - 6, CH - 6);
      g.strokeStyle = "#5d486e";
      g.lineWidth = 2;
      g.strokeRect(ox + 3, oy + 3, CW - 6, CH - 6);

      const cx = ox + CW / 2, cy = oy + CH * 0.50;
      const hr = 70;

      // Bear ears
      if (!isHuman) {
        for (const s of [-1, 1]) {
          g.beginPath(); g.arc(cx + s * 52, cy - 52, 22, 0, Math.PI * 2);
          g.fillStyle = col.fur; g.fill(); g.lineWidth = 4; g.strokeStyle = "#2a1e21"; g.stroke();
          g.beginPath(); g.arc(cx + s * 50, cy - 52, 11, 0, Math.PI * 2);
          g.fillStyle = col.earInner; g.fill();
        }
      }

      // Clip to head circle so full_beard wraps naturally!
      g.save();
      g.beginPath();
      g.arc(cx, cy, hr, 0, Math.PI * 2);
      g.fillStyle = isHuman ? col.skin : col.fur;
      g.fill();
      g.clip();

      if (spec.beardStyle === "full_beard") {
        g.fillStyle = spec.beardColor;
        g.strokeStyle = "#2a1e21"; g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - 56, cy + 22);
        g.quadraticCurveTo(cx - 32, cy + 38, cx, cy + 40);
        g.quadraticCurveTo(cx + 32, cy + 38, cx + 56, cy + 22);
        g.lineTo(cx + 76, cy + 80);
        g.lineTo(cx - 76, cy + 80);
        g.closePath();
        g.fill(); g.stroke();
      }

      const fOpts = { expr, phase: 0.35 };
      if (expr === "talking") fOpts.mouthOpen = 0.65;
      drawFace(g, spec, fOpts, cx, cy, 72, 72, { templeTo: 0.98 });

      if (spec.beardStyle === "mustache") {
        const mY = cy + (spec.face.mouthY - 0.115) * 72;
        g.fillStyle = spec.beardColor; g.strokeStyle = "#2a1e21"; g.lineWidth = 2.5;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(cx, mY - 3);
          g.quadraticCurveTo(cx + s * 10, mY - 7, cx + s * 20, mY + 1);
          g.quadraticCurveTo(cx + s * 10, mY + 6, cx, mY + 3);
          g.closePath();
          g.fill(); g.stroke();
        }
      }

      if (isHuman) {
        g.fillStyle = col.hair; g.strokeStyle = "#2a1e21"; g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - 76, cy - 76); g.lineTo(cx + 76, cy - 76);
        g.lineTo(cx + 76, cy - 26);
        for (let i = 0; i <= 10; i++) {
          const x = cx + 62 - (i / 10) * 124;
          const y = i % 2 === 1 ? cy - 20 : cy - 42;
          g.lineTo(x, y);
        }
        g.lineTo(cx - 76, cy - 26);
        g.closePath(); g.fill(); g.stroke();
      }
      g.restore();

      g.beginPath(); g.arc(cx, cy, hr, 0, Math.PI * 2);
      g.lineWidth = 4; g.strokeStyle = "#2a1e21"; g.stroke();

      g.fillStyle = "#fff199";
      g.font = "900 12px Arial Black, Arial";
      g.textAlign = "center";
      g.fillText(ch.name + " • " + expr.toUpperCase(), ox + CW / 2, oy + CH - 12);
    });
  });

  window.__DONE__ = true;
</script>
</body></html>`;

const MIME = { ".js": "application/javascript", ".mjs": "application/javascript", ".html": "text/html" };
const server = http.createServer((req, res) => {
  const u = (req.url || "/").split("?")[0];
  if (u === "/" || u === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(HTML); return;
  }
  let fp;
  if (u.startsWith("/studio_kit/")) fp = path.join(STUDIO_KIT, u.slice("/studio_kit/".length));
  else if (u === "/lib/three.module.js") fp = LIB_THREE;
  if (!fp || !fs.existsSync(fp)) { res.writeHead(404); res.end("404"); return; }
  res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});

server.listen(0, "127.0.0.1", async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1364 } });
    page.on("pageerror", (e) => console.error("PAGEERROR:", e));
    page.on("console", (m) => { if (m.type() === "error") console.error("ERR:", m.text()); });
    await page.goto(`http://127.0.0.1:${port}/index.html`);
    await page.waitForFunction(() => window.__DONE__ === true, { timeout: 20000 });
    await page.screenshot({ path: OUT_FILE, fullPage: true });
    console.log("Saved expression sheet ->", OUT_FILE);
  } finally {
    await browser.close();
    server.close();
  }
});

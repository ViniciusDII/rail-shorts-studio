// Reusable 3D Las Vegas Casino props & painted textures (cel-shaded + ink outlines!)
import * as THREE from "/lib/three.module.js";
import { toonMat, addInkOutline, addCreaseLines, INK_HEX } from "./toon_shader.js";

const INK_CSS = "#161114";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function toTex(canvas, rx = 1, ry = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (rx > 1 || ry > 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  }
  return tex;
}

export const ROULETTE_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function pocketAngle(num) {
  const idx = ROULETTE_ORDER.indexOf(num);
  return (idx + 0.5) * ((Math.PI * 2) / ROULETTE_ORDER.length);
}

export function rouletteWheelTex() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const g = c.getContext("2d");
  const cx = S / 2;
  const cy = S / 2;
  const n = ROULETTE_ORDER.length;
  const step = (Math.PI * 2) / n;

  g.fillStyle = "#7a3620";
  g.fillRect(0, 0, S, S);
  g.beginPath(); g.arc(cx, cy, 488, 0, Math.PI * 2);
  g.fillStyle = "#ecc04d"; g.fill();
  g.lineWidth = 10; g.strokeStyle = INK_CSS; g.stroke();

  g.beginPath(); g.arc(cx, cy, 444, 0, Math.PI * 2);
  g.fillStyle = "#80361e"; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK_CSS; g.stroke();

  for (let i = 0; i < n; i++) {
    const num = ROULETTE_ORDER[i];
    const a0 = i * step;
    const a1 = (i + 1) * step;
    const am = (a0 + a1) * 0.5;
    const isGreen = num === 0;
    const isRed = RED_NUMBERS.has(num);
    const isSeven = num === 7;

    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 404, a0, a1);
    g.closePath();
    g.fillStyle = isGreen ? "#1fa358" : isSeven ? "#ff2934" : isRed ? "#de2832" : "#222029";
    g.fill();
    g.lineWidth = isSeven ? 8 : 4;
    g.strokeStyle = isSeven ? "#fff05c" : "#f0cd70";
    g.stroke();

    g.save();
    g.translate(cx + Math.cos(am) * 348, cy + Math.sin(am) * 348);
    g.rotate(am + Math.PI / 2);
    g.font = isSeven ? "900 46px 'Arial Black', Impact, sans-serif" : "900 30px 'Arial Black', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = isSeven ? 8 : 5;
    g.strokeStyle = INK_CSS;
    g.strokeText(String(num), 0, 0);
    g.fillStyle = isSeven ? "#fff466" : "#ffffff";
    g.fillText(String(num), 0, 0);
    g.restore();

    // Inner pocket recess (r=224..290 out of 512)
    g.beginPath();
    g.arc(cx, cy, 290, a0, a1);
    g.arc(cx, cy, 224, a1, a0, true);
    g.closePath();
    g.fillStyle = isGreen ? "#168244" : isSeven ? "#ff1f2e" : isRed ? "#b81d26" : "#16141b";
    g.fill();
    g.lineWidth = isSeven ? 7 : 3;
    g.strokeStyle = isSeven ? "#fff066" : "#e3c064";
    g.stroke();
  }

  g.beginPath(); g.arc(cx, cy, 220, 0, Math.PI * 2);
  g.fillStyle = "#e0aa36"; g.fill();
  g.lineWidth = 9; g.strokeStyle = INK_CSS; g.stroke();
  g.beginPath(); g.arc(cx, cy, 185, 0, Math.PI * 2);
  g.fillStyle = "#8a3e24"; g.fill();
  g.lineWidth = 8; g.strokeStyle = INK_CSS; g.stroke();
  return toTex(c);
}

export function casinoFeltTex() {
  const W = 1024;
  const H = 640;
  const c = makeCanvas(W, H);
  const g = c.getContext("2d");

  g.fillStyle = "#188f58"; // brighter emerald!
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#ffe27a";
  g.lineWidth = 10;
  g.strokeRect(24, 24, W - 48, H - 48);

  const cols = 12, rows = 3, gx = 96, gy = 68, gw = W - 156, gh = 300;
  const cw = gw / cols, ch = gh / rows;

  g.fillStyle = "#1fb05f";
  g.fillRect(42, gy, 50, gh);
  g.strokeStyle = "#fff8d9"; g.lineWidth = 5; g.strokeRect(42, gy, 50, gh);
  g.fillStyle = "#fff"; g.font = "900 34px 'Arial Black', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("0", 67, gy + gh / 2);

  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      const num = col * 3 + (3 - row);
      const x = gx + col * cw, y = gy + row * ch;
      g.fillStyle = RED_NUMBERS.has(num) ? "#e02832" : "#211f29";
      g.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      g.strokeStyle = "#fff8d9"; g.lineWidth = 4; g.strokeRect(x, y, cw, ch);
      g.fillStyle = "#fff"; g.font = "900 28px 'Arial Black', sans-serif";
      g.fillText(String(num), x + cw / 2, y + ch / 2);
    }
  }

  const by = gy + gh + 28, bh = 188, boxW = gw / 3;
  g.strokeStyle = "#fff8d9"; g.lineWidth = 6;
  g.strokeRect(gx, by, boxW - 10, bh);
  g.fillStyle = "#fff8d9"; g.font = "900 40px 'Arial Black', sans-serif";
  g.fillText("EVEN", gx + (boxW - 10) / 2, by + bh / 2);

  const rx = gx + boxW, dcx = rx + (boxW - 10) / 2, dcy = by + bh / 2;
  g.fillStyle = "rgba(255, 42, 54, 0.35)"; g.fillRect(rx, by, boxW - 10, bh);
  g.strokeStyle = "#ffec75"; g.lineWidth = 8; g.strokeRect(rx, by, boxW - 10, bh);
  g.beginPath(); g.moveTo(dcx, by + 18); g.lineTo(rx + boxW - 28, dcy);
  g.lineTo(dcx, by + bh - 18); g.lineTo(rx + 18, dcy); g.closePath();
  g.fillStyle = "#f22732"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK_CSS; g.stroke();
  g.fillStyle = "#fff66b"; g.font = "900 48px 'Arial Black', sans-serif";
  g.strokeText("RED", dcx, dcy); g.fillText("RED", dcx, dcy);

  const bx = gx + boxW * 2, bcx = bx + (boxW - 10) / 2;
  g.fillStyle = "rgba(24, 22, 30, 0.45)"; g.fillRect(bx, by, boxW - 10, bh);
  g.strokeStyle = "#fff8d9"; g.lineWidth = 6; g.strokeRect(bx, by, boxW - 10, bh);
  g.beginPath(); g.moveTo(bcx, by + 22); g.lineTo(bx + boxW - 30, dcy);
  g.lineTo(bcx, by + bh - 22); g.lineTo(bx + 20, dcy); g.closePath();
  g.fillStyle = "#1b1922"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#f5d87a"; g.stroke();
  g.fillStyle = "#fff"; g.font = "900 32px 'Arial Black', sans-serif";
  g.fillText("BLACK", bcx, dcy);

  return toTex(c);
}

// Brighter, richer warm-cream + royal-burgundy art-deco casino wall!
export function casinoWallTex(rx = 5, ry = 1) {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");
  g.fillStyle = "#7d233a";
  g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = x % 128 === 0 ? "#8f2a44" : "#6b1c30";
    g.fillRect(x, 0, 64, 512);
  }
  g.strokeStyle = "rgba(255, 214, 102, 0.42)";
  g.lineWidth = 5;
  for (let y = 32; y < 380; y += 96) {
    for (let x = 32; x < 512; x += 96) {
      g.beginPath();
      g.moveTo(x, y - 22); g.lineTo(x + 22, y); g.lineTo(x, y + 22); g.lineTo(x - 22, y);
      g.closePath(); g.stroke();
    }
  }
  // Warm cream/wood wainscoting
  g.fillStyle = "#f2dbb0";
  g.fillRect(0, 384, 512, 128);
  g.fillStyle = "#c98f2c";
  g.fillRect(0, 376, 512, 12);
  g.fillStyle = INK_CSS;
  g.fillRect(0, 372, 512, 4);
  g.fillRect(0, 388, 512, 4);
  return toTex(c, rx, ry);
}

export function casinoCarpetTex(rx = 6, ry = 6) {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");
  g.fillStyle = "#911c2e";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#f0be4a";
  g.lineWidth = 8;
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      g.beginPath(); g.arc(x + 64, y + 64, 42, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#b0263b";
      g.beginPath(); g.moveTo(x + 64, y + 18); g.lineTo(x + 110, y + 64);
      g.lineTo(x + 64, y + 110); g.lineTo(x + 18, y + 64); g.closePath();
      g.fill(); g.stroke();
    }
  }
  return toTex(c, rx, ry);
}

export function neonSignTex(title, subtitle, borderColor = "#ff4558", bgColor = "#241022") {
  const W = 768, H = 256;
  const c = makeCanvas(W, H);
  const g = c.getContext("2d");
  g.fillStyle = bgColor;
  g.beginPath(); g.roundRect(12, 12, W - 24, H - 24, 34); g.fill();
  g.lineWidth = 14; g.strokeStyle = INK_CSS; g.stroke();
  g.lineWidth = 10; g.strokeStyle = borderColor;
  g.beginPath(); g.roundRect(26, 26, W - 52, H - 52, 24); g.stroke();

  for (let x = 58; x <= W - 58; x += 56) {
    for (const y of [42, H - 42]) {
      g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2);
      g.fillStyle = "#fff59e"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK_CSS; g.stroke();
    }
  }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 72px 'Arial Black', Impact, sans-serif";
  g.lineWidth = 11; g.strokeStyle = INK_CSS;
  g.strokeText(title, W / 2, subtitle ? 104 : H / 2, W - 110);
  g.fillStyle = "#ffed66"; g.fillText(title, W / 2, subtitle ? 104 : H / 2, W - 110);
  if (subtitle) {
    g.font = "900 44px 'Arial Black', Impact, sans-serif";
    g.lineWidth = 8; g.strokeStyle = INK_CSS;
    g.strokeText(subtitle, W / 2, 174, W - 110);
    g.fillStyle = "#ff6b7a"; g.fillText(subtitle, W / 2, 174, W - 110);
  }
  return toTex(c);
}

export function chipTex(color = "#f02b36", stripe = "#ffffff") {
  const S = 256, c = makeCanvas(S, S), g = c.getContext("2d");
  g.fillStyle = color; g.fillRect(0, 0, S, S);
  g.fillStyle = stripe;
  for (let i = 0; i < 8; i++) {
    g.save(); g.translate(S / 2, S / 2); g.rotate((i / 8) * Math.PI * 2);
    g.fillRect(-16, -124, 32, 34); g.restore();
  }
  g.beginPath(); g.arc(S / 2, S / 2, 86, 0, Math.PI * 2);
  g.strokeStyle = stripe; g.lineWidth = 10; g.stroke();
  g.beginPath(); g.arc(S / 2, S / 2, 122, 0, Math.PI * 2);
  g.strokeStyle = INK_CSS; g.lineWidth = 10; g.stroke();
  return toTex(c);
}

// Reusable 3D leather briefcase overflowing with cash & bold "$135K" plate!
export function createBriefcase3D() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.50, 0.24), toonMat({ color: 0x8a4424 }));
  body.castShadow = true;
  addInkOutline(body, 1.055);
  addCreaseLines(body, 40);
  g.add(body);

  // Brass handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16, Math.PI), toonMat({ color: 0xf2c144 }));
  handle.position.set(0, 0.25, 0);
  addInkOutline(handle, 1.18);
  g.add(handle);

  // Brass latches
  for (const lx of [-0.22, 0.22]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.27), toonMat({ color: 0xf7cf52 }));
    latch.position.set(lx, 0.21, 0);
    addInkOutline(latch, 1.12);
    g.add(latch);
  }

  // Overflowing crisp green dollar bills peeking out top
  for (let i = -2; i <= 2; i++) {
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.16, 0.035), toonMat({ color: 0x57d96c }));
    bill.position.set(i * 0.11, 0.29 + (i % 2) * 0.03, (i % 2 - 0.5) * 0.04);
    bill.rotation.z = i * 0.12;
    addInkOutline(bill, 1.12);
    g.add(bill);
  }

  // Crisp "$135K" front plate texture
  const pc = makeCanvas(512, 160);
  const pg = pc.getContext("2d");
  pg.fillStyle = "#5c2912"; pg.fillRect(0, 0, 512, 160);
  pg.strokeStyle = "#ffe45e"; pg.lineWidth = 10; pg.strokeRect(10, 10, 492, 140);
  pg.font = "900 104px 'Arial Black', Impact, sans-serif";
  pg.textAlign = "center"; pg.textBaseline = "middle";
  pg.lineWidth = 12; pg.strokeStyle = INK_CSS;
  pg.strokeText("$135K", 256, 84);
  pg.fillStyle = "#fff066"; pg.fillText("$135K", 256, 84);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.18),
    new THREE.MeshBasicMaterial({ map: toTex(pc) })
  );
  plate.position.set(0, -0.02, 0.126);
  g.add(plate);

  return g;
}

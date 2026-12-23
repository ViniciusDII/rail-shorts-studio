// Hand-painted procedural canvas textures for Devil's Canyon railroad world.
import * as THREE from "three";

const rng = (seed) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};

const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

const cache = new Map();
export const ctex = (key, w, h, draw, repeatX = 1, repeatY = 1) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d"), rng(key.length * 131 + key.charCodeAt(0) * 17));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  const c = t.clone();
  c.repeat.set(repeatX, repeatY);
  c.needsUpdate = true;
  return c;
};

// Vibrant orange/red striped sandstone canyon cliff (matches reference video)
export const canyonCliff = (rx = 1, ry = 1) => ctex("canyonCliff", 512, 512, (g, r) => {
  const bands = [
    "#d95526", "#ef7a2c", "#b83623", "#f4a138", "#cb4426",
    "#e86a27", "#9d2d25", "#f6b04b", "#d85024", "#b13726",
  ];
  let y = 0;
  let bi = 0;
  while (y < 512) {
    const h = 18 + Math.floor(r() * 34);
    g.fillStyle = bands[bi % bands.length];
    g.fillRect(0, y, 512, h + 2);
    // wavy sediment line
    g.strokeStyle = "rgba(42,16,18,0.45)";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const wy = y + Math.sin(x * 0.03 + bi * 1.4) * 3;
      if (x === 0) g.moveTo(x, wy);
      else g.lineTo(x, wy);
    }
    g.stroke();
    // highlight lip
    g.fillStyle = "rgba(255,220,145,0.22)";
    g.fillRect(0, y + 3, 512, 4);
    // vertical cliff cracks
    for (let k = 0; k < 6; k++) {
      const cx = r() * 512;
      g.strokeStyle = "rgba(48,16,18,0.38)";
      g.lineWidth = 2 + r() * 2;
      g.beginPath();
      g.moveTo(cx, y);
      g.lineTo(cx + (r() - 0.5) * 14, y + h);
      g.stroke();
    }
    y += h;
    bi++;
  }
}, rx, ry);

// Warm canyon gravel / ballast bed with hand-drawn pebbles
export const ballast = (rx = 1, ry = 1) => ctex("ballast", 512, 512, (g, r) => {
  g.fillStyle = "#b87446";
  g.fillRect(0, 0, 512, 512);
  const cols = ["#c9a88e", "#9e8677", "#d9c2ae", "#87766e", "#b59680", "#e3cfb8", "#a46a49"];
  for (let i = 0; i < 620; i++) {
    const cx = r() * 512, cy = r() * 512;
    const radX = 6 + r() * 14, radY = 5 + r() * 10;
    const ang = r() * Math.PI;
    g.fillStyle = pick(r, cols);
    g.strokeStyle = "rgba(38,24,26,0.72)";
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(cx, cy, radX, radY, ang, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // small sunlit catchlight on pebble
    g.fillStyle = "rgba(255,245,228,0.3)";
    g.beginPath();
    g.ellipse(cx - radX * 0.25, cy - radY * 0.25, radX * 0.35, radY * 0.25, ang, 0, Math.PI * 2);
    g.fill();
  }
}, rx, ry);

// Railroad wooden sleeper / tie texture
export const woodTie = (rx = 1, ry = 1) => ctex("woodTie", 256, 256, (g, r) => {
  g.fillStyle = "#6e4e39";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    const y = r() * 256;
    g.strokeStyle = pick(r, ["rgba(42,24,18,0.45)", "rgba(150,110,78,0.3)"]);
    g.lineWidth = 2 + r() * 3;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(80, y + (r() - 0.5) * 10, 170, y + (r() - 0.5) * 10, 256, y);
    g.stroke();
  }
  g.strokeStyle = "rgba(28,16,14,0.8)";
  g.lineWidth = 6;
  g.strokeRect(3, 3, 250, 250);
}, rx, ry);

// Painted desert floor / mesa top
export const mesaSand = (rx = 1, ry = 1) => ctex("mesaSand", 512, 512, (g, r) => {
  g.fillStyle = "#e07b38";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 55; i++) {
    g.fillStyle = pick(r, ["rgba(244,160,72,0.35)", "rgba(180,68,36,0.28)"]);
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, 30 + r() * 65, 14 + r() * 30, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 180; i++) {
    const x = r() * 512, y = r() * 512;
    g.fillStyle = pick(r, ["#9e4429", "#c65d2d", "#f1b567"]);
    g.beginPath();
    g.arc(x, y, 2 + r() * 4, 0, Math.PI * 2);
    g.fill();
  }
}, rx, ry);

// Painted sign banner texture (no mirror issues)
export const signTexture = (line1, line2, bg = "#f6ebd4", border = "#241726", accent = "#c93b2b") =>
  ctex("sign_" + line1 + line2, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = border;
    g.lineWidth = 14;
    g.strokeRect(10, 10, 492, 236);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(26, 26, 460, 204);
    g.fillStyle = accent;
    g.font = "900 42px 'Arial Black', Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(line1, 256, 98, 440);
    g.fillStyle = border;
    g.font = "900 32px 'Arial Black', Impact, sans-serif";
    g.fillText(line2, 256, 168, 440);
  });

// 2-step toon gradient map for MeshToonMaterial
export const toonGradient = () => {
  const data = new Uint8Array([
    130, 130, 130, 255,
    205, 205, 205, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
};

// Painted cartoon cloud card
export const cloudTexture = (seed = 1) => ctex("cloud_" + seed, 512, 256, (g, r) => {
  g.clearRect(0, 0, 512, 256);
  const puffs = [
    [130, 150, 62], [205, 118, 82], [295, 115, 76], [370, 148, 58], [248, 158, 72],
  ];
  // soft cool underside
  g.fillStyle = "#c9d9f6";
  for (const [x, y, rad] of puffs) {
    g.beginPath();
    g.arc(x, y + 12, rad, 0, Math.PI * 2);
    g.fill();
  }
  // crisp sunlit body
  g.fillStyle = "#fffcf6";
  for (const [x, y, rad] of puffs) {
    g.beginPath();
    g.arc(x + (r() - 0.5) * 6, y, rad * 0.94, 0, Math.PI * 2);
    g.fill();
  }
  // flatten bottom
  g.clearRect(0, 198, 512, 58);
});

// Cartoon smoke / explosion puff sprite
export const puffTexture = (kind = "white") => ctex("puff_" + kind, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const colors = kind === "fire"
    ? { outer: "#241726", main: "#ff7b24", core: "#ffe46b" }
    : kind === "dark"
      ? { outer: "#1b141a", main: "#4a434c", core: "#736a74" }
      : { outer: "#241726", main: "#fbfaf7", core: "#ffffff" };
  const blobs = [[128, 132, 74], [86, 116, 48], [168, 116, 48], [116, 86, 44], [148, 88, 42]];
  g.fillStyle = colors.outer;
  for (const [x, y, r] of blobs) {
    g.beginPath(); g.arc(x, y, r + 9, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = colors.main;
  for (const [x, y, r] of blobs) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = colors.core;
  g.beginPath(); g.arc(118, 108, 42, 0, Math.PI * 2); g.fill();
});

// Sky gradient dome texture (deep vibrant blue top -> soft warm horizon)
export const skyTexture = () => ctex("skyDome", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0.0, "#1c63c9");
  gr.addColorStop(0.35, "#3a8ee8");
  gr.addColorStop(0.55, "#87bff5");
  gr.addColorStop(0.68, "#d4e6fa");
  gr.addColorStop(0.80, "#21469c");
  gr.addColorStop(1.0, "#102161");
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);
});

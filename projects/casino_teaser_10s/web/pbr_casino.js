// High-detail procedural PBR textures & rich Las Vegas casino props
// Combining sen-yapardin's painted-detail realism + real roughness/bump/metalness/IBL + emissive bloom!
import * as THREE from "three";

let _seed = 1353;
const rnd = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function toTex(c, srgb = true, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

export function mahoganyPBR(rx = 1, ry = 1) {
  const c = makeCanvas(512, 512), g = c.getContext("2d");
  const bc = makeCanvas(512, 512), bg = bc.getContext("2d");
  g.fillStyle = "#4d1f14"; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = "#808080"; bg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const y = rnd() * 512;
    const h = 1 + rnd() * 4;
    const shade = rnd() > 0.5 ? "rgba(115,48,26,0.38)" : "rgba(38,14,10,0.42)";
    g.strokeStyle = shade; g.lineWidth = h;
    g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(170, y + (rnd() - 0.5) * 18, 340, y + (rnd() - 0.5) * 18, 512, y);
    g.stroke();

    bg.strokeStyle = rnd() > 0.5 ? "rgba(210,210,210,0.3)" : "rgba(60,60,60,0.3)";
    bg.lineWidth = h; bg.beginPath(); bg.moveTo(0, y);
    bg.bezierCurveTo(170, y + (rnd() - 0.5) * 14, 340, y + (rnd() - 0.5) * 14, 512, y);
    bg.stroke();
  }
  return new THREE.MeshPhysicalMaterial({
    map: toTex(c, true, rx, ry),
    bumpMap: toTex(bc, false, rx, ry),
    bumpScale: 0.012,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });
}

export function brassMat(rough = 0.22) {
  const c = makeCanvas(256, 256), g = c.getContext("2d");
  g.fillStyle = "#e8bc4f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(255,242,190,0.18)" : "rgba(130,85,20,0.14)";
    g.fillRect(0, rnd() * 256, 256, 1 + rnd() * 2);
  }
  return new THREE.MeshStandardMaterial({
    map: toTex(c, true, 1, 1),
    roughness: rough,
    metalness: 0.88,
  });
}

export function chromeMat() {
  return new THREE.MeshStandardMaterial({ color: 0xeaf0f6, metalness: 0.94, roughness: 0.14 });
}

export function marbleFloorPBR(rx = 6, ry = 6) {
  const c = makeCanvas(512, 512), g = c.getContext("2d");
  const rc = makeCanvas(512, 512), rg = rc.getContext("2d");
  const bc = makeCanvas(512, 512), bg = bc.getContext("2d");

  const n = 4, s = 512 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const dark = (i + j) % 2 === 0;
      g.fillStyle = dark ? "#2a121f" : "#61172a";
      g.fillRect(i * s, j * s, s, s);
      // Marble veins
      for (let v = 0; v < 5; v++) {
        g.strokeStyle = dark ? "rgba(190,145,125,0.18)" : "rgba(255,212,155,0.22)";
        g.lineWidth = 1.5 + rnd() * 2.5;
        g.beginPath();
        g.moveTo(i * s + rnd() * s, j * s);
        g.bezierCurveTo(i * s + rnd() * s, j * s + s * 0.35, i * s + rnd() * s, j * s + s * 0.7, i * s + rnd() * s, j * s + s);
        g.stroke();
      }
      // Gold inlaid diamond medallion inside crimson tiles
      if (!dark) {
        const cx = i * s + s / 2, cy = j * s + s / 2;
        g.strokeStyle = "#e2b246"; g.lineWidth = 5;
        g.beginPath(); g.moveTo(cx, cy - 38); g.lineTo(cx + 38, cy); g.lineTo(cx, cy + 38); g.lineTo(cx - 38, cy); g.closePath(); g.stroke();
        g.strokeStyle = "rgba(255,232,140,0.45)"; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.stroke();
      }
      // Subtle mortar line
      g.strokeStyle = "#160a10"; g.lineWidth = 4; g.strokeRect(i * s, j * s, s, s);
      rg.fillStyle = dark ? "#282828" : "#3a3a3a"; rg.fillRect(i * s, j * s, s, s);
      rg.strokeStyle = "#aaaaaa"; rg.lineWidth = 4; rg.strokeRect(i * s, j * s, s, s);
      bg.fillStyle = "#b0b0b0"; bg.fillRect(i * s, j * s, s, s);
      bg.strokeStyle = "#303030"; bg.lineWidth = 4; bg.strokeRect(i * s, j * s, s, s);
    }
  }
  return new THREE.MeshStandardMaterial({
    map: toTex(c, true, rx, ry),
    roughnessMap: toTex(rc, false, rx, ry),
    bumpMap: toTex(bc, false, rx, ry),
    bumpScale: 0.008,
    roughness: 0.34,
    metalness: 0.14,
  });
}

export function casinoWallPBR(rx = 4, ry = 1) {
  const c = makeCanvas(512, 512), g = c.getContext("2d");
  const bc = makeCanvas(512, 512), bg = bc.getContext("2d");
  g.fillStyle = "#4d1326"; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = "#808080"; bg.fillRect(0, 0, 512, 512);

  // Plush damask stripes
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = x % 128 === 0 ? "#5f1930" : "#3d0e1f";
    g.fillRect(x, 0, 64, 370);
    bg.fillStyle = x % 128 === 0 ? "#9e9e9e" : "#6a6a6a";
    bg.fillRect(x, 0, 64, 370);
  }
  // Gold art-deco diamond motifs
  g.strokeStyle = "rgba(235, 186, 78, 0.50)"; g.lineWidth = 4;
  for (let y = 40; y < 340; y += 92) {
    for (let x = 32; x < 512; x += 92) {
      g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 22, y); g.lineTo(x, y + 22); g.lineTo(x - 22, y); g.closePath(); g.stroke();
      bg.strokeStyle = "#d0d0d0"; bg.lineWidth = 4;
      bg.beginPath(); bg.moveTo(x, y - 22); bg.lineTo(x + 22, y); bg.lineTo(x, y + 22); bg.lineTo(x - 22, y); bg.closePath(); bg.stroke();
    }
  }
  // Dark carved mahogany wainscoting
  g.fillStyle = "#36140f"; g.fillRect(0, 372, 512, 140);
  g.fillStyle = "#c99630"; g.fillRect(0, 366, 512, 10);
  for (let x = 14; x < 500; x += 124) {
    g.strokeStyle = "#5d261a"; g.lineWidth = 6;
    g.strokeRect(x, 392, 104, 98);
    g.strokeStyle = "rgba(232,188,79,0.35)"; g.lineWidth = 2;
    g.strokeRect(x + 8, 400, 88, 82);
  }
  return new THREE.MeshStandardMaterial({
    map: toTex(c, true, rx, ry),
    bumpMap: toTex(bc, false, rx, ry),
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.08,
  });
}

export function emeraldFeltPBR(baseTex) {
  const bc = makeCanvas(512, 512), bg = bc.getContext("2d");
  const img = bg.createImageData(512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.floor(rnd() * 80);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  bg.putImageData(img, 0, 0);
  return new THREE.MeshStandardMaterial({
    map: baseTex,
    bumpMap: toTex(bc, false, 6, 4),
    bumpScale: 0.008,
    roughness: 0.90,
    metalness: 0.0,
  });
}

export function leatherPBR() {
  const c = makeCanvas(256, 256), g = c.getContext("2d");
  g.fillStyle = "#1c1316"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 450; i++) {
    g.fillStyle = rnd() > 0.5 ? "rgba(55,36,42,0.45)" : "rgba(10,6,8,0.4)";
    g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 2 + rnd() * 4, 0, Math.PI * 2); g.fill();
  }
  return new THREE.MeshPhysicalMaterial({
    map: toTex(c, true, 4, 1),
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.25,
  });
}

export function glowSignMat(title, sub, borderHex, bgHex, gain = 1.15) {
  const W = 768, H = 256;
  const c = makeCanvas(W, H), g = c.getContext("2d");
  g.fillStyle = bgHex;
  g.beginPath(); g.roundRect(10, 10, W - 20, H - 20, 32); g.fill();
  g.lineWidth = 10; g.strokeStyle = borderHex;
  g.beginPath(); g.roundRect(22, 22, W - 44, H - 44, 24); g.stroke();
  for (let x = 58; x <= W - 58; x += 54) {
    for (const y of [40, H - 40]) {
      g.beginPath(); g.arc(x, y, 7.5, 0, Math.PI * 2);
      g.fillStyle = "#fff4a8"; g.fill();
    }
  }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 72px 'Arial Black', Impact, sans-serif";
  g.fillStyle = "#ffed6e"; g.fillText(title, W / 2, sub ? 104 : H / 2, W - 96);
  if (sub) {
    g.font = "900 42px 'Arial Black', Impact, sans-serif";
    g.fillStyle = borderHex; g.fillText(sub, W / 2, 174, W - 96);
  }
  const m = new THREE.MeshBasicMaterial({ map: toTex(c, true, 1, 1), toneMapped: false });
  m.color.multiplyScalar(gain);
  return m;
}

export function slotScreenTex(sym1 = "7", sym2 = "7", sym3 = "7", color = "#ff3c58") {
  const c = makeCanvas(256, 160), g = c.getContext("2d");
  g.fillStyle = "#160e1e"; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = "#ffd654"; g.lineWidth = 8; g.strokeRect(4, 4, 248, 152);
  for (let i = 0; i < 3; i++) {
    const x = 18 + i * 76;
    g.fillStyle = "#fff6e0"; g.fillRect(x, 22, 68, 116);
    g.strokeStyle = "#3a2220"; g.lineWidth = 4; g.strokeRect(x, 22, 68, 116);
    g.font = "900 72px 'Arial Black', sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = color; g.fillText([sym1, sym2, sym3][i], x + 34, 82);
  }
  const m = new THREE.MeshBasicMaterial({ map: toTex(c, true, 1, 1), toneMapped: false });
  m.color.multiplyScalar(1.25);
  return m;
}

export function createSlotMachine(mahog, brass, chrome, accent = "#ff3858", syms = ["7", "7", "7"]) {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.85), mahog);
  base.position.y = 0.575; base.castShadow = true; base.receiveShadow = true;
  grp.add(base);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.18, 0.68), mahog);
  upper.position.set(0, 1.72, -0.06); upper.castShadow = true; grp.add(upper);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.76), brass);
  trim.position.set(0, 1.15, -0.02); grp.add(trim);
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.76), brass);
  topTrim.position.set(0, 2.34, -0.04); grp.add(topTrim);

  // Glowing reel screen
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.48), slotScreenTex(syms[0], syms[1], syms[2], accent));
  screen.position.set(0, 1.72, 0.29); grp.add(screen);

  // Glowing topper dome
  const topperMat = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false });
  topperMat.color.multiplyScalar(1.3);
  const topper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.28, 16), topperMat);
  topper.position.set(0, 2.54, -0.04); grp.add(topper);

  // Chrome pull lever
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 10), chrome);
  arm.position.set(0.55, 1.62, 0.04); arm.rotation.x = 0.22; grp.add(arm);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), new THREE.MeshStandardMaterial({ color: accent, roughness: 0.2, metalness: 0.3 }));
  knob.position.set(0.55, 1.95, 0.11); grp.add(knob);

  // Coin tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.26), chrome);
  tray.position.set(0, 0.96, 0.48); grp.add(tray);

  return grp;
}

export function createBarStool(brass, velvetColor = 0xb5182f) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 18), brass);
  base.position.y = 0.04; base.castShadow = true; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 12), brass);
  pole.position.y = 0.50; pole.castShadow = true; g.add(pole);
  const foot = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 20), brass);
  foot.rotation.x = Math.PI / 2; foot.position.y = 0.34; g.add(foot);
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.26, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: velvetColor, roughness: 0.85, metalness: 0.04 })
  );
  cushion.position.y = 0.98; cushion.castShadow = true; g.add(cushion);
  return g;
}

export function createWhiskeyGlass() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.062, 0.16, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xfff5e0, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.0, clearcoat: 1.0 })
  );
  glass.position.y = 0.08; g.add(glass);
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.054, 0.085, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xc96214, transparent: true, opacity: 0.85, roughness: 0.12 })
  );
  liquid.position.y = 0.052; g.add(liquid);
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.045, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.72, roughness: 0.1 })
  );
  ice.position.set(0.01, 0.08, 0); ice.rotation.set(0.3, 0.4, 0.2); g.add(ice);
  return g;
}

export function createVelvetStanchion(brass, pA, pB) {
  const g = new THREE.Group();
  for (const p of [pA, pB]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16), brass);
    b.position.set(p[0], 0.03, p[2]); g.add(b);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 10), brass);
    pole.position.set(p[0], 0.55, p[2]); pole.castShadow = true; g.add(pole);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), brass);
    ball.position.set(p[0], 1.10, p[2]); g.add(ball);
  }
  const mid = [(pA[0] + pB[0]) / 2, 0.72, (pA[2] + pB[2]) / 2];
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(pA[0], 0.96, pA[2]),
      new THREE.Vector3(mid[0], mid[1], mid[2]),
      new THREE.Vector3(pB[0], 0.96, pB[2])
    ), 16, 0.032, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x99112b, roughness: 0.85, metalness: 0.05 })
  );
  rope.castShadow = true; g.add(rope);
  return g;
}

export function createRichChandelier(brass) {
  const grp = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), brass);
  rod.position.y = 1.1; grp.add(rod);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, toneMapped: false });
  bulbMat.color.multiplyScalar(1.55);

  for (const [r, y, count] of [[2.6, 0, 14], [1.65, -0.58, 10]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.085, 12, 36), brass);
    ring.rotation.x = Math.PI / 2; ring.position.y = y; grp.add(ring);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), bulbMat);
      b.position.set(Math.cos(a) * r, y + 0.14, Math.sin(a) * r);
      grp.add(b);
      const drop = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshPhysicalMaterial({ color: 0xfff8e6, transparent: true, opacity: 0.72, roughness: 0.05, clearcoat: 1.0 })
      );
      drop.position.set(Math.cos(a) * r, y - 0.16, Math.sin(a) * r);
      grp.add(drop);
    }
  }
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), brass);
  crown.position.y = -0.95; grp.add(crown);
  return grp;
}

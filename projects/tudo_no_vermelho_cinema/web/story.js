// "TUDO NO VERMELHO" — CINEMA EDITION (720x1280 @ 30fps, 33.17s = 995 frames)
// Continuous single-world Exterior (Las Vegas Strip Sunset) -> Open Casino Doors -> Interior Casino!
// Built on upgraded studio_kit/rig3d_pro.js + studio_kit/expressions.js (10 clean symmetric presets):
//  - Embedded 3D shoulder spheres + rounded end-caps on all sleeves/limbs (ZERO floating wings!)
//  - Fixed 3D forward-reach arm solver for hugging $135K briefcase & pushing chip mountain
//  - Full jaw beard on Bear Gambler + classic upper-lip mustache on Deer Croupier & Bear Fan
//  - Boy narrator = ONLY human (approved test_3d_4s.mp4 hair/cap/glasses style)
//  - Rick-style dynamic camera choreography + warm gold key / cool cyan rim contrast!

import * as THREE from "./lib/three.module.js";
import { CAST, withOutfit } from "/studio_kit/cast.js";
import { createProChar3D, toonMat, addOutline } from "/studio_kit/rig3d_pro.js";
import {
  pocketAngle, rouletteWheelTex, casinoFeltTex, casinoWallTex,
  casinoCarpetTex, neonSignTex, chipTex, createBriefcase3D,
} from "/studio_assets/casino_props_3d.js";
import { clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic } from "/studio_kit/ease.js";

const W = 720, H = 1280, FPS = 30;
const INK_CSS = "#2a1e21";

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x522142);
scene.fog = new THREE.FogExp2(0x6e2f4b, 0.0068);
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 180);

// =========================================================================
// RICK-STYLE CINEMA LIGHTING: Warm Golden Key + Cool Cyan Rim + Bright Fill
// =========================================================================
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x995270, 1.38));

const sun = new THREE.DirectionalLight(0xffebd0, 1.55);
sun.position.set(5.5, 14.5, 14.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1; sun.shadow.camera.far = 48;
sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
sun.shadow.bias = -0.0004;
scene.add(sun);

// Cool cyan rim light for crisp cinema silhouette separation!
const rimLight = new THREE.DirectionalLight(0x6ce8ff, 0.68);
rimLight.position.set(-9.0, 8.0, -7.0);
scene.add(rimLight);

// Warm chandelier hero pool inside casino
const warmTop = new THREE.PointLight(0xffde82, 3.1, 20);
warmTop.position.set(0, 6.2, 2.2);
scene.add(warmTop);

// Warm welcoming doorway glow inviting the camera in from the Strip!
const doorGlow = new THREE.PointLight(0xffb86c, 2.4, 16);
doorGlow.position.set(0, 4.4, 11.4);
scene.add(doorGlow);

// =========================================================================
// SUNSET SKY DOME (Golden-magenta Las Vegas desert twilight!)
// =========================================================================
function makeSunsetSkyTex() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#24194a");
  grad.addColorStop(0.32, "#6c2c6b");
  grad.addColorStop(0.55, "#d6516d");
  grad.addColorStop(0.75, "#ff9957");
  grad.addColorStop(1.0, "#ffd875");
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
  // Stylized sunset sun disc glowing gently behind the casino
  const sunG = g.createRadialGradient(512, 340, 18, 512, 340, 150);
  sunG.addColorStop(0, "rgba(255, 246, 175, 0.95)");
  sunG.addColorStop(0.45, "rgba(255, 195, 105, 0.42)");
  sunG.addColorStop(1, "rgba(255, 150, 90, 0)");
  g.fillStyle = sunG; g.fillRect(0, 0, 1024, 512);
  // Subtle twinkling stars in upper purple twilight
  g.fillStyle = "rgba(255,248,220,0.85)";
  for (let i = 0; i < 65; i++) {
    const sx = (i * 197 + 43) % 1024;
    const sy = (i * 89 + 17) % 190;
    const sr = (i % 3 === 0) ? 2.4 : 1.4;
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  }
  // Soft stylized Adventure-Time clouds
  g.fillStyle = "rgba(255, 198, 168, 0.35)";
  for (const [cx, cy, rx, ry] of [[190, 225, 95, 22], [810, 200, 110, 26], [620, 260, 75, 18], [320, 275, 80, 17]]) {
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(95, 32, 18),
  new THREE.MeshBasicMaterial({ map: makeSunsetSkyTex(), side: THREE.BackSide, fog: false })
);
scene.add(skyDome);

// =========================================================================
// SHARED REUSABLE TEXTURES
// =========================================================================
function makeRoadTex() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#3a3444"; g.fillRect(0, 0, 512, 512);
  // Subtle sidewalk curbs
  g.fillStyle = "#c8b8a8"; g.fillRect(0, 0, 42, 512); g.fillRect(470, 0, 42, 512);
  g.fillStyle = INK_CSS; g.fillRect(40, 0, 5, 512); g.fillRect(467, 0, 5, 512);
  // Yellow dashed centerline
  g.fillStyle = "#ffd64f";
  for (let y = 16; y < 512; y += 128) {
    g.fillRect(246, y, 20, 74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.5);
  return tex;
}

function makeTowerTex(hueBg, winCol) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = hueBg; g.fillRect(0, 0, 256, 512);
  for (let y = 26; y < 480; y += 36) {
    for (let x = 22; x < 236; x += 38) {
      g.fillStyle = ((x + y) % 3 === 0) ? winCol : "rgba(255,244,210,0.82)";
      g.fillRect(x, y, 22, 18);
    }
  }
  g.strokeStyle = INK_CSS; g.lineWidth = 8; g.strokeRect(4, 4, 248, 504);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const goldMat = toonMat({ color: 0xf4c84c });

// =========================================================================
// PART 1: INTERIOR CASINO (z = -8.5 .. +10.0)
// =========================================================================
const interiorFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 19), toonMat({ map: casinoCarpetTex(6, 5) }));
interiorFloor.rotation.x = -Math.PI / 2;
interiorFloor.position.set(0, 0, 0.75);
interiorFloor.receiveShadow = true;
scene.add(interiorFloor);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), toonMat({ map: casinoWallTex(5, 1) }));
backWall.position.set(0, 5, -8.5);
scene.add(backWall);

for (const s of [-1, 1]) {
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 10), toonMat({ map: casinoWallTex(4, 1) }));
  sw.position.set(s * 12, 5, 0.75);
  sw.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  scene.add(sw);
}

// Interior ceiling slab + exterior roof parapet (so exterior fly-in looks like a real grand building!)
const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.8, 19.2), toonMat({ color: 0x45182b }));
roofSlab.position.set(0, 10.1, 0.75);
addOutline(roofSlab, 1.015);
scene.add(roofSlab);

const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.55, 19.8), goldMat);
roofTrim.position.set(0, 10.55, 0.75);
addOutline(roofTrim, 1.012);
scene.add(roofTrim);

// Interior golden columns
for (const cx of [-6.8, -3.4, 3.4, 6.8]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 9.8, 14), goldMat);
  col.position.set(cx, 4.9, -7.8); addOutline(col, 1.045); scene.add(col);
}

// Interior Neon Signs
const mainSign = new THREE.Mesh(
  new THREE.PlaneGeometry(6.8, 2.2),
  new THREE.MeshBasicMaterial({ map: neonSignTex("LAS VEGAS", "ALL IN • $135,300", "#ff4258", "#261024") })
);
mainSign.position.set(0, 5.5, -8.25);
scene.add(mainSign);

const leftSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.4, 1.15),
  new THREE.MeshBasicMaterial({ map: neonSignTex("ROULETTE", "7 RED!", "#ffe454", "#211321") })
);
leftSign.position.set(-5.0, 4.9, -8.2); leftSign.rotation.y = 0.08;
scene.add(leftSign);

const rightSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.4, 1.15),
  new THREE.MeshBasicMaterial({ map: neonSignTex("JACKPOT", "$270,600!", "#42f0d4", "#122126") })
);
rightSign.position.set(5.0, 4.9, -8.2); rightSign.rotation.y = -0.08;
scene.add(rightSign);

// Chandelier + soft volumetric golden light cone over roulette table!
const chand = new THREE.Group();
chand.position.set(0, 7.0, 0.2);
const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.1, 10, 28), goldMat);
ring.rotation.x = Math.PI / 2; chand.add(ring);
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff8c0 });
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bulbMat);
  b.position.set(Math.cos(a) * 2.3, -0.1, Math.sin(a) * 2.3);
  chand.add(b);
}
scene.add(chand);

const volCone = new THREE.Mesh(
  new THREE.ConeGeometry(4.4, 7.0, 24, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffe48a, transparent: true, opacity: 0.065, side: THREE.DoubleSide, depthWrite: false })
);
volCone.position.set(0, 3.6, 0.2);
scene.add(volCone);

// Roulette Table
const TABLE_Y = 1.48;
const tBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, TABLE_Y, 3.0), toonMat({ color: 0x7e3620 }));
tBase.position.set(0.25, TABLE_Y / 2, 0);
tBase.castShadow = true; tBase.receiveShadow = true; addOutline(tBase, 1.02);
scene.add(tBase);

const felt = new THREE.Mesh(new THREE.PlaneGeometry(4.45, 2.72), toonMat({ map: casinoFeltTex() }));
felt.rotation.x = -Math.PI / 2; felt.position.set(1.25, TABLE_Y + 0.015, 0); felt.receiveShadow = true;
scene.add(felt);

// Spinning Roulette Wheel
const WHEEL_X = -1.95, WHEEL_Y = TABLE_Y + 0.14, WHEEL_Z = 0;
const wheelGrp = new THREE.Group();
wheelGrp.position.set(WHEEL_X, WHEEL_Y, WHEEL_Z);
scene.add(wheelGrp);

const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.42, 0.34, 42), toonMat({ color: 0x85371e }));
bowl.castShadow = true; addOutline(bowl, 1.03); wheelGrp.add(bowl);
const bRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.085, 10, 42), goldMat);
bRing.rotation.x = Math.PI / 2; bRing.position.y = 0.20; addOutline(bRing, 1.12); wheelGrp.add(bRing);

const rotor = new THREE.Group();
rotor.position.y = 0.20; wheelGrp.add(rotor);
const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.06, 48), toonMat({ map: rouletteWheelTex() }));
rotor.add(disk);
const turret = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.34, 16), goldMat);
turret.position.y = 0.18; addOutline(turret, 1.08); rotor.add(turret);

// Exact #7 RED pocket center
const SEVEN_ANG = pocketAngle(7);
const sevenLocal = new THREE.Vector3(Math.cos(SEVEN_ANG) * 0.683, 0.095, -Math.sin(SEVEN_ANG) * 0.683);

const winGlow = new THREE.Mesh(
  new THREE.TorusGeometry(0.115, 0.032, 8, 18),
  new THREE.MeshBasicMaterial({ color: 0xfff052, transparent: true, opacity: 0 })
);
winGlow.rotation.x = Math.PI / 2; winGlow.position.set(sevenLocal.x, 0.145, sevenLocal.z);
rotor.add(winGlow);

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 16), toonMat({ color: 0xffffff }));
addOutline(ball, 1.18); scene.add(ball);

// Chip Mountain (slides onto RED!)
const chipMats = [
  toonMat({ map: chipTex("#f02b36", "#ffffff") }),
  toonMat({ map: chipTex("#f7cb45", "#1c1a22") }),
  toonMat({ map: chipTex("#292630", "#ffe866") }),
];
const chipGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.055, 16);
const chipMountain = new THREE.Group();
for (const [sx, sz, count, mIdx] of [
  [0, 0, 10, 0], [0.34, 0.08, 8, 1], [-0.32, 0.12, 9, 0],
  [0.16, -0.28, 7, 2], [-0.18, -0.26, 8, 1], [0.44, -0.22, 6, 0],
]) {
  for (let i = 0; i < count; i++) {
    const ch = new THREE.Mesh(chipGeo, chipMats[mIdx]);
    ch.position.set(sx + (i % 2 ? 0.008 : -0.008), 0.028 + i * 0.057, sz);
    ch.castShadow = true; addOutline(ch, 1.07);
    chipMountain.add(ch);
  }
}
chipMountain.position.set(1.25, TABLE_Y + 0.02, 1.25);
scene.add(chipMountain);

// Deterministic seeded explosion chips + confetti (120 pieces!)
let seed = 4242;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const burstItems = [];
const confGeo = new THREE.PlaneGeometry(0.20, 0.11);
const confCols = [0xffe84f, 0xff2e42, 0x4af2ff, 0xff9e32, 0xffffff];
for (let i = 0; i < 120; i++) {
  const isChip = i < 58;
  const m = isChip
    ? new THREE.Mesh(chipGeo, chipMats[i % 3])
    : new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: confCols[i % 5], side: THREE.DoubleSide }));
  if (isChip) addOutline(m, 1.08);
  m.visible = false;
  scene.add(m);
  const a = rand() * Math.PI * 2;
  const sp = 1.6 + rand() * 4.5;
  burstItems.push({
    m,
    ox: lerp(0.5, 1.9, rand()), oy: TABLE_Y + 0.38, oz: lerp(0.0, 0.8, rand()),
    vx: Math.cos(a) * sp, vy: 3.6 + rand() * 5.2, vz: Math.sin(a) * sp * 0.72,
    rx: (rand() - 0.5) * 14, ry: (rand() - 0.5) * 14, rz: (rand() - 0.5) * 14,
    delay: rand() * 0.3,
  });
}

// High-five comic star sprite
const starC = document.createElement("canvas"); starC.width = 256; starC.height = 256;
const sg = starC.getContext("2d"); sg.translate(128, 128); sg.beginPath();
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2, r = i % 2 === 0 ? 108 : 48;
  if (i === 0) sg.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sg.lineTo(Math.cos(a) * r, Math.sin(a) * r);
}
sg.closePath(); sg.fillStyle = "#fff176"; sg.fill(); sg.lineWidth = 10; sg.strokeStyle = INK_CSS; sg.stroke();
const starTex = new THREE.CanvasTexture(starC); starTex.colorSpace = THREE.SRGBColorSpace;
const hfStar = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true }));
hfStar.visible = false; scene.add(hfStar);

// =========================================================================
// PART 2: GRAND FRONT FACADE (z = +10.0) WITH WIDE OPEN GLASS DOORS!
// =========================================================================
const facadeMat = toonMat({ color: 0x6f1f38 });
// Left & Right front wall wings leaving x = -3.6..+3.6 wide open!
for (const s of [-1, 1]) {
  const wing = new THREE.Mesh(new THREE.BoxGeometry(8.4, 9.8, 0.75), facadeMat);
  wing.position.set(s * 7.8, 4.9, 10.0);
  addOutline(wing, 1.015);
  scene.add(wing);

  // Exterior Art Deco gold pilasters framing the doorway (stop cleanly under arch header bar!)
  const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.8, 1.05), goldMat);
  pilaster.position.set(s * 4.05, 2.9, 10.25);
  addOutline(pilaster, 1.035);
  scene.add(pilaster);

  // Glowing side neon accent strips on front facade
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 6.4, 0.14),
    new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff4c75 : 0x45f2e6 })
  );
  strip.position.set(s * 6.4, 4.2, 10.45);
  scene.add(strip);
}
// Transom wall above open doorway (y = 5.8..9.8)
const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.0, 0.75), facadeMat);
lintel.position.set(0, 7.8, 10.0);
addOutline(lintel, 1.015);
scene.add(lintel);

// Gold arch header bar right above doorway
const archBar = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.48, 1.25), goldMat);
archBar.position.set(0, 5.9, 10.35);
addOutline(archBar, 1.03);
scene.add(archBar);

// Grand "PLAZA CASINO • LAS VEGAS" Neon Marquee Sign on exterior facade!
const extMarquee = new THREE.Mesh(
  new THREE.PlaneGeometry(9.6, 3.15),
  new THREE.MeshBasicMaterial({ map: neonSignTex("PLAZA CASINO", "LAS VEGAS • 2004", "#ff4a68", "#200c22") })
);
extMarquee.position.set(0, 7.95, 10.68);
scene.add(extMarquee);

// Glowing marquee chase bulbs along the arch frame!
const marqueeBulbs = [];
for (let i = -8; i <= 8; i++) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff59e }));
  b.position.set(i * 0.56, 6.18, 10.75);
  scene.add(b);
  marqueeBulbs.push(b);
}

// Wide-open stylized gold-framed cyan-tinted glass doors (swung OUT to ±115°!)
const glassMat = new THREE.MeshBasicMaterial({ color: 0x9ceeff, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
for (const s of [-1, 1]) {
  const hinge = new THREE.Group();
  hinge.position.set(s * 3.55, 0, 10.3);
  hinge.rotation.y = s * -2.0; // swung wide open outward — zero camera blockage!
  const pane = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.4, 0.08), glassMat);
  pane.position.set(-s * 1.4, 2.7, 0);
  hinge.add(pane);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 0.16), goldMat);
  frameTop.position.set(-s * 1.4, 5.35, 0);
  const frameSide = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.4, 0.16), goldMat);
  frameSide.position.set(-s * 2.8, 2.7, 0);
  addOutline(frameTop, 1.05); addOutline(frameSide, 1.05);
  hinge.add(frameTop, frameSide);
  scene.add(hinge);
}

// =========================================================================
// PART 3: EXTERIOR LAS VEGAS STRIP (z = +10.0 .. +46.0) + SKYLINE
// =========================================================================
// Warm desert sandy ground extending wide outside
const desert = new THREE.Mesh(new THREE.PlaneGeometry(140, 110), toonMat({ color: 0x94524e }));
desert.rotation.x = -Math.PI / 2;
desert.position.set(0, -0.04, 14);
desert.receiveShadow = true;
scene.add(desert);

// Asphalt Las Vegas Strip road leading up to the Plaza Casino!
const road = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 48), toonMat({ map: makeRoadTex() }));
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.0, 34.0);
road.receiveShadow = true;
scene.add(road);

// Plush Red Carpet runner leading from the sidewalk straight through the open doors!
const runner = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 10.5), toonMat({ color: 0xc91e34 }));
runner.rotation.x = -Math.PI / 2;
runner.position.set(0, 0.025, 14.8);
runner.receiveShadow = true;
scene.add(runner);
for (const s of [-1, 1]) {
  const trim = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 10.5), goldMat);
  trim.rotation.x = -Math.PI / 2;
  trim.position.set(s * 2.15, 0.03, 14.8);
  scene.add(trim);
}

// Stylized 3D Palm Trees lining the Strip!
const palmGroups = [];
function addPalmTree(x, z, scale = 1, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  grp.scale.setScalar(scale);

  const trunkCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, 3.0, 0),
    new THREE.Vector3(0.2, 6.2, 0.15)
  );
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.24, 8, false), toonMat({ color: 0x8a5838 }));
  trunk.castShadow = true; addOutline(trunk, 1.09);
  grp.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(0.2, 6.2, 0.15);
  const leafMat = toonMat({ color: 0x3ba859 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.7, 5), leafMat);
    frond.position.set(Math.cos(a) * 1.15, -0.15, Math.sin(a) * 1.15);
    frond.rotation.z = -Math.PI / 2 - 0.35;
    frond.rotation.y = -a;
    addOutline(frond, 1.08);
    crown.add(frond);
  }
  grp.add(crown);
  scene.add(grp);
  palmGroups.push(crown);
}
addPalmTree(-6.2, 13.8, 1.05, 0.2);
addPalmTree(6.2, 13.8, 1.08, Math.PI - 0.2);
addPalmTree(-6.5, 19.6, 1.15, -0.35);
addPalmTree(6.5, 19.6, 1.10, Math.PI + 0.3);
addPalmTree(-6.3, 25.4, 1.0, 0.4);
addPalmTree(6.3, 25.4, 1.0, Math.PI - 0.4);
addPalmTree(-6.6, 32.0, 1.12, -0.25);
addPalmTree(6.6, 32.0, 1.08, Math.PI + 0.25);

// Warm globe streetlights along the entrance walkway
for (const lz of [14.5, 21.8]) {
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 4.6, 8), toonMat({ color: 0x26212c }));
    post.position.set(s * 4.7, 2.3, lz);
    addOutline(post, 1.12);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff3ad }));
    globe.position.set(s * 4.7, 4.8, lz);
    scene.add(post, globe);
  }
}

// Flanking Vegas Hotel Towers (creates rich parallax during exterior fly-in!)
const towerSpecs = [
  [-17.5, 12.0, 9.0, 22.0, 9.0, "#3b234d", "#55f0ff"],
  [17.5, 12.5, 9.0, 20.0, 9.0, "#4a1f3d", "#ff6699"],
  [-19.0, 1.0, 10.0, 28.0, 10.0, "#2f2247", "#ffdf5c"],
  [19.0, 1.5, 10.0, 25.0, 10.0, "#3c1e3b", "#66ffd4"],
  [-15.5, -14.0, 11.0, 32.0, 10.0, "#331a3d", "#ff9e52"],
  [15.5, -14.5, 11.0, 30.0, 10.0, "#2d1a40", "#ff6b7d"],
];
for (const [tx, tz, tw, th, td, bg, wc] of towerSpecs) {
  const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), toonMat({ map: makeTowerTex(bg, wc) }));
  tower.position.set(tx, th / 2 - 0.1, tz);
  addOutline(tower, 1.015);
  scene.add(tower);
}

// Distant Desert Mountains rising behind the Plaza Casino skyline!
const mesaMat = toonMat({ color: 0x7a3852 });
for (const [mx, mz, mr, mh] of [
  [-26, -34, 18, 22], [-4, -38, 22, 26], [20, -35, 19, 24], [38, -28, 16, 18],
]) {
  const mesa = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mesaMat);
  mesa.position.set(mx, mh / 2 - 0.2, mz);
  mesa.rotation.y = mx * 0.1;
  scene.add(mesa);
}

// =========================================================================
// CAST (UPGRADED RIG3D_PRO — ZERO floating sleeves, ZERO drunk eyes, ZERO double mouth!)
// Boy = ONLY human! All others = Animals with human clothes, beards/mustaches, female hair!
// =========================================================================
const boy = createProChar3D(CAST.human);

const bearSpec = {
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#e6242d", colors: { shirt: "#22202b" } }),
  beardStyle: "mustache", beardColor: "#3b2316",
};
const bearHero = createProChar3D(bearSpec);
const briefcase = createBriefcase3D();
briefcase.position.set(0, 1.00, 0.56);
bearHero.upper.add(briefcase);

const deerDealer = createProChar3D({
  ...withOutfit(CAST.deer, { suitStyle: true, bowtieColor: "#f2c144", colors: { shirt: "#263b3a" } }),
  beardStyle: "mustache", beardColor: "#3b2316",
});

const ladyFox = createProChar3D({
  ...CAST.fox,
  colors: { ...CAST.fox.colors, shirt: "#d62442" },
  dressStyle: true,
  femaleHair: true,
  femaleHairColor: "#451923",
});

const bearFan = createProChar3D({
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#261e26", colors: { shirt: "#d99e26" } }),
  beardStyle: "mustache", beardColor: "#422818",
});

scene.add(boy.group, bearHero.group, deerDealer.group, ladyFox.group, bearFan.group);

let SEG = null;
let SIL0 = 22.85, SIL1 = 23.75, DUR = 33.17;

function mouthAt(t) {
  for (const s of SEG.segments) {
    if (t >= s.start && t <= s.end) return 0.35 + 0.65 * Math.abs(Math.sin(t * 16));
  }
  return 0;
}

function renderFrame(f) {
  const t = f / FPS;
  const mouth = mouthAt(t);
  const blink = (t % 3.2) < 0.11;
  const S = Object.fromEntries(SEG.segments.map((s) => [s.id, s]));

  // Subtle living motion across the world!
  chand.rotation.y = t * 0.22;
  palmGroups.forEach((crown, idx) => { crown.rotation.z = Math.sin(t * 1.4 + idx) * 0.04; });
  marqueeBulbs.forEach((b, idx) => {
    const lit = Math.floor(t * 6 + idx) % 2 === 0;
    b.material.color.setHex(lit ? 0xfff8a6 : 0xff8052);
  });

  // Roulette wheel & ball physics (lands EXACTLY in #7 RED!)
  const tDrop = SIL0 + 0.42;
  let wAng = t < tDrop ? t * 4.5 : tDrop * 4.5 + (t - tDrop) * 0.7;
  rotor.rotation.y = wAng;
  rotor.updateMatrixWorld(true);
  const targetSeven = sevenLocal.clone().applyMatrix4(rotor.matrixWorld);

  if (t < S.s06.start) {
    const ba = -t * 7.8;
    ball.position.set(WHEEL_X + Math.cos(ba) * 1.22, WHEEL_Y + 0.29, WHEEL_Z + Math.sin(ba) * 1.22);
  } else if (t < tDrop) {
    const p = clamp((t - S.s06.start) / Math.max(0.5, tDrop - S.s06.start));
    const ep = easeOutCubic(p);
    const rr = lerp(1.22, 0.683, ep);
    const ba = -S.s06.start * 7.8 - ep * Math.PI * 5.0;
    const bounce = p > 0.35 ? Math.abs(Math.sin(p * Math.PI * 7)) * (1 - p) * 0.20 : 0;
    const orb = new THREE.Vector3(WHEEL_X + Math.cos(ba) * rr, WHEEL_Y + 0.28 + bounce, WHEEL_Z + Math.sin(ba) * rr);
    ball.position.copy(orb).lerp(targetSeven, smoothstep(0.65, 1.0, p));
  } else {
    ball.position.copy(targetSeven);
  }
  winGlow.material.opacity = t >= tDrop - 0.15 ? 0.6 + 0.4 * Math.sin(t * 14) : 0;

  // Chip mountain slide during s04
  if (t < S.s04.start) {
    chipMountain.visible = true;
    chipMountain.position.set(1.25, TABLE_Y + 0.02, 1.25);
  } else if (t < S.s04.start + 1.1) {
    const p = easeOutCubic((t - S.s04.start) / 1.1);
    chipMountain.visible = true;
    chipMountain.position.set(1.25, TABLE_Y + 0.02, lerp(1.25, 0.55, p));
  } else if (t < SIL1) {
    chipMountain.visible = true;
    chipMountain.position.set(1.25, TABLE_Y + 0.02, 0.55);
  } else {
    chipMountain.visible = false;
  }

  // Climax chip + confetti explosion!
  for (const it of burstItems) {
    const dt = t - (SIL1 + it.delay);
    if (dt < 0) { it.m.visible = false; continue; }
    it.m.visible = true;
    it.m.position.set(it.ox + it.vx * dt, Math.max(0.08, it.oy + it.vy * dt - 4.8 * dt * dt), it.oz + it.vz * dt);
    it.m.rotation.set(it.rx * dt, it.ry * dt, it.rz * dt);
  }

  // Visibility reset
  boy.group.visible = false;
  bearHero.group.visible = true;
  deerDealer.group.visible = true;
  ladyFox.group.visible = true;
  bearFan.group.visible = true;
  briefcase.visible = false;
  hfStar.visible = false;

  const isReact = t >= S.s05.start && t < S.s06.start;
  const isWin = t >= SIL1 && t < S.s08.start;
  const winBounce = isWin ? Math.abs(Math.sin((t - SIL1) * 9.5)) : 0;

  // Background animals with clean SYMMETRIC expressions!
  const cExpr = isWin ? "excited" : isReact ? "shocked" : "neutral";
  deerDealer.setPose({
    x: -1.15, z: -2.05, jump: isWin ? winBounce * 0.45 : 0,
    armL: isWin || isReact ? [-0.82, 2.05, 0.14] : [-0.70, 0.96, 0.10],
    armR: isWin || isReact ? [0.82, 2.05, 0.14] : [0.72, 1.18 + Math.sin(t * 4.5) * 0.08, 0.12],
    face: { expr: cExpr, blink, phase: t },
  });
  ladyFox.setPose({
    x: 0.75, z: -2.15, jump: isWin ? Math.abs(Math.sin((t - SIL1) * 9.5 + 0.5)) * 0.48 : 0,
    armL: isWin || isReact ? [-0.82, 2.00, 0.14] : [-0.70, 0.96, 0.10],
    armR: isWin || isReact ? [0.82, 2.00, 0.14] : [0.70, 0.96, 0.10],
    face: { expr: isWin ? "happy" : isReact ? "shocked" : "curious", blink, phase: t + 0.4 },
  });
  bearFan.setPose({
    x: 2.35, z: -1.85, yaw: -0.25, jump: isWin ? Math.abs(Math.sin((t - SIL1) * 9.5 + 1.0)) * 0.44 : 0,
    armL: isWin || isReact ? [-0.82, 2.02, 0.14] : [-0.70, 0.96, 0.10],
    armR: isWin || isReact ? [0.82, 2.02, 0.14] : [0.70, 0.96, 0.10],
    face: { expr: isWin ? "excited" : isReact ? "shocked" : "smug", blink, phase: t + 0.8 },
  });

  // =========================================================================
  // 10 RICK-STYLE CINEMATIC SHOTS (Exterior Fly-In -> Doors -> Boy -> Action -> Macro #7 RED -> Finale)
  // =========================================================================
  camera.rotation.order = "YXZ";
  let roll = 0;

  if (t < S.s02.start) {
    // SHOT 1 (s01): CONTINUOUS AERIAL FLY-IN from Las Vegas Strip -> OPEN DOORS -> BOY NARRATOR!
    boy.group.visible = true;
    bearHero.group.visible = false;
    boy.setPose({
      x: 0.0, z: 2.4,
      squash: 1 + Math.sin(t * 5) * 0.024,
      armL: [-0.72, 1.28, 0.14],
      armR: [0.82, 1.82 + Math.sin(t * 14) * 0.14, 0.22],
      face: { expr: t > 2.6 ? "talking" : "curious", mouthOpen: mouth, blink, phase: t },
    });

    if (t < 2.65) {
      // Wide Rick-style aerial swoop from sunset Las Vegas Strip -> STRAIGHT through open doors at z=+10!
      const p = easeInOutCubic(t / 2.65);
      camera.position.set(lerp(1.4, 0.0, p), lerp(8.8, 2.55, p), lerp(44.5, 9.8, p));
      camera.lookAt(0, lerp(5.4, 2.05, p), lerp(8.5, 2.4, p));
    } else {
      // Settle cleanly onto Boy narrator inside the glowing casino
      const p = easeOutCubic((t - 2.65) / (S.s02.start - 2.65));
      camera.position.set(lerp(0.0, 0.25, p), lerp(2.55, 2.18, p), lerp(9.8, 7.2, p));
      camera.lookAt(0, 1.98, 2.4);
    }
  } else if (t < S.s03.start) {
    // SHOT 2 (s02): Bear Gambler (tuxedo + full jaw beard) hugging 3D $135K briefcase with PROPER 3D arms!
    briefcase.visible = true;
    bearHero.setPose({
      x: 1.25, z: 2.25,
      squash: 1 + Math.sin(t * 4) * 0.022,
      // Real 3D coordinates gripping sides/top corners of briefcase at z=0.56!
      armL: [-0.36, 1.12, 0.54],
      armR: [0.36, 1.12, 0.54],
      face: { expr: "smug", blink, phase: t },
    });
    const p = (t - S.s02.start) / (S.s03.start - S.s02.start);
    const orb = lerp(-0.24, 0.24, p);
    camera.position.set(1.25 + Math.sin(orb) * 6.2, 2.18, 2.25 + Math.cos(orb) * 6.2);
    camera.lookAt(1.25, 1.65, 2.25);
  } else if (t < S.s05.start) {
    // SHOT 3 (s03-s04): Low 3/4 dynamic shot — Bear pushing chip mountain onto RED!
    const pushP = clamp((t - S.s04.start) / 1.1);
    bearHero.setPose({
      x: 1.25, z: 2.2, yaw: Math.PI,
      lean: 0.16 * pushP,
      armL: [-0.42, 1.28, 0.54],
      armR: [0.42, 1.28, 0.54],
      face: { expr: "smug", blink },
    });
    const p = (t - S.s03.start) / (S.s05.start - S.s03.start);
    camera.position.set(lerp(5.2, 4.15, p), lerp(3.6, 3.15, p), lerp(4.8, 3.85, p));
    camera.lookAt(0.75, 1.55, 0.55);
  } else if (t < S.s06.start) {
    // SHOT 4 (s05): Fast push onto animal casino crowd reacting SHOCKED!
    bearHero.group.visible = false;
    const p = easeOutCubic((t - S.s05.start) / (S.s06.start - S.s05.start));
    camera.position.set(lerp(0.15, 0.45, p), 2.75, lerp(8.0, 6.8, p));
    camera.lookAt(0.55, 1.95, -2.0);
  } else if (t < S.s06.start + 1.8) {
    // SHOT 5 (s06a): Sweeping crane down over spinning roulette wheel!
    bearHero.group.visible = false;
    const p = easeOutCubic((t - S.s06.start) / 1.8);
    camera.position.set(lerp(0.7, -0.85, p), lerp(4.85, 3.85, p), lerp(4.9, 3.35, p));
    camera.lookAt(WHEEL_X, TABLE_Y + 0.15, 0);
  } else if (t < SIL0 - 0.1) {
    // SHOT 6 (s06b): Macro tracking the ivory ball bouncing over pockets!
    bearHero.group.visible = false;
    camera.position.set(ball.position.x * 0.45 + WHEEL_X * 0.55, 3.65, 1.65);
    camera.lookAt(lerp(WHEEL_X, ball.position.x, 0.72), WHEEL_Y + 0.22, lerp(WHEEL_Z, ball.position.z, 0.72));
  } else if (t < tDrop - 0.05) {
    // SHOT 7 (SILENCE DROP): Bear Gambler sweating desperately + subtle Dutch roll!
    const sh = Math.sin(t * 36) * 0.022;
    bearHero.setPose({
      x: 1.25 + sh, z: 2.25,
      armL: [-0.66, 1.38, 0.24],
      armR: [0.66, 1.38, 0.24],
      face: { expr: "desperate", phase: t * 2.2 },
    });
    const p = clamp((t - (SIL0 - 0.1)) / 0.5);
    camera.position.set(1.25 + sh, 2.22, lerp(5.3, 4.7, p));
    camera.lookAt(1.25, 2.02, 2.25);
    roll = lerp(0, 0.055, p);
  } else if (t < SIL1) {
    // SHOT 8 (BALL CLICK): Macro LOCKED straight onto #7 RED!
    bearHero.group.visible = false;
    camera.position.set(targetSeven.x, targetSeven.y + 1.52, targetSeven.z + 0.82);
    camera.lookAt(targetSeven.x, targetSeven.y + 0.04, targetSeven.z);
  } else if (t < S.s08.start) {
    // SHOT 9 (s07): JACKPOT EXPLOSION! 120 chips + confetti, animals jumping!
    bearHero.setPose({
      x: 1.05, z: 1.9, jump: winBounce * 0.65,
      armL: [-0.82, 2.15, 0.16],
      armR: [0.82, 2.15, 0.16],
      face: { expr: "excited", mouthOpen: 0.92 },
    });
    const p = (t - SIL1) / Math.max(0.5, S.s08.start - SIL1);
    camera.position.set(lerp(0.2, 0.0, p), lerp(2.4, 2.85, p), lerp(9.4, 9.8, p));
    camera.lookAt(0.25, 2.0, -0.3);
  } else {
    // SHOT 10 (s08): Boy narrator + Bear Hero SIDE BY SIDE + HIGH-FIVE!
    boy.group.visible = true;
    const p = clamp((t - S.s08.start) / Math.max(0.5, DUR - S.s08.start));
    const hf = smoothstep(0.15, 0.35, p) * (1 - smoothstep(0.55, 0.72, p));
    boy.setPose({
      x: -1.02, z: 1.85,
      jump: p > 0.72 ? Math.abs(Math.sin((t - S.s08.start) * 9)) * 0.45 : 0,
      armL: [-0.74, p > 0.72 ? 2.65 : 1.25, 0.16],
      armR: hf > 0.05 ? [lerp(0.74, 1.00, hf), lerp(1.4, 2.22, hf), 0.25] : [0.80, p > 0.72 ? 2.65 : 1.85 + Math.sin(t * 12) * 0.12, 0.20],
      face: { expr: p > 0.2 ? "happy" : "talking", mouthOpen: mouth, blink },
    });
    bearHero.setPose({
      x: 1.02, z: 1.85,
      jump: p > 0.72 ? Math.abs(Math.sin((t - S.s08.start) * 9 + 0.4)) * 0.42 : 0,
      armL: hf > 0.05 ? [lerp(-0.76, -1.00, hf), lerp(1.2, 2.22, hf), 0.25] : [-0.80, p > 0.72 ? 2.15 : 1.0, 0.16],
      armR: [0.80, p > 0.72 ? 2.15 : 1.0, 0.16],
      face: { expr: "excited", mouthOpen: 0.85 },
    });
    if (hf > 0.65) {
      hfStar.visible = true;
      hfStar.position.set(0, 2.25, 2.38);
      hfStar.scale.setScalar(1.12 * hf);
    }
    camera.position.set(lerp(-0.2, 0.2, p), 2.15, lerp(9.4, 9.1, p));
    camera.lookAt(0, 1.92, 1.85);
  }

  camera.rotation.z += roll;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

async function boot() {
  const resp = await fetch("/work/segments.json");
  SEG = await resp.json();
  DUR = Number(SEG.duration);
  SIL0 = Number(SEG.silence_gap[0]);
  SIL1 = Number(SEG.silence_gap[1]);
  window.__TOTAL_FRAMES__ = Math.round(DUR * FPS);
  window.__RENDER_FRAME__ = renderFrame;
  window.__READY__ = true;
  renderFrame(0);
}

boot();

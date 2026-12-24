// "TUDO NO VERMELHO" — COMPLETE STORY (Hook + Middle + Payoff, 720x1280 @ 30fps)
// Exact replication of the approved test_3d_4s.mp4 technique:
//  - Clean 3D Toon bodies (LatheGeometry + continuous rubber-hose TubeGeometry limbs)
//  - Live 2D animated face textures (ZERO clipping/deformation!)
//  - Boy = ONLY human (exact test_3d_4s.mp4 narrator)
//  - ALL other characters = Animals with human outfits, beards/mustaches, female hair & eyelashes!
//  - Bright, warm, clean 2-band lighting + 10 dynamic camera shots synced to segments.json!

import * as THREE from "./lib/three.module.js";
import { CAST, withOutfit } from "/studio_kit/cast.js";
import { createCleanChar3D, toonMat, addOutline } from "/studio_kit/rig3d_clean.js";
import {
  pocketAngle, rouletteWheelTex, casinoFeltTex, casinoWallTex,
  casinoCarpetTex, neonSignTex, chipTex, createBriefcase3D,
} from "/studio_assets/casino_props_3d.js";
import { clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutBack } from "/studio_kit/ease.js";

const W = 720, H = 1280, FPS = 30;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

// Bright, warm Las Vegas palette (NEVER dark muddy!)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x61223b);
scene.fog = new THREE.FogExp2(0x61223b, 0.013);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 140);

// Clean Adventure-Time-bright lighting rig (matching test_3d_4s.mp4 clarity!)
scene.add(new THREE.HemisphereLight(0xfff8e6, 0xa86070, 1.55));
const sun = new THREE.DirectionalLight(0xffefd0, 1.65);
sun.position.set(4.5, 11.5, 7.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1; sun.shadow.camera.far = 32;
sun.shadow.camera.left = -10; sun.shadow.camera.right = 10;
sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10;
sun.shadow.bias = -0.0004;
scene.add(sun);

const warmTop = new THREE.PointLight(0xffde82, 2.8, 18);
warmTop.position.set(0, 6.2, 2.5);
scene.add(warmTop);

// =========================================================================
// BRIGHT, RICH 3D LAS VEGAS CASINO SET
// =========================================================================
const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), toonMat({ map: casinoCarpetTex(7, 6) }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(floor);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 13), toonMat({ map: casinoWallTex(6, 1) }));
backWall.position.set(0, 6.5, -8.5);
scene.add(backWall);

for (const s of [-1, 1]) {
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(24, 13), toonMat({ map: casinoWallTex(4, 1) }));
  sw.position.set(s * 12, 6.5, -1);
  sw.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  scene.add(sw);
}

const goldMat = toonMat({ color: 0xf4c84c });
for (const cx of [-6.8, -3.4, 3.4, 6.8]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 10, 14), goldMat);
  col.position.set(cx, 5, -7.8); addOutline(col, 1.045); scene.add(col);
}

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

// Chandelier
const chand = new THREE.Group();
chand.position.set(0, 6.6, 0);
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

// Exact #7 RED pocket center (verified!)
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

// High-five comic star sprite for the Boy + Bear finale!
const starC = document.createElement("canvas"); starC.width = 256; starC.height = 256;
const sg = starC.getContext("2d"); sg.translate(128, 128); sg.beginPath();
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2, r = i % 2 === 0 ? 108 : 48;
  if (i === 0) sg.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sg.lineTo(Math.cos(a) * r, Math.sin(a) * r);
}
sg.closePath(); sg.fillStyle = "#fff176"; sg.fill(); sg.lineWidth = 10; sg.strokeStyle = "#2a1e21"; sg.stroke();
const starTex = new THREE.CanvasTexture(starC); starTex.colorSpace = THREE.SRGBColorSpace;
const hfStar = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true }));
hfStar.visible = false; scene.add(hfStar);

// =========================================================================
// CAST: BOY = ONLY HUMAN! Everyone else = ANIMALS with human outfits/hair/beards!
// =========================================================================
// 1. Narrator Boy (exact approved test_3d_4s.mp4 model!)
const boy = createCleanChar3D(CAST.human);

// 2. Bear Gambler (Ashley Revell — tuxedo + red bowtie + painted goatee beard!)
const bearSpec = {
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#e6242d", colors: { shirt: "#22202b" } }),
  beardStyle: "goatee", beardColor: "#4f2d18",
};
const bearHero = createCleanChar3D(bearSpec);
const briefcase = createBriefcase3D();
briefcase.position.set(0, 1.0, 0.56);
bearHero.upper.add(briefcase);

// 3. Deer Croupier (dealer vest + gold bowtie + stylish painted mustache!)
const deerDealer = createCleanChar3D({
  ...withOutfit(CAST.deer, { suitStyle: true, bowtieColor: "#f2c144", colors: { shirt: "#263b3a" } }),
  beardStyle: "mustache", beardColor: "#3b2316",
});

// 4. Lady Fox (crimson dress + pearl necklace + stylish female hair curls + red bow + eyelashes!)
const ladyFox = createCleanChar3D({
  ...CAST.fox,
  colors: { ...CAST.fox.colors, shirt: "#d62442" },
  dressStyle: true,
  femaleHair: true,
  femaleHairColor: "#451923",
});

// 5. Spectator Bear (golden Vegas jacket + mustache!)
const bearFan = createCleanChar3D({
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#261e26", colors: { shirt: "#d99e26" } }),
  beardStyle: "mustache", beardColor: "#422818",
});

scene.add(boy.group, bearHero.group, deerDealer.group, ladyFox.group, bearFan.group);

// Loaded from /work/segments.json before marking __READY__ = true!
let SEG = null;
let SIL0 = 18.0, SIL1 = 18.9, DUR = 26.0;

function mouthAt(t) {
  for (const s of SEG.segments) {
    if (t >= s.start && t <= s.end) return 0.35 + 0.65 * Math.abs(Math.sin(t * 16));
  }
  return 0;
}

function renderFrame(f) {
  const t = f / FPS;
  const mouth = mouthAt(t);
  const blink = (t % 3.1) < 0.11;
  const S = Object.fromEntries(SEG.segments.map((s) => [s.id, s]));

  // Continuous living chandelier
  chand.rotation.y = t * 0.22;

  // Roulette wheel & ball physics (lands EXACTLY in #7 RED at sil0 + 0.42s!)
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

  // Reset visibility, enable cleanly per shot
  boy.group.visible = false;
  bearHero.group.visible = true;
  deerDealer.group.visible = true;
  ladyFox.group.visible = true;
  bearFan.group.visible = true;
  briefcase.visible = false;
  hfStar.visible = false;

  const isReact = t >= S.s05.start && t < S.s06.start;
  const isWin = t >= SIL1 && t < S.s08.start;
  const isFinale = t >= S.s08.start;
  const winBounce = isWin ? Math.abs(Math.sin((t - SIL1) * 9.5)) : 0;

  // Crowd Animals Base Positions & Expressions
  const cExpr = isWin ? "happy" : isReact ? "surprised" : "neutral";
  deerDealer.setPose({
    x: -1.15, z: -2.05, jump: isWin ? winBounce * 0.45 : 0,
    armL: isWin || isReact ? [-0.85, 2.2] : [-0.70, 1.0],
    armR: isWin || isReact ? [0.85, 2.2] : [0.75, 1.25 + Math.sin(t * 5) * 0.1],
    face: { expr: cExpr, blink, phase: t },
  });
  ladyFox.setPose({
    x: 0.75, z: -2.15, jump: isWin ? Math.abs(Math.sin((t - SIL1) * 9.5 + 0.5)) * 0.48 : 0,
    armL: isWin || isReact ? [-0.85, 2.15] : [-0.70, 1.0],
    armR: isWin || isReact ? [0.85, 2.15] : [0.70, 1.0],
    face: { expr: cExpr, blink, phase: t + 0.4 },
  });
  bearFan.setPose({
    x: 2.35, z: -1.85, yaw: -0.25, jump: isWin ? Math.abs(Math.sin((t - SIL1) * 9.5 + 1.0)) * 0.44 : 0,
    armL: isWin || isReact ? [-0.85, 2.15] : [-0.70, 1.0],
    armR: isWin || isReact ? [0.85, 2.15] : [0.70, 1.0],
    face: { expr: isWin ? "happy" : isReact ? "surprised" : "suspicious", blink, phase: t + 0.8 },
  });

  // =========================================================================
  // 10 CLEAN, BRIGHT, DYNAMIC SHOTS (matching test_3d_4s.mp4 framing + v1 camera energy!)
  // =========================================================================
  camera.rotation.order = "YXZ";
  let roll = 0;

  if (t < S.s02.start) {
    // Shot 1 (s01): Boy narrator full-medium shot in casino (exact test_3d_4s.mp4 charm!)
    boy.group.visible = true;
    bearHero.group.visible = false;
    boy.setPose({
      x: 0.0, z: 2.4,
      squash: 1 + Math.sin(t * 5) * 0.025,
      armL: [-0.74, 1.28],
      armR: [0.92, 1.92 + Math.sin(t * 14) * 0.16],
      face: { expr: "surprised", mouthOpen: mouth, blink, phase: t },
    });
    const p = t / S.s02.start;
    camera.position.set(lerp(-0.6, 0.5, p), 2.25, lerp(8.6, 7.6, p));
    camera.lookAt(0, 1.95, 2.4);
  } else if (t < S.s03.start) {
    // Shot 2 (s02): Bear Gambler in tuxedo + goatee hugging 3D $135K briefcase!
    briefcase.visible = true;
    bearHero.setPose({
      x: 1.25, z: 2.25,
      squash: 1 + Math.sin(t * 4) * 0.025,
      armL: [-0.42, 1.08], armR: [0.42, 1.08],
      face: { expr: "suspicious", blink, phase: t },
    });
    const p = (t - S.s02.start) / (S.s03.start - S.s02.start);
    const orb = lerp(-0.22, 0.22, p);
    camera.position.set(1.25 + Math.sin(orb) * 6.4, 2.15, 2.25 + Math.cos(orb) * 6.4);
    camera.lookAt(1.25, 1.65, 2.25);
  } else if (t < S.s05.start) {
    // Shot 3 (s03-s04): Bear pushing mountain of 3D chips onto RED!
    const pushP = clamp((t - S.s04.start) / 1.1);
    bearHero.setPose({
      x: 1.25, z: 2.2, yaw: Math.PI,
      lean: 0.18 * pushP,
      armL: [-0.45, 1.38], armR: [0.45, 1.38],
      face: { expr: "neutral", blink },
    });
    const p = (t - S.s03.start) / (S.s05.start - S.s03.start);
    camera.position.set(lerp(4.4, 3.3, p), lerp(3.15, 2.85, p), lerp(4.1, 3.3, p));
    camera.lookAt(1.05, 1.65, 0.9);
  } else if (t < S.s06.start) {
    // Shot 4 (s05): Animal casino crowd jumping back in wide shock (Deer + Lady Fox + Bear Fan)!
    bearHero.group.visible = false;
    const p = (t - S.s05.start) / (S.s06.start - S.s05.start);
    camera.position.set(lerp(0.2, 0.4, p), 2.85, lerp(8.1, 7.2, p));
    camera.lookAt(0.55, 1.95, -2.0);
  } else if (t < S.s06.start + 1.8) {
    // Shot 5 (s06 start): Sweeping crane down over spinning roulette wheel!
    bearHero.group.visible = false;
    const p = (t - S.s06.start) / 1.8;
    camera.position.set(lerp(0.6, -0.8, p), lerp(4.8, 3.9, p), lerp(4.8, 3.4, p));
    camera.lookAt(WHEEL_X, TABLE_Y + 0.15, 0);
  } else if (t < SIL0 - 0.1) {
    // Shot 6 (s06 mid): Macro tracking the ivory ball bouncing over pockets!
    bearHero.group.visible = false;
    camera.position.set(ball.position.x * 0.45 + WHEEL_X * 0.55, 3.7, 1.75);
    camera.lookAt(lerp(WHEEL_X, ball.position.x, 0.7), WHEEL_Y + 0.22, lerp(WHEEL_Z, ball.position.z, 0.7));
  } else if (t < tDrop - 0.05) {
    // Shot 7 (SILENCE DROP): Bear Gambler sweating desperately + subtle Dutch tilt!
    const sh = Math.sin(t * 36) * 0.025;
    bearHero.setPose({
      x: 1.25 + sh, z: 2.25,
      armL: [-0.68, 1.35], armR: [0.68, 1.35],
      face: { expr: "desperate", phase: t * 2.2 },
    });
    const p = clamp((t - (SIL0 - 0.1)) / 0.5);
    camera.position.set(1.25 + sh, 2.25, lerp(5.4, 4.9, p));
    camera.lookAt(1.25, 2.05, 2.25);
    roll = lerp(0, 0.06, p);
  } else if (t < SIL1) {
    // Shot 8 (ball click!): Macro LOCKED straight onto #7 RED!
    bearHero.group.visible = false;
    camera.position.set(targetSeven.x, targetSeven.y + 1.55, targetSeven.z + 0.85);
    camera.lookAt(targetSeven.x, targetSeven.y + 0.04, targetSeven.z);
  } else if (t < S.s08.start) {
    // Shot 9 (s07): JACKPOT EXPLOSION! Bear Hero + animals jumping with 120 flying chips & confetti!
    bearHero.setPose({
      x: 1.05, z: 1.9, jump: winBounce * 0.65,
      armL: [-0.88, 2.3], armR: [0.88, 2.3],
      face: { expr: "happy", mouthOpen: 0.9 },
    });
    const p = (t - SIL1) / Math.max(0.5, S.s08.start - SIL1);
    camera.position.set(lerp(0.2, 0.0, p), lerp(2.4, 2.9, p), lerp(9.9, 10.6, p));
    camera.lookAt(0.25, 2.0, -0.3);
  } else {
    // Shot 10 (s08): Boy narrator + Bear Hero SIDE BY SIDE (exact test_3d_4s.mp4 vibe!) + HIGH-FIVE!
    boy.group.visible = true;
    const p = clamp((t - S.s08.start) / Math.max(0.5, DUR - S.s08.start));
    const hf = smoothstep(0.15, 0.35, p) * (1 - smoothstep(0.55, 0.72, p));
    boy.setPose({
      x: -1.10, z: 2.4,
      jump: p > 0.72 ? Math.abs(Math.sin((t - S.s08.start) * 9)) * 0.45 : 0,
      armL: [-0.80, p > 0.72 ? 2.75 : 1.25],
      armR: hf > 0.05 ? [lerp(0.8, 1.08, hf), lerp(1.4, 2.25, hf)] : [0.85, p > 0.72 ? 2.75 : 1.85 + Math.sin(t * 12) * 0.14],
      face: { expr: p > 0.2 ? "happy" : "suspicious", mouthOpen: mouth, blink },
    });
    bearHero.setPose({
      x: 1.10, z: 2.4,
      jump: p > 0.72 ? Math.abs(Math.sin((t - S.s08.start) * 9 + 0.4)) * 0.42 : 0,
      armL: hf > 0.05 ? [lerp(-0.8, -1.08, hf), lerp(1.2, 2.25, hf)] : [-0.85, p > 0.72 ? 2.25 : 1.0],
      armR: [0.85, p > 0.72 ? 2.25 : 1.0],
      face: { expr: "happy", mouthOpen: 0.8 },
    });
    if (hf > 0.65) {
      hfStar.visible = true;
      hfStar.position.set(0, 2.25, 2.95);
      hfStar.scale.setScalar(1.15 * hf);
    }
    camera.position.set(lerp(-0.2, 0.2, p), 2.15, lerp(11.2, 10.6, p));
    camera.lookAt(0, 1.95, 2.4);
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

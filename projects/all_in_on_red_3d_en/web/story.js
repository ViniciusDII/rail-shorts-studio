// "All In On Red" (13.0s, 390 frames @ 30fps, 720x1280) — ENGLISH v2
// Built with reusable 3D articulated characters + 2D Toon Shader + Inverted-Hull Ink Outlines
// inside a bright, warm, cinema-lit Las Vegas Casino!

import * as THREE from "./lib/three.module.js";
import {
  clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutBack, rng,
  mouthForFrame, isBlinking,
} from "./motion.js";
import { toonMat, addInkOutline, addCreaseLines, INK_HEX } from "/studio_assets/toon_shader.js";
import { createHumanoid3D } from "/studio_assets/humanoid_3d.js";
import { createAnimal3D } from "/studio_assets/animal_3d.js";
import {
  pocketAngle, rouletteWheelTex, casinoFeltTex, casinoWallTex,
  casinoCarpetTex, neonSignTex, chipTex, createBriefcase3D,
} from "/studio_assets/casino_props_3d.js";

const W = 720, H = 1280, FPS = 30, TOTAL_FRAMES = 390;

// Speech windows (frames) matching make_voice.py (dead silence drop f310..f334!)
const SPEECH_WINDOWS = [
  [1, 88],
  [90, 177],
  [180, 267],
  [270, 310],
  [334, 387],
];

// Renderer (bright vibrant colors, crisp 2048px soft shadows!)
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

// Bright, warm Las Vegas casino atmosphere (NO dark muddy void!)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x521d33);
scene.fog = new THREE.FogExp2(0x541f35, 0.015);

const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 140);

// =========================================================================
// CINEMA LIGHTING RIG (Bright Key + Soft Fill + Warm/Cyan Rim Lights!)
// =========================================================================
const hemi = new THREE.HemisphereLight(0xfff8eb, 0x995268, 1.55);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xfff2d6, 1.85);
keyLight.position.set(5.5, 11.5, 7.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 32;
keyLight.shadow.camera.left = -9.5;
keyLight.shadow.camera.right = 9.5;
keyLight.shadow.camera.top = 9.5;
keyLight.shadow.camera.bottom = -9.5;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

// Rim & accent lights for unmistakable 3D volume separation
const warmFill = new THREE.PointLight(0xffd773, 3.2, 18);
warmFill.position.set(0, 6.0, 2.2);
scene.add(warmFill);

const cyanRim = new THREE.PointLight(0x52ecff, 2.1, 18);
cyanRim.position.set(6.5, 4.5, -3.5);
scene.add(cyanRim);

const redRim = new THREE.PointLight(0xff3852, 2.4, 18);
redRim.position.set(-5.8, 4.2, -3.2);
scene.add(redRim);

// =========================================================================
// BRIGHT, LUXURIOUS 3D CASINO SET
// =========================================================================
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(36, 30),
  toonMat({ map: casinoCarpetTex(7, 6) })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 13),
  toonMat({ map: casinoWallTex(6, 1) })
);
backWall.position.set(0, 6.5, -8.5);
backWall.receiveShadow = true;
scene.add(backWall);

for (const side of [-1, 1]) {
  const sw = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 13),
    toonMat({ map: casinoWallTex(4, 1) })
  );
  sw.position.set(side * 12, 6.5, -1);
  sw.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  scene.add(sw);
}

// Golden pillars
const goldMat = toonMat({ color: 0xf2c249 });
const creamMat = toonMat({ color: 0xfaebd2 });
for (const cx of [-6.8, -3.4, 3.4, 6.8]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 10.0, 14), goldMat);
  col.position.set(cx, 5.0, -7.8);
  addInkOutline(col, 1.05);
  scene.add(col);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.44, 1.22), creamMat);
  cap.position.set(cx, 9.4, -7.8);
  addInkOutline(cap, 1.045);
  addCreaseLines(cap, 40);
  scene.add(cap);
}

// Neon Casino Signs
const mainSign = new THREE.Mesh(
  new THREE.PlaneGeometry(6.8, 2.25),
  new THREE.MeshBasicMaterial({ map: neonSignTex("LAS VEGAS", "ALL IN • $135,300", "#ff3b52", "#261024") })
);
mainSign.position.set(0, 5.4, -8.28);
scene.add(mainSign);

const leftSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.5, 1.18),
  new THREE.MeshBasicMaterial({ map: neonSignTex("ROULETTE", "LUCKY 7 RED!", "#ffe454", "#211321") })
);
leftSign.position.set(-5.1, 4.9, -8.25);
leftSign.rotation.y = 0.08;
scene.add(leftSign);

const rightSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.5, 1.18),
  new THREE.MeshBasicMaterial({ map: neonSignTex("JACKPOT", "2x PAYOUT", "#42f0d4", "#122126") })
);
rightSign.position.set(5.1, 4.9, -8.25);
rightSign.rotation.y = -0.08;
scene.add(rightSign);

// Chandelier + translucent volumetric light cones!
const chandGroup = new THREE.Group();
chandGroup.position.set(0, 6.5, -0.2);
const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.10, 10, 32), goldMat);
ring1.rotation.x = Math.PI / 2;
chandGroup.add(ring1);
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff7b8 });
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bulbMat);
  b.position.set(Math.cos(a) * 2.3, -0.1, Math.sin(a) * 2.3);
  chandGroup.add(b);
}
scene.add(chandGroup);

const beamMat = new THREE.MeshBasicMaterial({
  color: 0xffeaa8, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide,
});
const mainBeam = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7.6, 20, 1, true), beamMat);
mainBeam.position.set(0, 3.6, 0.0);
scene.add(mainBeam);

// Floating golden dust motes (continuous secondary life!)
const dustRand = rng(901);
const dustMotes = [];
const dustGeo = new THREE.SphereGeometry(0.032, 6, 6);
const dustMat = new THREE.MeshBasicMaterial({ color: 0xfff2a6, transparent: true, opacity: 0.72 });
for (let i = 0; i < 48; i++) {
  const m = new THREE.Mesh(dustGeo, dustMat);
  const bx = (dustRand() - 0.5) * 10;
  const by = 0.8 + dustRand() * 5.2;
  const bz = (dustRand() - 0.5) * 8;
  m.position.set(bx, by, bz);
  scene.add(m);
  dustMotes.push({ m, bx, by, bz, ph: dustRand() * Math.PI * 2, sp: 0.015 + dustRand() * 0.025 });
}

// Slot machines along back wall
const slotColors = [0xf03242, 0xf7be2c, 0x2ca2f0, 0x3bc278];
for (let i = 0; i < 4; i++) {
  const sx = i < 2 ? -8.4 + i * 1.9 : 5.4 + (i - 2) * 1.9;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.75, 0.9), toonMat({ color: slotColors[i] }));
  body.position.set(sx, 1.375, -6.7);
  addInkOutline(body, 1.045);
  addCreaseLines(body, 40);
  scene.add(body);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.72),
    new THREE.MeshBasicMaterial({ color: 0xfff6c2 })
  );
  screen.position.set(sx, 1.82, -6.24);
  scene.add(screen);
}

// =========================================================================
// ROULETTE TABLE & SPINNING WHEEL
// =========================================================================
const TABLE_Y = 1.48;
const tableGroup = new THREE.Group();
scene.add(tableGroup);

const tableBase = new THREE.Mesh(
  new THREE.BoxGeometry(6.8, TABLE_Y, 3.0),
  toonMat({ color: 0x7a341e })
);
tableBase.position.set(0.25, TABLE_Y / 2, 0);
tableBase.castShadow = true;
tableBase.receiveShadow = true;
addInkOutline(tableBase, 1.02);
addCreaseLines(tableBase, 40);
tableGroup.add(tableBase);

const railMat = toonMat({ color: 0x4f2114 });
for (const rz of [-1.52, 1.52]) {
  const rim = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.24, 0.28), railMat);
  rim.position.set(0.25, TABLE_Y + 0.1, rz);
  addInkOutline(rim, 1.03);
  addCreaseLines(rim, 40);
  tableGroup.add(rim);
}

const felt = new THREE.Mesh(
  new THREE.PlaneGeometry(4.45, 2.72),
  toonMat({ map: casinoFeltTex() })
);
felt.rotation.x = -Math.PI / 2;
felt.position.set(1.25, TABLE_Y + 0.015, 0);
felt.receiveShadow = true;
tableGroup.add(felt);

// Roulette wheel (left side)
const WHEEL_X = -1.95, WHEEL_Z = 0.0, WHEEL_Y = TABLE_Y + 0.14;
const wheelGroup = new THREE.Group();
wheelGroup.position.set(WHEEL_X, WHEEL_Y, WHEEL_Z);
tableGroup.add(wheelGroup);

const bowlRim = new THREE.Mesh(
  new THREE.CylinderGeometry(1.52, 1.42, 0.34, 42),
  toonMat({ color: 0x85371e })
);
bowlRim.position.y = 0.02;
bowlRim.castShadow = true;
bowlRim.receiveShadow = true;
addInkOutline(bowlRim, 1.03);
wheelGroup.add(bowlRim);

const brassRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.085, 10, 42), goldMat);
brassRing.rotation.x = Math.PI / 2;
brassRing.position.y = 0.20;
addInkOutline(brassRing, 1.12);
wheelGroup.add(brassRing);

const rotorGroup = new THREE.Group();
rotorGroup.position.y = 0.20;
wheelGroup.add(rotorGroup);

const wheelDisk = new THREE.Mesh(
  new THREE.CylinderGeometry(1.36, 1.36, 0.06, 48),
  toonMat({ map: rouletteWheelTex() })
);
wheelDisk.receiveShadow = true;
rotorGroup.add(wheelDisk);

const turretBase = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 16), goldMat);
turretBase.position.y = 0.18;
addInkOutline(turretBase, 1.08);
rotorGroup.add(turretBase);

const turretCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), goldMat);
turretCap.position.y = 0.36;
addInkOutline(turretCap, 1.12);
rotorGroup.add(turretCap);

for (let i = 0; i < 4; i++) {
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 8), goldMat);
  arm.rotation.z = Math.PI / 2;
  arm.rotation.y = (i * Math.PI) / 2;
  arm.position.y = 0.19;
  rotorGroup.add(arm);
}

// Exact pocket #7 RED local center (verified!)
const SEVEN_LOCAL_ANGLE = pocketAngle(7);
const sevenLocal = new THREE.Vector3(Math.cos(SEVEN_LOCAL_ANGLE) * 0.683, 0.095, -Math.sin(SEVEN_LOCAL_ANGLE) * 0.683);

const winGlow = new THREE.Mesh(
  new THREE.TorusGeometry(0.115, 0.032, 8, 18),
  new THREE.MeshBasicMaterial({ color: 0xfff052, transparent: true, opacity: 0.0 })
);
winGlow.rotation.x = Math.PI / 2;
winGlow.position.set(sevenLocal.x, 0.145, sevenLocal.z);
rotorGroup.add(winGlow);

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.088, 16, 16),
  toonMat({ color: 0xffffff })
);
ball.castShadow = true;
addInkOutline(ball, 1.18);
scene.add(ball);

// =========================================================================
// CHIP MOUNTAIN + 120 EXPLODING CHIPS & CONFETTI
// =========================================================================
const chipMats = [
  toonMat({ map: chipTex("#f02b36", "#ffffff") }),
  toonMat({ map: chipTex("#f7cb45", "#1c1a22") }),
  toonMat({ map: chipTex("#292630", "#ffe866") }),
];
const chipGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.055, 16);

const chipMountain = new THREE.Group();
for (const [sx, sz, count, mIdx] of [
  [0, 0, 10, 0], [0.34, 0.08, 8, 1], [-0.32, 0.12, 9, 0], [0.16, -0.28, 7, 2],
  [-0.18, -0.26, 8, 1], [0.44, -0.22, 6, 0], [-0.44, -0.18, 5, 2], [0.02, 0.30, 6, 1],
]) {
  for (let i = 0; i < count; i++) {
    const ch = new THREE.Mesh(chipGeo, chipMats[mIdx]);
    ch.position.set(sx + (i % 2 === 0 ? 0.008 : -0.008), 0.028 + i * 0.057, sz);
    ch.castShadow = true;
    addInkOutline(ch, 1.07);
    chipMountain.add(ch);
  }
}
chipMountain.position.set(1.25, TABLE_Y + 0.02, 1.25);
tableGroup.add(chipMountain);

const burstItems = [];
const bRand = rng(2026);
const confColors = [0xffe84f, 0xff2e42, 0x4af2ff, 0xff9e32, 0xffffff];
const confGeo = new THREE.PlaneGeometry(0.20, 0.11);
for (let i = 0; i < 120; i++) {
  const isChip = i < 58;
  const mesh = isChip
    ? new THREE.Mesh(chipGeo, chipMats[i % 3])
    : new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: confColors[i % confColors.length], side: THREE.DoubleSide }));
  if (isChip) addInkOutline(mesh, 1.08);
  mesh.visible = false;
  scene.add(mesh);
  const ang = bRand() * Math.PI * 2;
  const spd = 1.6 + bRand() * 4.6;
  burstItems.push({
    mesh,
    origin: new THREE.Vector3(lerp(0.6, 1.8, bRand()), TABLE_Y + 0.38, lerp(0.1, 0.8, bRand())),
    vx: Math.cos(ang) * spd,
    vy: 3.6 + bRand() * 5.4,
    vz: Math.sin(ang) * spd * 0.72,
    rx: (bRand() - 0.5) * 14, ry: (bRand() - 0.5) * 14, rz: (bRand() - 0.5) * 14,
    delay: Math.floor(bRand() * 9),
  });
}

// =========================================================================
// REUSABLE 3D ARTICULATED CAST (HUMANS + ANIMALS COEXISTING!)
// =========================================================================
const hero = createHumanoid3D({ outfit: "tuxedo" });
hero.group.scale.setScalar(1.22);
hero.group.position.set(1.25, 0, 2.25);
scene.add(hero.group);

// Attach 3D leather briefcase ($135K) right in front of hero's chest (visible when hugging!)
const briefcase = createBriefcase3D();
briefcase.position.set(0, 0.36, 0.42);
hero.rig.spine.add(briefcase);

// Bear croupier (Reference Image 2 in true 3D!)
const bearDealer = createAnimal3D({ species: "bear", isDealer: true, vestColor: 0x261d26 });
bearDealer.group.scale.setScalar(1.28);
bearDealer.group.position.set(-1.15, 0, -2.08);
scene.add(bearDealer.group);

// Deer fan (Reference deer video homage in true 3D!)
const deerFan = createAnimal3D({ species: "deer", vestColor: 0x2c5c5c });
deerFan.group.scale.setScalar(1.24);
deerFan.group.position.set(-2.65, 0, -1.78);
scene.add(deerFan.group);

// Worker cap & glasses humanoid (EXACT Reference Image 1 in true 3D!)
const capGuy = createHumanoid3D({ outfit: "worker_cap" });
capGuy.group.scale.setScalar(1.18);
capGuy.group.position.set(1.92, 0, -1.95);
capGuy.group.rotation.y = -0.30;
scene.add(capGuy.group);

// Fox spectator
const foxFan = createAnimal3D({ species: "fox", vestColor: 0xd19822 });
foxFan.group.scale.setScalar(1.18);
foxFan.group.position.set(0.55, 0, -2.25);
scene.add(foxFan.group);

// Screen-space comic FX overlay (subtle suspense vignette + victory speedlines + brief gold flash)
const fxCanvas = document.createElement("canvas");
fxCanvas.width = W; fxCanvas.height = H;
const fxTex = new THREE.CanvasTexture(fxCanvas);
fxTex.colorSpace = THREE.SRGBColorSpace;
const fxScene = new THREE.Scene();
const fxCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
fxScene.add(new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({ map: fxTex, transparent: true })
));

function drawFX(f) {
  const g = fxCanvas.getContext("2d");
  g.clearRect(0, 0, W, H);
  if (f >= 270 && f <= 333) {
    const p = smoothstep(270, 298, f);
    const grd = g.createRadialGradient(W / 2, H / 2, 185, W / 2, H / 2, 740);
    grd.addColorStop(0, "rgba(0,0,0,0)");
    grd.addColorStop(1, `rgba(20,0,12,${0.40 * p})`);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
  }
  if (f >= 334 && f <= 342) {
    const a = 1 - (f - 334) / 8;
    g.fillStyle = `rgba(255, 236, 130, ${0.38 * a})`;
    g.fillRect(0, 0, W, H);
  }
  if (f >= 334) {
    g.save();
    g.translate(W / 2, H * 0.42);
    g.strokeStyle = `rgba(255, 236, 100, ${0.26 + 0.08 * Math.sin(f * 0.8)})`;
    g.lineWidth = 6;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + f * 0.012;
      g.beginPath();
      g.moveTo(Math.cos(ang) * 290, Math.sin(ang) * 290);
      g.lineTo(Math.cos(ang) * 760, Math.sin(ang) * 760);
      g.stroke();
    }
    g.restore();
  }
  fxTex.needsUpdate = true;
}

// =========================================================================
// MAIN DETERMINISTIC RENDER LOOP (f = 0..389)
// =========================================================================
function renderFrame(f) {
  const mouth = mouthForFrame(f, SPEECH_WINDOWS);

  // Subtle living casino lights & floating dust motes
  chandGroup.rotation.y = f * 0.009;
  warmFill.intensity = f >= 334 ? 4.4 + Math.sin(f * 0.7) * 0.8 : 3.2;
  redRim.intensity = 2.2 + Math.sin(f * 0.25) * 0.4 + (f >= 334 ? 1.8 * Math.abs(Math.sin(f * 0.6)) : 0);
  for (const d of dustMotes) {
    d.m.position.y = d.by + Math.sin(f * d.sp + d.ph) * 0.35;
    d.m.position.x = d.bx + Math.cos(f * d.sp * 0.7 + d.ph) * 0.25;
  }

  // ---- ROULETTE WHEEL & BALL PHYSICS ----
  let wheelAngle = 0;
  if (f < 270) wheelAngle = f * 0.22;
  else if (f < 334) {
    const p = (f - 270) / 64;
    wheelAngle = 270 * 0.22 + 64 * 0.22 * (p - 0.38 * p * p);
  } else {
    wheelAngle = 270 * 0.22 + 64 * 0.22 * 0.62 + (f - 334) * 0.04;
  }
  rotorGroup.rotation.y = wheelAngle;
  rotorGroup.updateMatrixWorld(true);
  const targetSevenWorld = sevenLocal.clone().applyMatrix4(rotorGroup.matrixWorld);

  if (f < 260) {
    const bAng = -f * 0.46;
    ball.position.set(WHEEL_X + Math.cos(bAng) * 1.22, WHEEL_Y + 0.30, WHEEL_Z + Math.sin(bAng) * 1.22);
  } else if (f < 320) {
    const p = (f - 260) / 60;
    const ep = easeOutCubic(p);
    const orbitR = lerp(1.20, 0.683, ep);
    const bAng = -260 * 0.46 - ep * Math.PI * 5.2;
    const bounce = p > 0.35 ? Math.abs(Math.sin(p * Math.PI * 7)) * (1 - p) * 0.22 : 0;
    const orbitPos = new THREE.Vector3(
      WHEEL_X + Math.cos(bAng) * orbitR,
      WHEEL_Y + 0.29 + bounce,
      WHEEL_Z + Math.sin(bAng) * orbitR
    );
    const lockT = smoothstep(0.62, 1.0, p);
    ball.position.copy(orbitPos).lerp(targetSevenWorld, lockT);
    ball.position.y += bounce * (1 - lockT);
  } else {
    ball.position.copy(targetSevenWorld);
    if (f <= 327) {
      ball.position.y += Math.abs(Math.sin((f - 320) * 0.9)) * (1 - (f - 320) / 7) * 0.08;
    }
  }
  winGlow.material.opacity = f >= 316 ? 0.60 + 0.40 * Math.sin(f * 0.55) : 0;

  // ---- CHIP MOUNTAIN SLIDE ----
  if (f < 94) {
    chipMountain.visible = true;
    chipMountain.position.set(1.25, TABLE_Y + 0.02, 1.25);
  } else if (f < 134) {
    const p = easeOutCubic((f - 94) / 40);
    chipMountain.visible = true;
    chipMountain.position.set(1.25, TABLE_Y + 0.02, lerp(1.25, 0.55, p));
    chipMountain.rotation.x = Math.sin(p * Math.PI) * -0.05;
  } else if (f < 334) {
    chipMountain.visible = true;
    chipMountain.position.set(1.25, TABLE_Y + 0.02, 0.55);
    chipMountain.rotation.x = 0;
  } else {
    chipMountain.visible = false;
  }

  // ---- CLIMAX EXPLOSION (120 chips/confetti with real gravity + spin!) ----
  for (const item of burstItems) {
    if (f < 334 + item.delay) { item.mesh.visible = false; continue; }
    const dt = (f - (334 + item.delay)) / FPS;
    item.mesh.visible = true;
    item.mesh.position.set(
      item.origin.x + item.vx * dt,
      Math.max(0.08, item.origin.y + item.vy * dt - 4.8 * dt * dt),
      item.origin.z + item.vz * dt
    );
    item.mesh.rotation.set(item.rx * dt, item.ry * dt, item.rz * dt);
  }

  // ---- ARTICULATED 3D CHARACTER ANIMATION (anticipation, squash-stretch, real limb bends!) ----
  const isReacting = f >= 132 && f < 180;
  const isTense = f >= 270 && f < 334;
  const isWin = f >= 334;

  // Hero animations
  const breath = Math.sin(f * 0.16) * 0.028;
  const pushP = f >= 90 && f < 132 ? easeOutCubic((f - 90) / 36) : 0;
  const winBounce = isWin ? Math.abs(Math.sin((f - 334) * 0.28)) : 0;
  const heroJump = isWin ? winBounce * 0.72 : 0;
  const heroSquash = isWin ? 1.0 + (winBounce - 0.5) * 0.14 : 1.0 + breath;

  hero.group.visible = true;
  hero.group.rotation.y = f < 90 ? lerp(0.18, -0.14, f / 89) : f < 132 ? Math.PI : 0.0;
  hero.group.position.set(1.25, 0, isWin ? 2.0 : 2.25);
  briefcase.visible = f < 90;

  let hPose = {
    jumpY: heroJump,
    squash: heroSquash,
    torsoLean: 0,
    torsoTwist: Math.sin(f * 0.09) * 0.06,
    headYaw: Math.sin(f * 0.07) * 0.10,
    headPitch: Math.sin(f * 0.12) * 0.04,
    headRoll: Math.sin(f * 0.08) * 0.05,
    expr: "smug",
    mouthOpen: mouth,
    blink: !isTense && !isWin && isBlinking(f, 70, 8),
    lookX: 0, lookY: 0,
    sweatPhase: 0,
    alertPop: 0,
  };

  if (f < 90) {
    // Shot 1: Articulated hug around the 3D leather briefcase!
    hPose.lShoulder = [-0.85, 0.35, 0.28];
    hPose.lElbow = [-1.15, 0.0, -0.45];
    hPose.rShoulder = [-0.85, -0.35, -0.28];
    hPose.rElbow = [-1.15, 0.0, 0.45];
    hPose.headYaw = Math.sin(f * 0.065) * 0.14;
    hPose.mouthOpen = mouth * 0.55;
    hPose.expr = "smug";
  } else if (f < 132) {
    // Shot 2: Leaning forward & shoving the mountain of chips with both arms!
    const anticip = f < 97 ? -(97 - f) * 0.04 : 0;
    hPose.torsoLean = 0.28 * pushP + anticip;
    hPose.lShoulder = [-1.35 * pushP, 0.15, 0.18];
    hPose.lElbow = [-0.35 * (1 - pushP), 0, 0];
    hPose.rShoulder = [-1.35 * pushP, -0.15, -0.18];
    hPose.rElbow = [-0.35 * (1 - pushP), 0, 0];
    hPose.lHip = [-0.22 * pushP, 0, 0.05];
    hPose.lKnee = 0.32 * pushP;
    hPose.expr = "determined";
  } else if (isTense) {
    // Shot 5B: Extreme sweaty tense close-up! Eyes track the spinning ball!
    hPose.expr = "sweat_tense";
    hPose.sweatPhase = ((f - 270) * 0.048) % 1.0;
    hPose.lookX = Math.sin(f * 0.55) * 0.9;
    hPose.lookY = 0.25;
    hPose.headRoll = Math.sin(f * 1.4) * 0.04;
    hPose.lShoulder = [-0.35, 0, 0.35];
    hPose.rShoulder = [-0.35, 0, -0.35];
  } else if (isWin) {
    // Shot 6: Huge ecstatic jump with bent knees & arms thrown wide OUT & UP to the sky!
    hPose.expr = "ecstatic";
    hPose.lShoulder = [0.0, 0, -2.55];
    hPose.lElbow = [-0.15, 0, 0];
    hPose.rShoulder = [0.0, 0, 2.55];
    hPose.rElbow = [-0.15, 0, 0];
    hPose.lHip = [-0.55 * winBounce, 0, 0.14];
    hPose.lKnee = 0.95 * winBounce;
    hPose.rHip = [-0.55 * winBounce, 0, -0.14];
    hPose.rKnee = 0.95 * winBounce;
    hPose.alertPop = easeOutBack(clamp((f - 334) / 9));
  }
  hero.setPose(hPose);

  // Crowd reaction pop (with overshoot & real backward flinch!)
  const reactPop = isReacting ? easeOutBack(clamp((f - 132) / 8)) : 0;
  const winPop = isWin ? easeOutBack(clamp((f - 334) / 9)) : 0;
  const crowdAlert = isReacting ? reactPop : winPop;

  bearDealer.setPose({
    jumpY: isWin ? Math.abs(Math.sin((f - 330) * 0.26)) * 0.45 : isReacting ? Math.sin(reactPop * Math.PI) * 0.18 : 0,
    squash: 1 + Math.sin(f * 0.15 + 1) * 0.03 + (isReacting ? 0.10 : 0),
    torsoLean: isReacting ? -0.16 : f >= 180 && f < 260 ? 0.14 : 0,
    headYaw: f >= 180 && f < 270 ? -0.35 : 0.18,
    headRoll: Math.sin(f * 0.08 + 1) * 0.04,
    lShoulder: isWin || isReacting ? [0, 0, 2.5] : [0.05, 0, 0.22],
    rShoulder: isWin || isReacting ? [0, 0, -2.5] : f >= 180 && f < 260 ? [-0.95, 0, -0.45] : [0.05, 0, -0.22],
    expr: isWin ? "ecstatic" : isReacting ? "shock" : f >= 180 ? "focused" : "deadpan",
    blink: !isReacting && !isWin && isBlinking(f, 84, 21),
    lookX: f >= 180 && f < 270 ? -0.55 : 0.18,
    alertPop: crowdAlert,
  });

  deerFan.setPose({
    jumpY: isWin ? Math.abs(Math.sin((f - 332) * 0.28)) * 0.48 : 0,
    squash: 1 + Math.sin(f * 0.17 + 2) * 0.03,
    torsoLean: isReacting ? -0.14 : 0,
    headYaw: 0.35,
    lShoulder: isWin || isReacting ? [0, 0, 2.45] : [0.05, 0, 0.22],
    rShoulder: isWin || isReacting ? [0, 0, -2.45] : [0.05, 0, -0.22],
    expr: isWin ? "ecstatic" : isReacting ? "shock" : "deadpan",
    blink: !isReacting && !isWin && isBlinking(f, 68, 42),
    lookX: 0.35,
    alertPop: isReacting ? reactPop : 0,
  });

  foxFan.setPose({
    jumpY: isWin ? Math.abs(Math.sin((f - 335) * 0.30)) * 0.44 : 0,
    squash: 1 + Math.sin(f * 0.19 + 3) * 0.03,
    headYaw: Math.sin(f * 0.08 + 2) * 0.12,
    lShoulder: isWin || isReacting ? [0, 0, 2.55] : [0.05, 0, 0.22],
    rShoulder: isWin || isReacting ? [0, 0, -2.55] : [0.05, 0, -0.22],
    expr: isWin ? "ecstatic" : isReacting ? "shock" : "focused",
    blink: !isReacting && !isWin && isBlinking(f, 92, 33),
    alertPop: isReacting ? reactPop : 0,
  });

  capGuy.setPose({
    jumpY: isWin ? Math.abs(Math.sin((f - 336) * 0.27)) * 0.42 : 0,
    squash: 1 + Math.sin(f * 0.16 + 0.5) * 0.03,
    headYaw: -0.25 + Math.sin(f * 0.07) * 0.08,
    lShoulder: isWin || isReacting ? [-2.55, 0, 0.28] : [0.05, 0, 0.18],
    rShoulder: isWin || isReacting ? [-2.55, 0, -0.28] : [0.05, 0, -0.18],
    expr: isWin ? "ecstatic" : isReacting ? "shock" : "deadpan",
    blink: !isReacting && !isWin && isBlinking(f, 76, 15),
    alertPop: isReacting ? reactPop : 0,
  });

  // =========================================================================
  // 6 CINEMATIC CAMERA MOVES (shot-director rules: real 3D parallax, rolls, zero repeats!)
  // =========================================================================
  camera.rotation.order = "YXZ";
  let camRoll = 0;

  if (f < 90) {
    // Shot 1: Smooth 3D ORBIT around hero hugging the 3D leather briefcase!
    const p = easeInOutCubic(f / 89);
    const orb = lerp(-0.24, 0.22, p);
    const rad = lerp(4.35, 3.85, p);
    camera.fov = lerp(42, 39, p);
    camera.position.set(1.25 + Math.sin(orb) * rad, lerp(2.40, 2.28, p), 2.25 + Math.cos(orb) * rad);
    camera.lookAt(1.25, 2.02, 2.25);
  } else if (f < 132) {
    // Shot 2: Dynamic 3/4 tracking hero leaning in and pushing chips onto RED!
    const p = easeOutCubic((f - 90) / 42);
    camera.fov = 44;
    camera.position.set(lerp(4.2, 3.45, p), lerp(3.25, 2.95, p), lerp(3.4, 2.85, p));
    camera.lookAt(1.15, 1.85, 1.15);
  } else if (f < 180) {
    // Shot 3: Wide reaction shot (full Deer + Bear + Fox + CapGuy popping cleanly!)
    hero.group.visible = false;
    const p = easeOutCubic((f - 132) / 48);
    camera.fov = lerp(55, 50, p);
    camera.position.set(lerp(-0.1, 0.05, p), lerp(3.25, 2.85, p), lerp(7.6, 6.7, p));
    camera.lookAt(-0.15, 2.15, -2.0);
  } else if (f < 270) {
    // Shot 4: Spiral crane sweeping down over the spinning roulette wheel!
    hero.group.visible = false;
    const p = easeInOutCubic((f - 180) / 90);
    const ang = lerp(0.52, -0.22, p);
    const crR = lerp(5.6, 3.8, p);
    camera.fov = 43;
    camera.position.set(WHEEL_X + Math.sin(ang) * crR + 0.75, lerp(5.1, 4.25, p), WHEEL_Z + Math.cos(ang) * crR);
    camera.lookAt(lerp(-0.85, WHEEL_X, p), TABLE_Y + 0.25, -0.15);
  } else if (f < 298) {
    // Shot 5A: Macro tracking the ivory ball bouncing past red/black pockets
    hero.group.visible = false;
    const p = easeOutCubic((f - 270) / 28);
    camera.fov = lerp(38, 34, p);
    camera.position.set(
      lerp(WHEEL_X + 0.1, ball.position.x * 0.52 + WHEEL_X * 0.48, p),
      lerp(4.05, 3.65, p),
      lerp(1.85, ball.position.z * 0.35 + 1.65, p)
    );
    camera.lookAt(lerp(WHEEL_X, ball.position.x, 0.72), WHEEL_Y + 0.24, lerp(WHEEL_Z, ball.position.z, 0.72));
  } else if (f < 316) {
    // Shot 5B: Extreme tense close-up on 3D hero sweating + 4° DUTCH ROLL (DEAD SILENCE!)
    const p = (f - 298) / 18;
    const shake = Math.sin(f * 2.6) * 0.018;
    camera.fov = lerp(36, 33, p);
    camera.position.set(1.25 + shake, 2.50, lerp(5.95, 5.55, p));
    camera.lookAt(1.25, 2.42, 2.25);
    camRoll = lerp(0.0, 0.07, p); // ~4 degree tense Dutch tilt!
  } else if (f < 334) {
    // Shot 5C: Macro locked straight onto #7 RED as ball settles in!
    hero.group.visible = false;
    const p = easeOutCubic((f - 316) / 18);
    camera.fov = 33;
    camera.position.set(
      lerp(WHEEL_X, targetSevenWorld.x, 0.75 + 0.2 * p),
      lerp(3.25, targetSevenWorld.y + 1.55, 0.72),
      lerp(1.5, targetSevenWorld.z + 0.85, 0.72)
    );
    camera.lookAt(targetSevenWorld.x, targetSevenWorld.y + 0.04, targetSevenWorld.z);
  } else {
    // Shot 6: Low-angle triumphant wide celebration + recoil shake!
    const p = easeOutCubic((f - 334) / 55);
    const shake = f < 344 ? (1 - (f - 334) / 10) * 0.14 * Math.sin(f * 3.4) : 0;
    camera.fov = lerp(48, 52, p);
    camera.position.set(lerp(0.25, 0.0, p) + shake, lerp(2.25, 2.85, p), lerp(7.8, 8.9, p));
    camera.lookAt(0.10, 2.35, -0.2);
  }

  if (camRoll !== 0) camera.rotation.z += camRoll;
  camera.updateProjectionMatrix();

  drawFX(f);
  renderer.autoClear = true;
  renderer.render(scene, camera);
  renderer.autoClear = false;
  renderer.render(fxScene, fxCam);
}

window.__RENDER_FRAME__ = renderFrame;
window.__TOTAL_FRAMES__ = TOTAL_FRAMES;
window.__READY__ = true;
renderFrame(0);

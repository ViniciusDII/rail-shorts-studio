// Dedicated 1080x1920 poster/thumbnail render using the EXACT 3D toon models from the video!
// Imports createProChar3D (rig3d_pro.js), CAST (cast.js), casino_props_3d.js so the cover
// is 100% faithful to the actual video art style.

import * as THREE from "./lib/three.module.js";
import { CAST, withOutfit } from "/studio_kit/cast.js";
import { createProChar3D, toonMat, addOutline } from "/studio_kit/rig3d_pro.js";
import {
  pocketAngle, rouletteWheelTex, casinoWallTex, casinoCarpetTex, chipTex, createBriefcase3D,
} from "/studio_assets/casino_props_3d.js";

const W = 1080, H = 1920;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a132c);
scene.fog = new THREE.FogExp2(0x3a132c, 0.025);

const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 100);
camera.position.set(0.0, 2.38, 8.9);
camera.lookAt(0.0, 2.05, 0.4);

// Dramatic poster lighting: bright warm golden key + crisp cyan rim + warm backlight sunburst!
scene.add(new THREE.HemisphereLight(0xfff4df, 0x7d2e4c, 1.35));

const keyLight = new THREE.DirectionalLight(0xffeed0, 1.65);
keyLight.position.set(4.5, 9.0, 9.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
scene.add(keyLight);

const cyanRim = new THREE.DirectionalLight(0x52ebff, 1.05);
cyanRim.position.set(-7.5, 6.0, -3.5);
scene.add(cyanRim);

const goldBack = new THREE.PointLight(0xffcf54, 4.2, 18);
goldBack.position.set(0, 3.6, -1.2);
scene.add(goldBack);

// Radial sunburst backdrop texture behind the roulette wheel!
function makeSunburstTex() {
  const S = 1024;
  const c = document.createElement("canvas"); c.width = S; c.height = S;
  const g = c.getContext("2d");
  const bg = g.createRadialGradient(S / 2, S * 0.44, 40, S / 2, S * 0.44, S * 0.65);
  bg.addColorStop(0.0, "#ffcf54");
  bg.addColorStop(0.28, "#d93254");
  bg.addColorStop(0.65, "#4c1532");
  bg.addColorStop(1.0, "#1d0b1e");
  g.fillStyle = bg; g.fillRect(0, 0, S, S);

  // Subtle cartoon rays
  g.save();
  g.translate(S / 2, S * 0.44);
  for (let i = 0; i < 16; i++) {
    g.rotate((Math.PI * 2) / 16);
    g.fillStyle = "rgba(255, 224, 110, 0.14)";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-42, -S * 0.8);
    g.lineTo(42, -S * 0.8);
    g.closePath();
    g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const backdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 18),
  new THREE.MeshBasicMaterial({ map: makeSunburstTex(), fog: false })
);
backdrop.position.set(0, 2.5, -5.2);
scene.add(backdrop);

// Subtle casino carpet floor anchoring characters
const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), toonMat({ map: casinoCarpetTex(5, 4) }));
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, 0.5);
floor.receiveShadow = true;
scene.add(floor);

// Giant tilted 3D Roulette Wheel looming behind the characters with #7 RED at dead top center!
const wheelGrp = new THREE.Group();
wheelGrp.position.set(0.0, 2.95, -2.15);
wheelGrp.rotation.x = Math.PI / 2 - 0.16; // face camera with slight dynamic tilt!
wheelGrp.scale.setScalar(1.92);
scene.add(wheelGrp);

const goldMat = toonMat({ color: 0xf4c84c });
const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.42, 0.34, 48), toonMat({ color: 0x85371e }));
addOutline(bowl, 1.035);
wheelGrp.add(bowl);

const bRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.09, 10, 48), goldMat);
bRing.rotation.x = Math.PI / 2;
bRing.position.y = 0.20;
addOutline(bRing, 1.12);
wheelGrp.add(bRing);

const rotor = new THREE.Group();
rotor.position.y = 0.20;
// Rotate rotor so pocket #7 RED sits cleanly right at the top (12 o'clock, under ALL IN!)
const sevenAng = pocketAngle(7);
rotor.rotation.y = Math.PI / 2 - sevenAng;
wheelGrp.add(rotor);

const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.06, 48), toonMat({ map: rouletteWheelTex() }));
rotor.add(disk);

const turret = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.34, 16), goldMat);
turret.position.y = 0.18;
addOutline(turret, 1.08);
rotor.add(turret);

// Glowing golden halo ring around pocket #7 RED
const sevenLocal = new THREE.Vector3(Math.cos(sevenAng) * 0.683, 0.10, -Math.sin(sevenAng) * 0.683);
const winHalo = new THREE.Mesh(
  new THREE.TorusGeometry(0.145, 0.04, 8, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff052 })
);
winHalo.rotation.x = Math.PI / 2;
winHalo.position.set(sevenLocal.x, 0.14, sevenLocal.z);
rotor.add(winHalo);

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), toonMat({ color: 0xffffff }));
ball.position.set(sevenLocal.x, 0.12, sevenLocal.z);
addOutline(ball, 1.18);
rotor.add(ball);

// =========================================================================
// REAL 3D VIDEO CHARACTERS (EXACT rig3d_pro.js models!)
// =========================================================================
// 1. Bear Gambler (hero right, desperate/shocked, gripping $135K briefcase!)
const bearSpec = {
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#e6242d", colors: { shirt: "#22202b" } }),
  beardStyle: "mustache", beardColor: "#3b2316",
};
const bearHero = createProChar3D(bearSpec);
const briefcase = createBriefcase3D();
briefcase.position.set(0.0, 1.02, 0.60);
briefcase.rotation.z = -0.04;
briefcase.scale.setScalar(1.08);
bearHero.upper.add(briefcase);

bearHero.setPose({
  x: 0.78, y: -0.02, z: 1.35,
  yaw: -0.16,
  squash: 1.02,
  headTilt: 0.04,
  armL: [-0.40, 1.10, 0.56],
  armR: [0.40, 1.10, 0.56],
  face: { expr: "desperate", phase: 0.28 },
});
scene.add(bearHero.group);

// 2. Boy Narrator (hero left, slightly behind Bear, excited/shocked gesturing toward Bear & briefcase!)
const boy = createProChar3D(CAST.human);
boy.setPose({
  x: -0.92, y: -0.18, z: 0.75,
  yaw: 0.24,
  lean: 0.05,
  squash: 1.02,
  headTilt: -0.04,
  armL: [-0.72, 1.98, 0.24],
  armR: [0.80, 1.66, 0.36],
  face: { expr: "excited", mouthOpen: 0.90, phase: 0.1 },
});
scene.add(boy.group);

// =========================================================================
// FLYING 3D CASINO CHIPS & BILLS (real video textures for dramatic depth!)
// =========================================================================
const chipMats = [
  toonMat({ map: chipTex("#f02b36", "#ffffff") }),
  toonMat({ map: chipTex("#f7cb45", "#1c1a22") }),
  toonMat({ map: chipTex("#292630", "#ffe866") }),
];
const chipGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.075, 20);
const chips = [
  [-1.55, 4.15, 1.35, 0.85, 0.5, 0.3, 0, 1.05],
  [1.58, 4.22, 1.15, -0.75, -0.6, 0.4, 1, 1.08],
  [-1.68, 2.95, 0.85, 0.55, 0.9, -0.3, 0, 0.90],
  [1.72, 3.05, 0.85, 0.95, -0.4, 0.2, 0, 0.95],
  [-1.25, 4.72, 0.45, 0.6, 0.3, -0.4, 1, 0.85],
  [1.25, 4.75, 0.45, -0.8, 0.4, 0.5, 2, 0.85],
  [-1.52, 0.92, 2.15, 1.1, 0.4, 0.5, 0, 0.92],
  [1.62, 0.82, 2.05, 0.9, -0.5, -0.3, 1, 0.92],
];
for (const [cx, cy, cz, rx, ry, rz, mi, sc] of chips) {
  const m = new THREE.Mesh(chipGeo, chipMats[mi]);
  m.position.set(cx, cy, cz);
  m.rotation.set(rx, ry, rz);
  m.scale.setScalar(sc);
  addOutline(m, 1.08);
  scene.add(m);
}

// Flying green cash bills
const billMat = toonMat({ color: 0x57d96c });
const billGeo = new THREE.BoxGeometry(0.42, 0.22, 0.025);
for (const [bx, by, bz, rx, ry, rz] of [
  [-1.62, 3.55, 1.45, 0.3, 0.2, 0.5],
  [1.62, 3.65, 1.40, -0.2, -0.3, -0.45],
  [-1.55, 1.65, 1.85, 0.4, -0.2, -0.6],
  [1.68, 1.95, 1.75, -0.35, 0.25, 0.55],
]) {
  const b = new THREE.Mesh(billGeo, billMat);
  b.position.set(bx, by, bz);
  b.rotation.set(rx, ry, rz);
  addOutline(b, 1.1);
  scene.add(b);
}

renderer.render(scene, camera);
window.__THUMB_READY__ = true;

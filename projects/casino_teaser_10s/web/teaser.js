// 10-SECOND CINEMA CASINO TEASER (720x1280 @ 30fps, 300 frames)
// Fusing sen-yapardin-blender-shorts-25d-cartoon + Rick-3000 reference techniques:
//  1. Realistic PBR world (mahogany clearcoat, brushed brass, emerald woven felt, velvet stanchions,
//     6 glowing 3D slot machines, 2-tier crystal chandelier, whiskey glasses, coffered ceiling)
//  2. ACESFilmicToneMapping + RoomEnvironment IBL reflections + PCFSoftShadowMap
//  3. Real planar MIRROR floor reflection (sen-yapardin wet() technique!)
//  4. Post-processing stack: RenderPass -> Soft Depth-of-Field (DofShader) -> UnrealBloomPass -> OutputPass
//  5. Approved 3D Toon Heroes (rig3d_pro.js)grounded with real shadows inside the realistic casino!
//  6. Continuous motion: characters NEVER freeze (breathing, blinks, gestures, head-tracks) &
//     camera NEVER sits still (5 dynamic shots with eased zoom punches + DoF focus pulls)!

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { CAST, withOutfit } from "/studio_kit/cast.js";
import { createProChar3D } from "/studio_kit/rig3d_pro.js";
import { pocketAngle, rouletteWheelTex, casinoFeltTex, chipTex, createBriefcase3D } from "/studio_assets/casino_props_3d.js";
import {
  mahoganyPBR, brassMat, chromeMat, marbleFloorPBR, casinoWallPBR, emeraldFeltPBR, leatherPBR,
  glowSignMat, createSlotMachine, createBarStool, createWhiskeyGlass, createVelvetStanchion, createRichChandelier,
} from "./pbr_casino.js";
import { clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic } from "/studio_kit/ease.js";

const W = 720, H = 1280, FPS = 30;

// =========================================================================
// RENDERER + ACES FILMIC + IBL ENVIRONMENT REFLECTIONS
// =========================================================================
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.90;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x160715);
scene.fog = new THREE.FogExp2(0x1a0818, 0.014);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.38;

const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 80);

// Rich high-contrast cinema lighting (saturated colors, deep velvety shadows, ZERO blown-out faces!)
scene.add(new THREE.HemisphereLight(0xffe4c4, 0x3b1228, 0.56));

const keySun = new THREE.DirectionalLight(0xffdca8, 1.12);
keySun.position.set(4.5, 9.2, 7.2);
keySun.castShadow = true;
keySun.shadow.mapSize.set(2048, 2048);
keySun.shadow.camera.near = 1; keySun.shadow.camera.far = 28;
keySun.shadow.camera.left = -9; keySun.shadow.camera.right = 9;
keySun.shadow.camera.top = 9; keySun.shadow.camera.bottom = -9;
keySun.shadow.bias = -0.0004;
scene.add(keySun);

const cyanRim = new THREE.DirectionalLight(0x3adfff, 1.05);
cyanRim.position.set(-7.5, 6.2, -5.5);
scene.add(cyanRim);

const chandLight = new THREE.PointLight(0xffc966, 7.2, 20, 1.7);
chandLight.position.set(0.0, 5.4, 0.5);
scene.add(chandLight);

const tableSpot = new THREE.PointLight(0xffdca0, 4.4, 13, 1.7);
tableSpot.position.set(-0.2, 3.8, 0.6);
scene.add(tableSpot);

const magentaFill = new THREE.PointLight(0xff2e6e, 4.5, 16, 1.8);
magentaFill.position.set(-5.8, 3.2, -3.5);
scene.add(magentaFill);

const tealFill = new THREE.PointLight(0x28e8d0, 4.0, 16, 1.8);
tealFill.position.set(5.8, 3.2, -3.5);
scene.add(tealFill);

// =========================================================================
// REALISTIC PBR LAS VEGAS CASINO WORLD
// =========================================================================
const mahog = mahoganyPBR(1, 1);
const brass = brassMat(0.22);
const chrome = chromeMat();
const leather = leatherPBR();

// Reflective glossy marble-inlaid casino floor (sen-yapardin planar mirror wet() shader!)
const floorMat = marbleFloorPBR(7, 6);
const wetTarget = new THREE.WebGLRenderTarget(W / 2, H / 2);
const wetMirrorCam = new THREE.PerspectiveCamera();
const wetToScreen = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const wetUniforms = {
  wetMap: { value: wetTarget.texture },
  wetMatrix: { value: new THREE.Matrix4() },
};
floorMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, wetUniforms);
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nuniform mat4 wetMatrix; varying vec4 vWet; varying vec3 vWetAt;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 wPos = modelMatrix * vec4(transformed, 1.0); vWetAt = wPos.xyz; vWet = wetMatrix * wPos;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform sampler2D wetMap; varying vec4 vWet; varying vec3 vWetAt;")
    .replace("#include <opaque_fragment>", `
      vec2 wuv = vWet.xy / vWet.w;
      vec3 refl = vec3(0.0);
      float wsum = 0.0;
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.5235988;
        vec2 off = vec2(cos(a) * 0.004, sin(a) * 0.009);
        refl += min(texture2D(wetMap, wuv + off).rgb, vec3(3.0));
        wsum += 1.0;
      }
      float graze = pow(1.0 - abs(dot(normalize(cameraPosition - vWetAt), vec3(0.0, 1.0, 0.0))), 1.7);
      float reflAmt = clamp(0.14 + 0.34 * graze, 0.0, 0.48);
      outgoingLight = mix(outgoingLight * 0.92, refl / wsum, reflAmt);
      #include <opaque_fragment>`);
};
const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 24), floorMat);
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(floor);

// Detailed velvet-damask & mahogany walls
const backWallMat = casinoWallPBR(5, 1);
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.5), backWallMat);
backWall.position.set(0, 4.75, -7.8); backWall.receiveShadow = true;
scene.add(backWall);

for (const s of [-1, 1]) {
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(22, 9.5), casinoWallPBR(4, 1));
  sw.position.set(s * 9.5, 4.75, 0.5);
  sw.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  sw.receiveShadow = true; scene.add(sw);
}

// Coffered mahogany ceiling with recessed glowing amber downlights
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), mahoganyPBR(4, 4));
ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 8.2, 0);
scene.add(ceil);
for (const bx of [-5.2, -1.8, 1.8, 5.2]) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.45, 18), mahoganyPBR(1, 3));
  beam.position.set(bx, 7.98, 0); scene.add(beam);
}
const downMat = new THREE.MeshBasicMaterial({ color: 0xffdf96, toneMapped: false });
downMat.color.multiplyScalar(1.45);
for (const dx of [-3.5, 0, 3.5]) {
  for (const dz of [-4.2, -0.5, 3.2]) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 16), downMat);
    spot.position.set(dx, 8.15, dz); scene.add(spot);
  }
}

// Fluted brass & marble columns framing the back wall alcoves
const marbleCol = new THREE.MeshStandardMaterial({ color: 0x2c1424, roughness: 0.28, metalness: 0.16 });
for (const cx of [-7.0, -3.85, 3.85, 7.0]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 8.2, 20), marbleCol);
  col.position.set(cx, 4.1, -7.25); col.castShadow = true; scene.add(col);
  for (const cy of [0.22, 7.95]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.34, 20), brass);
    cap.position.set(cx, cy, -7.25); scene.add(cap);
  }
}

// Emissive Glowing Neon Signs (Bloom-driven ONLY — crisp rich saturation!)
const mainSign = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.95), glowSignMat("LAS VEGAS", "ALL IN • $135,300", "#ff3e62", "#18091a", 1.32));
mainSign.position.set(0, 5.18, -7.32); scene.add(mainSign);
const leftSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.02), glowSignMat("ROULETTE", "7 RED!", "#ffe054", "#180d1d", 1.28));
leftSign.position.set(-5.35, 4.85, -7.25); leftSign.rotation.y = 0.08; scene.add(leftSign);
const rightSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.02), glowSignMat("HIGH ROLLER", "JACKPOT", "#40f5d8", "#0c1d22", 1.28));
rightSign.position.set(5.35, 4.85, -7.25); rightSign.rotation.y = -0.08; scene.add(rightSign);

// Rich 2-tier crystal chandelier + subtle volumetric golden light cone
const chand = createRichChandelier(brass);
chand.position.set(0, 6.35, 0.25); scene.add(chand);

// Edge-faded volumetric chandelier light beam (zero hard diagonal cone edge!)
const volCone = new THREE.Mesh(
  new THREE.ConeGeometry(4.2, 6.8, 36, 1, true),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(0xffd875) } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 color; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
        float vertical = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float a = edge * vertical * 0.085;
        gl_FragColor = vec4(color, a);
      }`,
  })
);
volCone.position.set(0, 3.2, 0.25); scene.add(volCone);

// 6 Detailed 3D Slot Machines lining both sides!
const slotColors = ["#ff3858", "#ffbe2e", "#38e8ff"];
for (let i = 0; i < 3; i++) {
  const sl = createSlotMachine(mahog, brass, chrome, slotColors[i], i === 1 ? ["7", "7", "7"] : ["$", "7", "$"]);
  sl.position.set(-6.4 + i * 0.45, 0, -4.6 + i * 2.15);
  sl.rotation.y = Math.PI / 2 - 0.12;
  scene.add(sl);

  const sr = createSlotMachine(mahog, brass, chrome, slotColors[(i + 1) % 3], i === 0 ? ["7", "7", "7"] : ["$", "$", "7"]);
  sr.position.set(6.4 - i * 0.45, 0, -4.6 + i * 2.15);
  sr.rotation.y = -Math.PI / 2 + 0.12;
  scene.add(sr);
}

// VIP Velvet Stanchion Ropes framing the foreground corners for cinematic parallax!
scene.add(createVelvetStanchion(brass, [-3.4, 0, 3.2], [-2.0, 0, 3.85]));
scene.add(createVelvetStanchion(brass, [2.0, 0, 3.85], [3.4, 0, 3.2]));

// Plush Bar Stools around the edges
for (const [sx, sz] of [[-4.1, -0.8], [4.2, -0.7], [-3.8, 1.3], [4.0, 1.4]]) {
  const st = createBarStool(brass, 0xaa172d);
  st.position.set(sx, 0, sz); scene.add(st);
}

// =========================================================================
// HERO PBR ROULETTE TABLE (mahogany + padded leather rail + brass rim + micro-props!)
// =========================================================================
const TABLE_Y = 1.42;
const tBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, TABLE_Y, 2.85), mahog);
tBase.position.set(0.15, TABLE_Y / 2, 0);
tBase.castShadow = true; tBase.receiveShadow = true; scene.add(tBase);

// Padded leather edge rails around table perimeter
for (const sz of [-1.42, 1.42]) {
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 6.55, 14), leather);
  rail.rotation.z = Math.PI / 2; rail.position.set(0.15, TABLE_Y + 0.04, sz);
  rail.castShadow = true; scene.add(rail);
}
for (const sx of [-3.08, 3.38]) {
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.95, 14), leather);
  rail.rotation.x = Math.PI / 2; rail.position.set(sx, TABLE_Y + 0.04, 0);
  rail.castShadow = true; scene.add(rail);
}

// Woven emerald felt betting layout
const felt = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.58), emeraldFeltPBR(casinoFeltTex()));
felt.rotation.x = -Math.PI / 2; felt.position.set(1.12, TABLE_Y + 0.015, 0); felt.receiveShadow = true;
scene.add(felt);

// Whiskey glasses with ice on the right mahogany corner!
const g1 = createWhiskeyGlass(); g1.position.set(2.98, TABLE_Y + 0.02, 0.92); scene.add(g1);
const g2 = createWhiskeyGlass(); g2.position.set(2.74, TABLE_Y + 0.02, 1.08); scene.add(g2);

// Detailed metallic Roulette Bowl & Rotor
const WHEEL_X = -1.85, WHEEL_Y = TABLE_Y + 0.16, WHEEL_Z = 0;
const wheelGrp = new THREE.Group(); wheelGrp.position.set(WHEEL_X, WHEEL_Y, WHEEL_Z); scene.add(wheelGrp);
const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.38, 0.36, 48), mahog);
bowl.castShadow = true; bowl.receiveShadow = true; wheelGrp.add(bowl);
const bRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.088, 14, 48), brass);
bRing.rotation.x = Math.PI / 2; bRing.position.y = 0.21; wheelGrp.add(bRing);

const rotor = new THREE.Group(); rotor.position.y = 0.20; wheelGrp.add(rotor);
const disk = new THREE.Mesh(
  new THREE.CylinderGeometry(1.32, 1.32, 0.06, 56),
  new THREE.MeshStandardMaterial({ map: rouletteWheelTex(), roughness: 0.32, metalness: 0.18 })
);
rotor.add(disk);
const turret = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 24), brass);
turret.position.y = 0.19; rotor.add(turret);
for (let i = 0; i < 4; i++) {
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 8), brass);
  sp.rotation.z = Math.PI / 2; sp.rotation.y = (i * Math.PI) / 4; sp.position.y = 0.26;
  rotor.add(sp);
}

// Winning #7 RED glowing halo + ivory ceramic ball
const SEVEN_ANG = pocketAngle(7);
const sevenLocal = new THREE.Vector3(Math.cos(SEVEN_ANG) * 0.663, 0.095, -Math.sin(SEVEN_ANG) * 0.663);
const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe454, transparent: true, opacity: 0, toneMapped: false });
const winGlow = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.030, 10, 24), winGlowMat);
winGlow.rotation.x = Math.PI / 2; winGlow.position.set(sevenLocal.x, 0.145, sevenLocal.z);
rotor.add(winGlow);

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.088, 24, 24),
  new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0.0, clearcoat: 1.0 })
);
ball.castShadow = true; scene.add(ball);

// Chip Mountain (glossy tactile PBR chips!)
const chipMats = [
  new THREE.MeshStandardMaterial({ map: chipTex("#f02b36", "#ffffff"), roughness: 0.34, metalness: 0.12 }),
  new THREE.MeshStandardMaterial({ map: chipTex("#f7cb45", "#1c1a22"), roughness: 0.28, metalness: 0.36 }),
  new THREE.MeshStandardMaterial({ map: chipTex("#292630", "#ffe866"), roughness: 0.34, metalness: 0.16 }),
];
const chipGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.055, 20);
const chipMountain = new THREE.Group();
for (const [sx, sz, count, mIdx] of [
  [0, 0, 10, 0], [0.34, 0.08, 8, 1], [-0.32, 0.12, 9, 0],
  [0.16, -0.28, 7, 2], [-0.18, -0.26, 8, 1], [0.44, -0.22, 6, 0],
]) {
  for (let i = 0; i < count; i++) {
    const ch = new THREE.Mesh(chipGeo, chipMats[mIdx]);
    ch.position.set(sx + (i % 2 ? 0.008 : -0.008), 0.028 + i * 0.057, sz);
    ch.castShadow = true; ch.receiveShadow = true;
    chipMountain.add(ch);
  }
}
chipMountain.position.set(1.15, TABLE_Y + 0.02, 0.85);
scene.add(chipMountain);

// Floating golden dust motes drifting inside chandelier light beam!
let pSeed = 999;
const prnd = () => ((pSeed = (pSeed * 16807) % 2147483647) / 2147483647);
const dustCount = 130;
const dustBase = [];
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustBase.push([(prnd() - 0.5) * 8.0, 0.5 + prnd() * 5.8, (prnd() - 0.5) * 8.0, prnd() * Math.PI * 2]);
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dotC = document.createElement("canvas"); dotC.width = 64; dotC.height = 64;
const dg = dotC.getContext("2d");
const drad = dg.createRadialGradient(32, 32, 2, 32, 32, 30);
drad.addColorStop(0, "rgba(255,232,160,1)"); drad.addColorStop(1, "rgba(255,232,160,0)");
dg.fillStyle = drad; dg.fillRect(0, 0, 64, 64);
const dustMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dotC), size: 0.095, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending });
const dustPts = new THREE.Points(dustGeo, dustMat);
scene.add(dustPts);

// Deterministic jackpot chip + confetti burst (110 pieces!)
let bSeed = 4242;
const brand = () => ((bSeed = (bSeed * 1664525 + 1013904223) >>> 0) / 4294967296);
const burstItems = [];
const confGeo = new THREE.PlaneGeometry(0.18, 0.10);
const confCols = [0xffe84f, 0xff2e42, 0x4af2ff, 0xffaa32, 0xffffff];
for (let i = 0; i < 110; i++) {
  const isChip = i < 50;
  const m = isChip
    ? new THREE.Mesh(chipGeo, chipMats[i % 3])
    : new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: confCols[i % 5], side: THREE.DoubleSide }));
  m.visible = false; scene.add(m);
  const a = brand() * Math.PI * 2, sp = 1.5 + brand() * 4.4;
  burstItems.push({
    m, ox: lerp(-0.2, 1.4, brand()), oy: TABLE_Y + 0.45, oz: lerp(0.0, 0.9, brand()),
    vx: Math.cos(a) * sp, vy: 3.4 + brand() * 4.8, vz: Math.sin(a) * sp * 0.72,
    rx: (brand() - 0.5) * 14, ry: (brand() - 0.5) * 14, rz: (brand() - 0.5) * 14,
    delay: brand() * 0.25,
  });
}

// High-five comic star
const starC = document.createElement("canvas"); starC.width = 256; starC.height = 256;
const sg = starC.getContext("2d"); sg.translate(128, 128); sg.beginPath();
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2, r = i % 2 === 0 ? 108 : 48;
  if (i === 0) sg.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sg.lineTo(Math.cos(a) * r, Math.sin(a) * r);
}
sg.closePath(); sg.fillStyle = "#fff176"; sg.fill(); sg.lineWidth = 10; sg.strokeStyle = "#2a1e21"; sg.stroke();
const hfStar = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(starC), transparent: true }));
hfStar.visible = false; scene.add(hfStar);

// =========================================================================
// APPROVED 3D TOON CHARACTERS (Boy = ONLY human; all others = Animals in outfits!)
// =========================================================================
const boy = createProChar3D(CAST.human);
const bearHero = createProChar3D({
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#e6242d", colors: { shirt: "#22202b" } }),
  beardStyle: "mustache", beardColor: "#3b2316",
});
const briefcase = createBriefcase3D();
briefcase.position.set(0, 1.02, 0.58);
bearHero.upper.add(briefcase);

const deerDealer = createProChar3D({
  ...withOutfit(CAST.deer, { suitStyle: true, bowtieColor: "#f2c144", colors: { shirt: "#263b3a" } }),
  beardStyle: "mustache", beardColor: "#3b2316",
});
const ladyFox = createProChar3D({
  ...CAST.fox,
  colors: { ...CAST.fox.colors, shirt: "#d62442" },
  dressStyle: true, femaleHair: true, femaleHairColor: "#451923",
});
const bearFan = createProChar3D({
  ...withOutfit(CAST.bear, { suitStyle: true, bowtieColor: "#261e26", colors: { shirt: "#d99e26" } }),
  beardStyle: "mustache", beardColor: "#422818",
});
scene.add(boy.group, bearHero.group, deerDealer.group, ladyFox.group, bearFan.group);

// =========================================================================
// POST-PROCESSING COMPOSER: RenderPass -> Soft DoF -> UnrealBloom -> OutputPass
// (Separate depthTarget avoids framebuffer feedback loop in EffectComposer / SwiftShader!)
// =========================================================================
const depthTarget = new THREE.WebGLRenderTarget(W, H);
depthTarget.depthTexture = new THREE.DepthTexture(W, H);
const depthOnlyMat = new THREE.MeshBasicMaterial();

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const DofShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: depthTarget.depthTexture },
    res: { value: new THREE.Vector2(W, H) },
    near: { value: camera.near },
    far: { value: camera.far },
    focus: { value: 5.5 },
    amount: { value: 3.2 },
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth; uniform vec2 res; uniform float near, far, focus, amount; varying vec2 vUv;
    float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
    float coc(float d){ return clamp(abs(d - focus) / max(d, 0.5) * amount, 0.0, 6.5); }
    void main(){
      float d0 = lin(vUv);
      float c0 = coc(d0);
      if (c0 < 0.35) { gl_FragColor = texture2D(tDiffuse, vUv); return; }
      vec3 sum = texture2D(tDiffuse, vUv).rgb;
      float wsum = 1.0;
      for (int i = 0; i < 16; i++) {
        float r = sqrt((float(i) + 0.5) / 16.0);
        float a = float(i) * 2.39996;
        vec2 off = vec2(cos(a), sin(a)) * r * c0 / res;
        float w = 1.0 - 0.35 * r;
        sum += texture2D(tDiffuse, vUv + off).rgb * w;
        wsum += w;
      }
      gl_FragColor = vec4(sum / wsum, 1.0);
    }`,
};
const dofPass = new ShaderPass(DofShader);
composer.addPass(dofPass);

// Bloom ONLY hits true emissive neons/bulbs/slot screens/win halo (NEVER Boy's face or shoe soles!)
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.34, 1.18);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function drawDepthPass() {
  const fogWas = scene.fog;
  scene.fog = null;
  scene.overrideMaterial = depthOnlyMat;
  renderer.setRenderTarget(depthTarget);
  renderer.clear();
  renderer.render(scene, camera);
  scene.overrideMaterial = null;
  scene.fog = fogWas;
  renderer.setRenderTarget(null);
}

function drawMirrorFloor() {
  const at = new THREE.Vector3(), to = new THREE.Vector3(), up = new THREE.Vector3(), turn = new THREE.Matrix4();
  camera.updateMatrixWorld(true);
  at.setFromMatrixPosition(camera.matrixWorld);
  floor.visible = false;
  turn.extractRotation(camera.matrixWorld);
  to.set(0, 0, -1).applyMatrix4(turn).add(at);
  up.set(0, 1, 0).applyMatrix4(turn); up.y = -up.y;
  wetMirrorCam.position.set(at.x, -at.y, at.z);
  wetMirrorCam.up.copy(up);
  wetMirrorCam.lookAt(to.x, -to.y, to.z);
  wetMirrorCam.near = camera.near; wetMirrorCam.far = camera.far;
  wetMirrorCam.updateMatrixWorld(true);
  wetMirrorCam.projectionMatrix.copy(camera.projectionMatrix);
  wetMirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  wetUniforms.wetMatrix.value.copy(wetToScreen).multiply(wetMirrorCam.projectionMatrix).multiply(wetMirrorCam.matrixWorldInverse);
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.01)];
  renderer.setRenderTarget(wetTarget);
  renderer.clear();
  renderer.render(scene, wetMirrorCam);
  renderer.clippingPlanes = [];
  renderer.setRenderTarget(null);
  floor.visible = true;
}

// =========================================================================
// 10-SECOND NON-STOP TEASER CHOREOGRAPHY (300 frames @ 30fps)
// =========================================================================
function setZoom(baseFov, z) {
  camera.fov = 2 * Math.atan(Math.tan((baseFov * Math.PI) / 360) / z) * (180 / Math.PI);
  camera.updateProjectionMatrix();
}

function renderFrame(f) {
  const t = f / FPS;
  const blink = t > 0.35 && ((t % 2.8) < 0.095);
  const talk = 0.35 + 0.65 * Math.abs(Math.sin(t * 17));

  // World ambient motion (NEVER freezes!)
  chand.rotation.y = t * 0.25;
  chandLight.intensity = 7.0 + Math.sin(t * 5.2) * 0.65;
  magentaFill.intensity = 4.4 + Math.sin(t * 3.8) * 0.7;
  tealFill.intensity = 3.9 + Math.cos(t * 4.1) * 0.65;

  // Drifting golden dust motes
  for (let i = 0; i < dustCount; i++) {
    const [dx, dy, dz, ph] = dustBase[i];
    dustPos[i * 3] = dx + Math.sin(t * 0.6 + ph) * 0.22;
    dustPos[i * 3 + 1] = 0.5 + ((dy + t * 0.14) % 5.8);
    dustPos[i * 3 + 2] = dz + Math.cos(t * 0.5 + ph) * 0.22;
  }
  dustGeo.attributes.position.needsUpdate = true;

  // Spinning roulette wheel & ball physics (lands EXACTLY on #7 RED at t=7.45s!)
  const tDrop = 7.45;
  const wAng = t < tDrop ? t * 4.8 : tDrop * 4.8 + (t - tDrop) * 0.7;
  rotor.rotation.y = wAng;
  rotor.updateMatrixWorld(true);
  const targetSeven = sevenLocal.clone().applyMatrix4(rotor.matrixWorld);

  if (t < 6.40) {
    const ba = -t * 8.2;
    ball.position.set(WHEEL_X + Math.cos(ba) * 1.18, WHEEL_Y + 0.28, WHEEL_Z + Math.sin(ba) * 1.18);
  } else if (t < tDrop) {
    const p = clamp((t - 6.40) / (tDrop - 6.40));
    const ep = easeOutCubic(p);
    const rr = lerp(1.18, 0.663, ep);
    const ba = -6.40 * 8.2 - ep * Math.PI * 4.0;
    const bounce = p > 0.30 ? Math.abs(Math.sin(p * Math.PI * 6)) * (1 - p) * 0.18 : 0;
    const orb = new THREE.Vector3(WHEEL_X + Math.cos(ba) * rr, WHEEL_Y + 0.28 + bounce, WHEEL_Z + Math.sin(ba) * rr);
    ball.position.copy(orb).lerp(targetSeven, smoothstep(0.65, 1.0, p));
  } else {
    ball.position.copy(targetSeven);
  }
  winGlowMat.opacity = t >= tDrop - 0.12 ? 0.8 + 0.4 * Math.sin(t * 16) : 0;
  winGlowMat.color.setHex(0xffe652).multiplyScalar(1.6);

  // Chip mountain slide during Shot 2 (2.40..3.60s)
  if (t < 2.40) chipMountain.position.set(1.15, TABLE_Y + 0.02, 0.95);
  else if (t < 3.60) chipMountain.position.set(1.15, TABLE_Y + 0.02, lerp(0.95, 0.42, easeOutCubic((t - 2.40) / 1.2)));
  else if (t < 7.85) chipMountain.position.set(1.15, TABLE_Y + 0.02, 0.42);
  chipMountain.visible = t < 7.85;

  // Jackpot burst explosion at t=7.85s!
  for (const it of burstItems) {
    const dt = t - (7.85 + it.delay);
    if (dt < 0) { it.m.visible = false; continue; }
    it.m.visible = true;
    it.m.position.set(it.ox + it.vx * dt, Math.max(0.08, it.oy + it.vy * dt - 4.8 * dt * dt), it.oz + it.vz * dt);
    it.m.rotation.set(it.rx * dt, it.ry * dt, it.rz * dt);
  }

  // Background animals ALWAYS breathing, blinking, moving!
  const isShock = t >= 4.40 && t < 6.40;
  const isWin = t >= 7.85;
  const wBounce = isWin ? Math.abs(Math.sin((t - 7.85) * 10.5)) : 0;
  const bgBob = (ph) => Math.sin(t * 3.8 + ph) * 0.022;

  deerDealer.setPose({
    x: -1.15, z: -2.05,
    jump: isWin ? wBounce * 0.42 : 0,
    squash: 1 + bgBob(0),
    lean: Math.sin(t * 2.2) * 0.04,
    armL: isShock || isWin ? [-0.82, 2.05 + Math.sin(t * 10) * 0.08, 0.14] : [-0.70, 0.98 + Math.sin(t * 3.5) * 0.06, 0.12],
    armR: isShock || isWin ? [0.82, 2.05 + Math.cos(t * 10) * 0.08, 0.14] : [0.74, 1.24 + Math.sin(t * 4.5) * 0.10, 0.14],
    face: { expr: isWin ? "excited" : isShock ? "shocked" : "neutral", blink, phase: t },
  });
  ladyFox.setPose({
    x: 0.72, z: -2.18,
    jump: isWin ? Math.abs(Math.sin((t - 7.85) * 10.5 + 0.5)) * 0.46 : 0,
    squash: 1 + bgBob(1.1),
    lean: Math.cos(t * 2.5) * 0.04,
    armL: isShock || isWin ? [-0.82, 2.02 + Math.cos(t * 11) * 0.08, 0.14] : [-0.70, 0.98 + Math.cos(t * 3.2) * 0.05, 0.12],
    armR: isShock || isWin ? [0.82, 2.02 + Math.sin(t * 11) * 0.08, 0.14] : [0.70, 0.98 + Math.sin(t * 3.2) * 0.05, 0.12],
    face: { expr: isWin ? "happy" : isShock ? "shocked" : "curious", blink: ((t + 0.6) % 2.9) < 0.095, phase: t + 0.4 },
  });
  bearFan.setPose({
    x: 2.35, z: -1.85, yaw: -0.26,
    jump: isWin ? Math.abs(Math.sin((t - 7.85) * 10.5 + 1.0)) * 0.42 : 0,
    squash: 1 + bgBob(2.2),
    lean: Math.sin(t * 2.0 + 1) * 0.04,
    armL: isShock || isWin ? [-0.82, 2.02 + Math.sin(t * 9) * 0.08, 0.14] : [-0.70, 0.98, 0.12],
    armR: isShock || isWin ? [0.82, 2.02 + Math.cos(t * 9) * 0.08, 0.14] : [0.70, 0.98, 0.12],
    face: { expr: isWin ? "excited" : isShock ? "shocked" : "smug", blink: ((t + 1.2) % 3.1) < 0.095, phase: t + 0.8 },
  });

  boy.group.visible = false;
  bearHero.group.visible = true;
  briefcase.visible = false;
  hfStar.visible = false;

  // =========================================================================
  // 5 NON-STOP SHOTS (sen-yapardin pacing: creep + eased punch-ins + DoF!)
  // =========================================================================
  let focusTarget = new THREE.Vector3(0, 1.9, 2.0);
  let zoom = 1.0;

  if (t < 2.40) {
    // SHOT 1 (0.00-2.40s): HEROIC HOOK — Boy + Bear w/ $135K briefcase in reflective PBR casino!
    const k = t / 2.40;
    boy.group.visible = true;
    briefcase.visible = true;
    boy.setPose({
      x: -0.88, z: 2.05, yaw: 0.24,
      squash: 1 + Math.sin(t * 5.8) * 0.03,
      lean: 0.05 + Math.sin(t * 3.0) * 0.035,
      headTilt: Math.sin(t * 4.2) * 0.05,
      armL: [-0.74, 1.32 + Math.sin(t * 6.5) * 0.09, 0.18],
      armR: [0.82, 1.78 + Math.sin(t * 14.0) * 0.16, 0.30],
      face: { expr: "excited", mouthOpen: talk, blink, phase: t },
    });
    bearHero.setPose({
      x: 0.78, z: 2.25, yaw: -0.18,
      squash: 1 + Math.sin(t * 4.8 + 0.6) * 0.028,
      lean: -0.03 + Math.sin(t * 2.7) * 0.025,
      headTilt: Math.cos(t * 3.4) * 0.04,
      armL: [-0.36, 1.12, 0.56],
      armR: [0.36, 1.12, 0.56],
      face: { expr: t > 1.25 ? "desperate" : "smug", blink: ((t + 0.9) % 2.7) < 0.095, phase: t * 1.6 },
    });
    // Low hero orbit pushing inward + zoom punch on "ONE"!
    const ang = lerp(-0.20, 0.16, easeInOutCubic(k));
    const dist = lerp(8.35, 6.75, easeInOutCubic(k));
    camera.position.set(Math.sin(ang) * dist, lerp(1.88, 2.08, k), 2.15 + Math.cos(ang) * dist);
    camera.lookAt(0.0, 1.82, 1.0);
    focusTarget.set(0.0, 1.95, 2.15);
    zoom = 1.0 + 0.08 * k + 0.11 * easeOutCubic(clamp((t - 1.35) / 0.28));
    dofPass.uniforms.amount.value = 1.6;
  } else if (t < 4.40) {
    // SHOT 2 (2.40-4.40s): CRANE PULLBACK REVEALING FULL RICH CASINO + Bear pushing chips onto RED!
    const k = (t - 2.40) / 2.0;
    const pushP = easeOutCubic(clamp((t - 2.40) / 1.1));
    bearHero.setPose({
      x: 1.15, z: 2.15, yaw: Math.PI,
      lean: 0.18 * pushP + Math.sin(t * 4) * 0.02,
      squash: 1 + Math.sin(t * 5) * 0.02,
      armL: [-0.42, 1.28, 0.55],
      armR: [0.42, 1.28, 0.55],
      face: { expr: "smug", blink, phase: t },
    });
    camera.position.set(lerp(4.9, 3.6, easeInOutCubic(k)), lerp(2.85, 4.35, easeInOutCubic(k)), lerp(4.6, 6.6, easeInOutCubic(k)));
    camera.lookAt(0.0, 1.95, -0.4);
    focusTarget.set(0.65, 1.75, 0.25);
    zoom = 1.0 + 0.08 * k;
    dofPass.uniforms.amount.value = 1.4;
  } else if (t < 6.40) {
    // SHOT 3 (4.40-6.40s): FAST PUSH ON SHOCKED ANIMAL CROWD (Deer, Lady Fox, Bear Fan)!
    const k = (t - 4.40) / 2.0;
    bearHero.group.visible = false;
    camera.position.set(lerp(-0.45, 0.55, easeInOutCubic(k)), lerp(2.55, 2.38, k), lerp(6.9, 5.5, easeOutCubic(k)));
    camera.lookAt(0.55, 1.88, -2.05);
    focusTarget.set(0.65, 2.12, -2.12);
    zoom = 1.0 + 0.10 * k + 0.08 * easeOutCubic(clamp((t - 4.45) / 0.25));
    dofPass.uniforms.amount.value = 1.5;
  } else if (t < 7.85) {
    // SHOT 4 (6.40-7.85s): LOW MACRO GLIDING WITH IVORY BALL -> #7 RED LOCK!
    const k = (t - 6.40) / 1.45;
    bearHero.group.visible = false;
    const tx = t < tDrop ? lerp(WHEEL_X, ball.position.x, 0.65) : targetSeven.x;
    const tz = t < tDrop ? lerp(WHEEL_Z, ball.position.z, 0.65) : targetSeven.z;
    camera.position.set(lerp(WHEEL_X + 0.55, tx + 0.2, easeOutCubic(k)), lerp(3.45, 3.05, k), lerp(2.45, tz + 1.55, easeOutCubic(k)));
    camera.lookAt(tx, WHEEL_Y + 0.14, tz);
    focusTarget.set(tx, WHEEL_Y + 0.14, tz);
    zoom = 1.0 + 0.12 * easeOutCubic(k);
    dofPass.uniforms.amount.value = 1.6;
  } else {
    // SHOT 5 (7.85-10.00s): WHIP-PULLBACK JACKPOT EXPLOSION + Boy & Bear High-Five!
    const k = (t - 7.85) / 2.15;
    boy.group.visible = true;
    const hf = smoothstep(0.18, 0.38, k) * (1 - smoothstep(0.62, 0.78, k));
    boy.setPose({
      x: -1.02, z: 1.95,
      jump: k > 0.45 ? Math.abs(Math.sin((t - 7.85) * 10)) * 0.42 : 0,
      squash: 1 + Math.sin(t * 7) * 0.03,
      armL: [-0.76, k > 0.45 ? 2.65 : 1.35, 0.16],
      armR: hf > 0.05 ? [lerp(0.76, 1.00, hf), lerp(1.5, 2.25, hf), 0.28] : [0.80, 2.55, 0.22],
      face: { expr: "excited", mouthOpen: talk, blink: false, phase: t },
    });
    bearHero.setPose({
      x: 1.02, z: 1.95,
      jump: k > 0.45 ? Math.abs(Math.sin((t - 7.85) * 10 + 0.35)) * 0.40 : 0,
      squash: 1 + Math.sin(t * 7 + 0.4) * 0.03,
      armL: hf > 0.05 ? [lerp(-0.78, -1.00, hf), lerp(1.2, 2.25, hf), 0.28] : [-0.82, 2.18, 0.16],
      armR: [0.82, 2.18, 0.16],
      face: { expr: "excited", mouthOpen: 0.9, blink: false, phase: t },
    });
    if (hf > 0.65) {
      hfStar.visible = true;
      hfStar.position.set(0, 2.22, 2.48);
      hfStar.scale.setScalar(1.2 * hf);
    }
    camera.position.set(lerp(-0.35, 0.25, easeInOutCubic(k)), lerp(1.95, 2.38, easeOutCubic(k)), lerp(7.9, 9.2, easeOutCubic(k)));
    camera.lookAt(0, 1.92, 1.6);
    focusTarget.set(0, 1.95, 1.95);
    zoom = 1.0 + 0.06 * k;
    dofPass.uniforms.amount.value = 1.5;
  }

  setZoom(44, zoom);
  dofPass.uniforms.focus.value = camera.position.distanceTo(focusTarget);

  drawDepthPass();
  drawMirrorFloor();
  composer.render();
}

window.__TOTAL_FRAMES__ = 300;
window.__RENDER_FRAME__ = renderFrame;
window.__READY__ = true;
renderFrame(0);

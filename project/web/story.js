// Three.js toon-shaded 3D world: "Why Train Wheels Are Cone-Shaped" (15s, 450 frames @ 30fps)
import * as THREE from "three";
import {
  canyonCliff, ballast, woodTie, mesaSand, signTexture,
  toonGradient, cloudTexture, puffTexture, skyTexture,
} from "./paint.js";
import { drawStickman } from "./toon.js";
import { clamp, lerp, smoothstep, smootherstep, idle, blinkAt, camFromKeys, shake } from "./motion.js";

const W = 720, H = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#2a70d2");
scene.fog = new THREE.Fog("#4c8de0", 36, 175);

const camera = new THREE.PerspectiveCamera(48, W / H, 0.2, 420);
const grad = toonGradient();

// Helper to add dark ink outline mesh around solid 3D props
function addInkEdges(mesh, threshold = 28, color = 0x1a1522, opacity = 0.85) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })
  );
  mesh.add(line);
  return line;
}

// Lights
const hemi = new THREE.HemisphereLight("#cfe5ff", "#b86b42", 0.95);
scene.add(hemi);

const sun = new THREE.DirectionalLight("#fff1d6", 2.05);
sun.position.set(26, 38, 22);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 140;
sun.shadow.camera.left = -45;
sun.shadow.camera.right = 45;
sun.shadow.camera.top = 45;
sun.shadow.camera.bottom = -45;
sun.shadow.bias = -0.0005;
scene.add(sun);

const rim = new THREE.DirectionalLight("#6ba8ff", 0.55);
rim.position.set(-22, 18, -30);
scene.add(rim);

// ---- SKY DOME & CLOUDS ----
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(280, 24, 16),
  new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false })
);
scene.add(sky);

const cloudTex = cloudTexture(1);
const clouds = [];
const cloudCoords = [
  [-24, 34, -82, 34], [22, 42, -96, 40], [0, 28, -110, 44],
  [-48, 26, -65, 28], [46, 30, -58, 32], [-18, 44, -20, 30],
];
for (const [cx, cy, cz, sc] of cloudCoords) {
  const mat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, fog: false });
  const sp = new THREE.Sprite(mat);
  sp.position.set(cx, cy, cz);
  sp.scale.set(sc, sc * 0.5, 1);
  scene.add(sp);
  clouds.push({ sp, baseX: cx });
}

// ---- TRACK CURVE FUNCTION ----
// Straight along -Z from z=16 to z=-18, then curves gracefully to the RIGHT (+X) for z < -18
function trackPoint(s, laneOffset = 0) {
  // s in [-10 .. 70], s increases forward into the canyon (-Z then curving +X)
  if (s <= 18) {
    return {
      x: laneOffset,
      z: 10 - s,
      angle: 0, // facing -Z
    };
  }
  const R = 28 - laneOffset; // inner lane (negative offset) has slightly larger radius if offset < 0
  const theta = (s - 18) / 28; // base arc angle along centerline
  const cx = 28;
  const cz = -8;
  return {
    x: cx - Math.cos(theta) * (28 - laneOffset),
    z: cz - Math.sin(theta) * (28 - laneOffset),
    angle: -theta, // turns right (+X)
  };
}

// ---- CANYON & GROUND ----
// Left sandstone cliff wall (vibrant orange/red stripes, stepped natural ledges)
const cliffMat = new THREE.MeshToonMaterial({ map: canyonCliff(8, 3), gradientMap: grad });
const leftCliffGeo = new THREE.BoxGeometry(18, 46, 130);
const leftCliff = new THREE.Mesh(leftCliffGeo, cliffMat);
leftCliff.position.set(-20.5, 14, -26);
leftCliff.rotation.z = -0.04;
leftCliff.receiveShadow = true;
scene.add(leftCliff);
addInkEdges(leftCliff, 35, 0x261214, 0.7);

// Stepped sandstone shelf next to track
const shelfMat = new THREE.MeshToonMaterial({ map: canyonCliff(5, 1.2), gradientMap: grad });
const leftShelf = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 120), shelfMat);
leftShelf.position.set(-11.0, 2.5, -24);
leftShelf.rotation.z = 0.03;
leftShelf.receiveShadow = true;
scene.add(leftShelf);
addInkEdges(leftShelf, 35, 0x261214, 0.7);

// Deep right-side canyon abyss cliff (distant)
const farCliff = new THREE.Mesh(new THREE.BoxGeometry(36, 70, 160), new THREE.MeshToonMaterial({ map: canyonCliff(10, 4), gradientMap: grad }));
farCliff.position.set(58, -4, -44);
farCliff.rotation.z = 0.05;
scene.add(farCliff);

// Far canyon mesas on horizon (varied silhouette widths & tapered tops)
const mesaMat = new THREE.MeshToonMaterial({ map: canyonCliff(2, 1), gradientMap: grad });
for (const [mx, my, mz, rTop, rBot, mh] of [
  [12, 8, -96, 14, 24, 26],
  [-32, 10, -98, 12, 20, 32],
  [54, 6, -88, 10, 18, 22],
  [32, 12, -108, 16, 26, 30],
]) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, mh, 7), mesaMat);
  m.position.set(mx, my, mz);
  m.rotation.y = mx * 0.1;
  scene.add(m);
  addInkEdges(m, 30, 0x2c161a, 0.5);
}

// Cobalt-blue canyon abyss water/mist plane deep below
const abyss = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240),
  new THREE.MeshBasicMaterial({ color: "#123f9e" })
);
abyss.rotation.x = -Math.PI / 2;
abyss.position.set(20, -18, -32);
scene.add(abyss);

// Main track deck / gravel mesa ledge curving along Devil's Canyon
const ballastMat = new THREE.MeshToonMaterial({ map: ballast(1, 1), gradientMap: grad });
const mesaMatTop = new THREE.MeshToonMaterial({ map: mesaSand(3, 12), gradientMap: grad });
const tieMat = new THREE.MeshToonMaterial({ map: woodTie(1, 1), gradientMap: grad });
const railMat = new THREE.MeshToonMaterial({ color: "#c9d4e2", gradientMap: grad });
const hotRailMat = new THREE.MeshToonMaterial({ color: "#ff9b3a", emissive: "#ff4800", emissiveIntensity: 0.45, gradientMap: grad });
const pillarMat = new THREE.MeshToonMaterial({ color: "#75462d", gradientMap: grad });

// Build curved track deck, ties, rails & support trestles
const tieGeo = new THREE.BoxGeometry(2.7, 0.16, 0.34);
const railSegGeo = new THREE.BoxGeometry(0.14, 0.18, 1.45);
const deckSegGeo = new THREE.BoxGeometry(10.8, 1.2, 1.9);
const railRivalSegments = [];

for (let s = -12; s <= 62; s += 1.25) {
  const c = trackPoint(s, 0);
  const deck = new THREE.Mesh(deckSegGeo, s % 2.5 < 1.25 ? ballastMat : mesaMatTop);
  deck.position.set(c.x, -0.6, c.z);
  deck.rotation.y = c.angle;
  deck.receiveShadow = true;
  scene.add(deck);

  // Wooden trestle support pillars every 5m on canyon side
  if (Math.abs((s + 100) % 5) < 0.7) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 22, 0.85), pillarMat);
    const pRight = trackPoint(s, 4.6);
    pil.position.set(pRight.x, -11.5, pRight.z);
    pil.rotation.y = pRight.angle;
    scene.add(pil);
    addInkEdges(pil, 35, 0x1a1522, 0.6);
  }

  // Two parallel tracks: lane -2.35 (Engineer CONE wheels), lane +2.35 (Rival FLAT wheels)
  for (const lane of [-2.35, 2.35]) {
    const pt = trackPoint(s, lane);
    const tie = new THREE.Mesh(tieGeo, tieMat);
    tie.position.set(pt.x, 0.08, pt.z);
    tie.rotation.y = pt.angle;
    tie.receiveShadow = true;
    scene.add(tie);

    for (const side of [-0.72, 0.72]) {
      const rp = trackPoint(s, lane + side);
      const rMesh = new THREE.Mesh(railSegGeo, lane > 0 ? railMat.clone() : railMat);
      rMesh.position.set(rp.x, 0.22, rp.z);
      rMesh.rotation.y = rp.angle;
      rMesh.castShadow = true;
      rMesh.receiveShadow = true;
      scene.add(rMesh);
      if (lane > 0) railRivalSegments.push({ mesh: rMesh, s });
    }
  }
}

// Painted wooden canyon sign overlooking the twin tracks
const signGroup = new THREE.Group();
const postGeo = new THREE.BoxGeometry(0.28, 6.2, 0.28);
const postL = new THREE.Mesh(postGeo, pillarMat);
postL.position.set(-2.6, 3.0, 0);
const postR = new THREE.Mesh(postGeo, pillarMat);
postR.position.set(2.6, 3.0, 0);
signGroup.add(postL, postR);
const board = new THREE.Mesh(
  new THREE.BoxGeometry(6.6, 2.9, 0.35),
  new THREE.MeshBasicMaterial({ map: signTexture("DEVIL'S CANYON", "FIRST TURN WINS!", "#fbf1d8", "#1a1a2e", "#d1382a") })
);
board.position.set(0, 5.2, 0.1);
signGroup.add(board);
addInkEdges(board, 30, 0x1a1a2e, 1);
signGroup.position.set(0.2, 0, -14.5);
signGroup.rotation.y = 0.08;
scene.add(signGroup);

// Stylized desert cacti along the left cliff shelf
const cactusMat = new THREE.MeshToonMaterial({ color: "#3ea357", gradientMap: grad });
for (const [cx, cz, ch] of [[-7.2, 1.5, 2.8], [-8.4, -7.2, 3.5], [-6.8, -17.5, 2.4], [-7.5, 6.8, 2.1]]) {
  const cg = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, ch, 8), cactusMat);
  trunk.position.y = ch / 2;
  cg.add(trunk);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.2, 8), cactusMat);
  arm.position.set(0.45, ch * 0.62, 0);
  arm.rotation.z = -0.6;
  cg.add(arm);
  addInkEdges(trunk, 35, 0x182b1d, 0.7);
  cg.position.set(cx, 0, cz);
  scene.add(cg);
}

// ---- OVERSIZED DEMO WHEELSET (for Shot 1 & Shot 3 explanation) ----
function createWheelset(isConed = true, bodyColor = "#249c8d") {
  const grp = new THREE.Group();
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 2.1, 14),
    new THREE.MeshToonMaterial({ color: "#434955", gradientMap: grad })
  );
  axle.rotation.z = Math.PI / 2;
  grp.add(axle);

  for (const side of [-1, 1]) {
    let wGeo;
    if (isConed) {
      // Exaggerated cone frustum tapering outward so viewers see the slope immediately!
      wGeo = new THREE.CylinderGeometry(side < 0 ? 0.42 : 0.72, side < 0 ? 0.72 : 0.42, 0.46, 20);
    } else {
      // Perfectly flat cylinder
      wGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 20);
    }
    const mat = new THREE.MeshToonMaterial({ color: bodyColor, gradientMap: grad });
    const wheel = new THREE.Mesh(wGeo, mat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.x = side * 0.78;
    wheel.castShadow = true;
    addInkEdges(wheel, 28, 0x1a1a2e, 0.9);
    grp.add(wheel);

    // Bright gold/red rim flange accent
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.08, 20),
      new THREE.MeshToonMaterial({ color: isConed ? "#f4c430" : "#e34234", gradientMap: grad })
    );
    flange.rotation.z = Math.PI / 2;
    flange.position.x = side * 0.56;
    grp.add(flange);
  }
  return grp;
}

const demoWheelset = createWheelset(true, "#26a89a");
demoWheelset.position.set(-2.05, 0.78, 4.9);
demoWheelset.scale.set(0.76, 0.76, 0.76);
scene.add(demoWheelset);

// ---- LOCOMOTIVE BUILDER (Engine & Rival) ----
function buildTrain(colorMain, colorAccent, isConed, labelText) {
  const train = new THREE.Group();

  // Chassis
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.55, 6.2),
    new THREE.MeshToonMaterial({ color: "#2b2f38", gradientMap: grad })
  );
  chassis.position.set(0, 1.05, 0);
  chassis.castShadow = true;
  addInkEdges(chassis, 30, 0x1a1522, 0.9);
  train.add(chassis);

  // Boiler barrel
  const boiler = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 4.1, 16),
    new THREE.MeshToonMaterial({ color: colorMain, gradientMap: grad })
  );
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 2.25, -0.75);
  boiler.castShadow = true;
  addInkEdges(boiler, 32, 0x1a1522, 0.85);
  train.add(boiler);

  // Cab
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 2.65, 2.1),
    new THREE.MeshToonMaterial({ color: colorMain, gradientMap: grad })
  );
  cab.position.set(0, 2.6, 1.9);
  cab.castShadow = true;
  addInkEdges(cab, 30, 0x1a1522, 0.9);
  train.add(cab);

  // Cab roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.25, 2.45),
    new THREE.MeshToonMaterial({ color: colorAccent, gradientMap: grad })
  );
  roof.position.set(0, 4.02, 1.9);
  addInkEdges(roof, 30, 0x1a1522, 0.9);
  train.add(roof);

  // Smokestack
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.28, 1.25, 12),
    new THREE.MeshToonMaterial({ color: "#2b2f38", gradientMap: grad })
  );
  stack.position.set(0, 3.65, -2.1);
  addInkEdges(stack, 30, 0x1a1522, 0.9);
  train.add(stack);

  // Bright headlight glow
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 12),
    new THREE.MeshBasicMaterial({ color: "#fff09c" })
  );
  lamp.position.set(0, 2.35, -2.9);
  train.add(lamp);

  // Cowcatcher
  const cow = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 1.05, 4),
    new THREE.MeshToonMaterial({ color: colorAccent, gradientMap: grad })
  );
  cow.rotation.x = -Math.PI / 2;
  cow.rotation.z = Math.PI / 4;
  cow.position.set(0, 0.72, -3.55);
  addInkEdges(cow, 30, 0x1a1522, 0.9);
  train.add(cow);

  // Side label banner (readable right-side up, not mirrored)
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.78),
    new THREE.MeshBasicMaterial({ map: signTexture(labelText, isConed ? "CONED WHEELS" : "FLAT WHEELS", "#ffffff", "#1a1a2e", colorAccent) })
  );
  banner.position.set(1.22, 2.25, -0.3);
  banner.rotation.y = Math.PI / 2;
  train.add(banner);
  const bannerL = banner.clone();
  bannerL.position.x = -1.22;
  bannerL.rotation.y = -Math.PI / 2;
  train.add(bannerL);

  // 3 spinning wheelsets
  const wheels = [];
  for (const wz of [-1.9, 0.1, 1.9]) {
    const ws = createWheelset(isConed, isConed ? "#f4c430" : "#ff6b6b");
    ws.position.set(0, 0.78, wz);
    train.add(ws);
    wheels.push(ws);
  }
  return { group: train, wheels };
}

const engTrain = buildTrain("#1f8e82", "#f4c430", true, "HERO LINE");
const rivTrain = buildTrain("#c9382b", "#242029", false, "RIVAL LINE");
scene.add(engTrain.group, rivTrain.group);

// ---- 2D STICKMAN BILLBOARD ACTORS ----
function makeActor(role, scale = 2.65) {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 768;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide });
  const h = scale;
  const w = h * (512 / 768);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.geometry.translate(0, h * 0.44, 0); // anchor feet near y=0
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.4,
  });
  scene.add(mesh);

  // Ground contact shadow ellipse
  const shadowDisk = new THREE.Mesh(
    new THREE.CircleGeometry(0.55 * (scale / 2.65), 16),
    new THREE.MeshBasicMaterial({ color: "#1c1324", transparent: true, opacity: 0.34, depthWrite: false })
  );
  shadowDisk.rotation.x = -Math.PI / 2;
  shadowDisk.position.y = 0.04;
  scene.add(shadowDisk);

  return {
    role,
    cv,
    tex,
    mesh,
    shadowDisk,
    draw(opts) {
      drawStickman(cv, { role, ...opts });
      tex.needsUpdate = true;
    },
    place(x, y, z) {
      mesh.position.set(x, y, z);
      mesh.lookAt(camera.position.x, y, camera.position.z);
      shadowDisk.position.set(x, y + 0.05, z);
      shadowDisk.visible = mesh.visible;
    },
  };
}

const engineer = makeActor("engineer", 2.75);
const boss = makeActor("boss", 2.85);
const rival = makeActor("rival", 2.55);

// ---- EFFECT SPRITES (Locomotive smoke, explosion fireball, sparks) ----
const puffWhiteTex = puffTexture("white");
const puffDarkTex = puffTexture("dark");
const puffFireTex = puffTexture("fire");

const smokePuffs = [];
for (let i = 0; i < 14; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 2 === 0 ? puffDarkTex : puffWhiteTex, transparent: true }));
  sp.visible = false;
  scene.add(sp);
  smokePuffs.push(sp);
}

const blastPuffs = [];
for (let i = 0; i < 10; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: i < 6 ? puffFireTex : puffDarkTex, transparent: true }));
  sp.visible = false;
  scene.add(sp);
  blastPuffs.push(sp);
}

// ---- CAMERA TIMELINE (6 varied shots, NO shot > 81 frames, continuous motion) ----
const CAM_KEYS = [
  // Shot 1 (0..78): Low MCU showing full Engineer + Coned wheelset, push-in
  { f: 0, pos: [-2.4, 1.9, 13.0], look: [-2.6, 1.45, 4.9], fov: 50, roll: 0 },
  { f: 78, pos: [-2.45, 1.75, 11.4], look: [-2.6, 1.42, 4.9], fov: 47, roll: -0.02 },

  // Shot 2 (79..145): CUT to Wide High Crane Reveal of Devil's Canyon
  { f: 79, cut: true, pos: [8.4, 6.2, 8.8], look: [0.5, 1.8, -17.0], fov: 56, roll: 0 },
  { f: 145, pos: [12.5, 10.6, 2.0], look: [4.2, 1.5, -24.5], fov: 54, roll: 0.02 },

  // Shot 3 (146..226): CUT to Two-Shot -> Punch-in on Boss going PURPLE (both fully framed!)
  { f: 146, cut: true, pos: [-1.5, 2.1, 13.2], look: [-1.5, 1.85, 5.0], fov: 50, roll: 0 },
  { f: 226, pos: [-1.3, 2.15, 11.8], look: [-1.25, 1.95, 5.0], fov: 46, roll: 0.025 },

  // Shot 4 (227..305): CUT to Elevated Tracking on Rival flat-wheel train blasting ahead
  { f: 227, cut: true, pos: [10.4, 5.8, -0.5], look: [2.2, 2.0, -11.5], fov: 52, roll: -0.02 },
  { f: 305, pos: [12.8, 6.6, -10.0], look: [5.5, 2.0, -22.5], fov: 50, roll: 0.02 },

  // Shot 5 (306..383): CUT to Dramatic Curve + 4° Dutch Roll + Derailment & Fireball CENTERED
  { f: 306, cut: true, pos: [14.5, 4.0, -13.0], look: [8.0, 2.2, -29.0], fov: 56, roll: -0.05 },
  { f: 383, pos: [16.5, 5.2, -13.5], look: [10.5, 3.0, -31.5], fov: 56, roll: 0.06 },

  // Shot 6 (384..449): CUT to Clean Hero Pull-Back on Engineer's Coned Train gliding smoothly
  { f: 384, cut: true, pos: [4.2, 3.3, -12.0], look: [3.2, 1.9, -26.5], fov: 52, roll: 0 },
  { f: 449, pos: [2.4, 4.2, -10.5], look: [5.2, 2.0, -28.0], fov: 54, roll: -0.01 },
];

// Deterministic train motion along track s(f)
function placeTrainOnTrack(trainObj, s, laneOffset, f, derailT = 0) {
  const pt = trackPoint(s, laneOffset);
  trainObj.group.position.set(
    pt.x + derailT * 4.4,
    Math.sin(derailT * Math.PI) * 1.9 - derailT * derailT * 0.6,
    pt.z - derailT * 2.2
  );
  trainObj.group.rotation.set(
    derailT * 0.35,
    pt.angle - derailT * 0.7,
    -derailT * 0.68
  );
  for (const w of trainObj.wheels) {
    w.rotation.x = -f * 0.28;
  }
}

window.__RENDER_FRAME__ = function (f) {
  // Cloud drift
  for (let i = 0; i < clouds.length; i++) {
    clouds[i].sp.position.x = clouds[i].baseX + Math.sin(f * 0.008 + i) * 2.2;
  }

  // Lighting mood shift: crisp noon -> golden afternoon -> dramatic twist sunset -> warm victory
  if (f < 227) {
    sun.color.set("#fff1d6"); sun.intensity = 2.05;
    scene.fog.color.set("#4c8de0"); scene.fog.near = 36; scene.fog.far = 175;
  } else if (f < 306) {
    sun.color.set("#ffd9a8"); sun.intensity = 2.15;
    scene.fog.color.set("#5d8cd9"); scene.fog.near = 32; scene.fog.far = 165;
  } else if (f < 384) {
    sun.color.set("#ffb273"); sun.intensity = 2.35;
    scene.fog.color.set("#6a6fb8"); scene.fog.near = 28; scene.fog.far = 155;
  } else {
    sun.color.set("#ffe5b8"); sun.intensity = 2.15;
    scene.fog.color.set("#4c8de0"); scene.fog.near = 36; scene.fog.far = 175;
  }

  // Camera
  const cam = camFromKeys(f, CAM_KEYS);
  const sh1 = shake(f, 161, 0.14, 7);  // Boss turns purple pop
  const sh2 = shake(f, 362, 0.42, 12); // Rival train shrieks off the rails!
  camera.position.set(cam.pos[0] + sh1[0] + sh2[0], cam.pos[1] + sh1[1] + sh2[1], cam.pos[2]);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
  camera.rotateZ((cam.roll || 0) + sh1[2] + sh2[2]);

  // Demo wheelset slowly rotates during Shot 1 (hidden in Shot 3 so both actors are clean!)
  demoWheelset.visible = f < 79;
  demoWheelset.rotation.x = f * 0.08;

  // Train positions per shot
  let sEng = 0, sRiv = 0, derail = 0;
  if (f < 79) {
    // Background train slowly approaches in Shot 1
    sEng = 34 - f * 0.18;
    sRiv = 42 - f * 0.12;
  } else if (f < 146) {
    const t = (f - 79) / 67;
    sEng = lerp(14, 28, t);
    sRiv = lerp(15, 31, t);
  } else if (f < 227) {
    sEng = 28 + (f - 146) * 0.02;
    sRiv = 31 + (f - 146) * 0.03;
  } else if (f < 306) {
    const t = (f - 227) / 79;
    sEng = lerp(14, 23, t);
    sRiv = lerp(16, 34, t);
  } else if (f < 384) {
    const t = (f - 306) / 78;
    sEng = lerp(24, 34, t);
    sRiv = lerp(33, 41, t);
    derail = smoothstep((f - 350) / 30);
  } else {
    const t = (f - 384) / 66;
    sEng = lerp(31, 41, t);
    sRiv = 41.5;
    derail = 1.0;
  }

  placeTrainOnTrack(engTrain, sEng, -2.35, f, 0);
  placeTrainOnTrack(rivTrain, sRiv, 2.35, f, derail);

  // Hot glowing outer rail as rival hits curve (Shots 4 & 5)
  for (const seg of railRivalSegments) {
    if (f >= 260 && f < 410 && seg.s > 24 && seg.s < 46) {
      seg.mesh.material = hotRailMat;
    } else {
      seg.mesh.material = railMat;
    }
  }

  // Characters idle life + blinking
  const eIdle = idle(f, 3);
  const bIdle = idle(f, 7);
  const rIdle = idle(f, 11);

  if (f < 79) {
    engineer.mesh.visible = true;
    boss.mesh.visible = false;
    rival.mesh.visible = false;
    engineer.draw({
      expr: f > 42 ? "smug" : "deadpan",
      blink: blinkAt(f, 3),
      armPose: "hold_wheel",
      facing: 1,
      bob: eIdle.bob * 12,
      sway: eIdle.sway,
      seed: 3,
      lookDir: 0.4,
    });
    engineer.place(-3.45, 0.0, 5.2);
  } else if (f < 146) {
    engineer.mesh.visible = false;
    boss.mesh.visible = false;
    rival.mesh.visible = false;
  } else if (f < 227) {
    engineer.mesh.visible = true;
    boss.mesh.visible = true;
    rival.mesh.visible = false;
    const isPurple = f >= 161;
    engineer.draw({
      expr: "deadpan",
      blink: blinkAt(f, 3),
      armPose: "hips",
      facing: 1,
      bob: eIdle.bob * 12,
      sway: eIdle.sway,
      seed: 3,
      lookDir: 0.8,
    });
    boss.draw({
      expr: isPurple ? "purple_rage" : "angry",
      blink: blinkAt(f, 7),
      armPose: isPurple ? "panic" : "point",
      facing: -1,
      bob: bIdle.bob * 16 + (isPurple ? Math.sin(f * 1.4) * 0.16 : 0),
      sway: bIdle.sway * 1.4,
      seed: 7,
      steamPhase: isPurple ? (f - 160) * 0.12 : 0,
      lookDir: -0.6,
    });
    engineer.place(-2.9, 0.0, 5.0);
    boss.place(-0.1, 0.0, 5.0);
  } else if (f < 306) {
    engineer.mesh.visible = false;
    boss.mesh.visible = false;
    rival.mesh.visible = true;
    const rp = trackPoint(sRiv, 2.35);
    rival.draw({
      expr: "smug",
      blink: blinkAt(f, 11),
      armPose: "point",
      facing: -1,
      bob: rIdle.bob * 14,
      sway: rIdle.sway,
      seed: 11,
    });
    rival.place(rp.x + 0.1, 4.1, rp.z + 1.8);
  } else if (f < 384) {
    engineer.mesh.visible = false;
    boss.mesh.visible = false;
    rival.mesh.visible = true;
    const rp = trackPoint(sRiv, 2.35);
    rival.draw({
      expr: f >= 352 ? "panic" : "shock",
      blink: false,
      armPose: "panic",
      facing: -1,
      bob: rIdle.bob * 18,
      sway: rIdle.sway + derail * 0.35,
      hatFly: clamp((f - 354) / 22),
      seed: 11,
    });
    rival.place(rp.x + 0.6 + derail * 2.6, 4.1 + derail * 1.0, rp.z + 1.0 - derail * 1.2);
  } else {
    engineer.mesh.visible = true;
    boss.mesh.visible = false;
    rival.mesh.visible = false;
    const ep = trackPoint(sEng, -2.35);
    engineer.draw({
      expr: "happy",
      blink: blinkAt(f, 3),
      armPose: "shrug",
      facing: 1,
      bob: eIdle.bob * 14,
      sway: eIdle.sway,
      seed: 3,
    });
    // Place engineer standing proudly on top of his cab / clear of train geometry
    engineer.place(ep.x - 0.1, 4.1, ep.z + 1.6);
  }

  // Locomotive smoke trail
  for (let i = 0; i < smokePuffs.length; i++) {
    const isRiv = i < 7;
    const idx = i % 7;
    const trainPos = isRiv ? rivTrain.group.position : engTrain.group.position;
    const age = ((f * 0.08 + idx / 7) % 1);
    const sp = smokePuffs[i];
    sp.visible = f >= 79 || !isRiv;
    sp.position.set(
      trainPos.x + Math.sin(age * 4 + idx) * 0.5,
      trainPos.y + 4.3 + age * 4.5,
      trainPos.z - 0.5 + age * 3.6
    );
    const sc = 1.0 + age * 2.4;
    sp.scale.set(sc, sc, 1);
    sp.material.opacity = (1 - age) * 0.85;
  }

  // Cartoon explosion fireball at derailment (f >= 356)
  for (let i = 0; i < blastPuffs.length; i++) {
    const sp = blastPuffs[i];
    if (f >= 356) {
      const t = clamp((f - 356) / 48);
      sp.visible = true;
      const a = (i / blastPuffs.length) * Math.PI * 2;
      const spread = t * (3.6 + (i % 3) * 1.6);
      const rp = rivTrain.group.position;
      sp.position.set(
        rp.x + Math.cos(a) * spread * 0.9,
        rp.y + 1.4 + t * 3.8 + Math.sin(a * 2) * 0.8,
        rp.z + Math.sin(a) * spread * 0.6
      );
      const sc = (2.8 + (i % 3) * 1.2) * (0.45 + smoothstep(t) * 1.3);
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = clamp(1.2 - t * 0.65);
    } else {
      sp.visible = false;
    }
  }

  renderer.render(scene, camera);
};

// Render frame 0 right away and signal ready
window.__RENDER_FRAME__(0);
window.__READY__ = true;

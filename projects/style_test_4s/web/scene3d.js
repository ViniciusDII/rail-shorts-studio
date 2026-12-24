// 4-second 3D Toon Style Test: Adventure Time sunset meadow + reusable 3D characters
// with 2D ANIMATED FACE TEXTURES & rubber-hose continuous limbs (ZERO mesh overlap!).
import * as THREE from "./lib/three.module.js";
import { CAST } from "/studio_kit/cast.js";
import { createChar3D, toonMat, addOutline } from "/studio_kit/rig3d.js";
import { getChoreo, TOTAL_FRAMES } from "/studio_kit/choreo.js";
import { easeInOutCubic, lerp } from "/studio_kit/ease.js";

const W = 720, H = 1280;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Sunset sky backdrop using Nano Banana's exact meadow sky palette!
const skyTex = new THREE.TextureLoader().load("/studio_kit/refs/bg_meadow_9x16.jpg", () => {
  skyTex.colorSpace = THREE.SRGBColorSpace;
  window.__READY__ = true;
  renderFrame(0);
});
scene.background = skyTex;

const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);

// Bright warm golden sunset lighting (matches Adventure Time reference!)
const hemi = new THREE.HemisphereLight(0xfff5dc, 0xb8a852, 1.35);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffe7b3, 1.35);
sun.position.set(-4.5, 9.5, 6.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 28;
sun.shadow.camera.left = -6;
sun.shadow.camera.right = 6;
sun.shadow.camera.top = 6;
sun.shadow.camera.bottom = -6;
sun.shadow.bias = -0.0004;
scene.add(sun);

// Shadow-catcher grassy meadow floor (receives crisp character shadows seamlessly over the painted hills!)
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.ShadowMaterial({ opacity: 0.28, color: 0x454218 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Subtle 3D rolling hill accents in mid-distance for true 3D parallax!
const hill1 = new THREE.Mesh(new THREE.SphereGeometry(7.5, 28, 16), toonMat({ color: 0xb8b552 }));
hill1.scale.set(1.8, 0.32, 0.9);
hill1.position.set(-3.5, -1.5, -10.5);
addOutline(hill1, 1.012);
scene.add(hill1);

const hill2 = new THREE.Mesh(new THREE.SphereGeometry(6.8, 28, 16), toonMat({ color: 0xc9a944 }));
hill2.scale.set(1.6, 0.38, 0.9);
hill2.position.set(4.5, -1.6, -12.0);
addOutline(hill2, 1.012);
scene.add(hill2);

// ---- STANDARDIZED 3D CHARACTERS (2D animated face texture + rubber-hose 3D limbs!) ----
const human3D = createChar3D(CAST.human);
const bear3D = createChar3D(CAST.bear);
scene.add(human3D.group, bear3D.group);

// Crisp painted 2D comic star sprite for the high-five impact!
const starC = document.createElement("canvas");
starC.width = 256; starC.height = 256;
const sg = starC.getContext("2d");
sg.translate(128, 128);
sg.beginPath();
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2;
  const rr = i % 2 === 0 ? 108 : 48;
  if (i === 0) sg.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  else sg.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
}
sg.closePath();
sg.fillStyle = "#fff176"; sg.fill();
sg.lineWidth = 10; sg.strokeStyle = "#2a1e21"; sg.stroke();
const starTex = new THREE.CanvasTexture(starC);
starTex.colorSpace = THREE.SRGBColorSpace;
const hfStar = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true }));
hfStar.visible = false;
scene.add(hfStar);

// Clean HUD label overlay
const hudCanvas = document.createElement("canvas");
hudCanvas.width = W; hudCanvas.height = H;
const hudCtx = hudCanvas.getContext("2d");
const hudTex = new THREE.CanvasTexture(hudCanvas);
hudTex.colorSpace = THREE.SRGBColorSpace;
const hudScene = new THREE.Scene();
const hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
hudScene.add(new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({ map: hudTex, transparent: true })
));

hudCtx.fillStyle = "rgba(42, 30, 33, 0.82)";
hudCtx.beginPath();
hudCtx.roundRect(105, 36, 510, 56, 28);
hudCtx.fill();
hudCtx.strokeStyle = "#fff4cc";
hudCtx.lineWidth = 3;
hudCtx.stroke();
hudCtx.fillStyle = "#fff8e1";
hudCtx.font = "900 24px 'Arial Black', Arial, sans-serif";
hudCtx.textAlign = "center";
hudCtx.textBaseline = "middle";
hudCtx.fillText("ESTILO 3D TOON • TEXTURA FACIAL 2D", 360, 65);
hudTex.needsUpdate = true;

function renderFrame(f) {
  const { human, bear, hfImpact, hfPos } = getChoreo(f);
  const p = easeInOutCubic(f / (TOTAL_FRAMES - 1));

  human3D.setPose(human);
  bear3D.setPose(bear);

  // High-five comic star sprite
  if (hfImpact > 0.02) {
    hfStar.visible = true;
    hfStar.position.set(hfPos[0], hfPos[1], 0.55);
    hfStar.scale.setScalar(1.05 * hfImpact);
  } else {
    hfStar.visible = false;
  }

  // Smooth 3D orbital camera glide (pulled back cleanly so both characters fit with generous margins!)
  const orb = lerp(-0.18, 0.18, p);
  const dist = lerp(11.3, 10.4, Math.sin(p * Math.PI));
  camera.position.set(Math.sin(orb) * dist, lerp(2.15, 2.35, Math.sin(p * Math.PI)), Math.cos(orb) * dist);
  camera.lookAt(0, 1.95, 0);
  camera.updateProjectionMatrix();

  renderer.autoClear = true;
  renderer.render(scene, camera);
  renderer.autoClear = false;
  renderer.render(hudScene, hudCam);
}

window.__RENDER_FRAME__ = renderFrame;

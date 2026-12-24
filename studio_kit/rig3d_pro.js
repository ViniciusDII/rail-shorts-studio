// RIG3D PRO — upgraded clean 3D Toon character rig fixing ALL reported visual bugs:
//  1. ZERO dislocated/floating sleeves: embedded 3D shoulder joint spheres seated slightly inside the torso
//     + rounded sphere end-caps on BOTH ends of every sleeve, arm, and leg tube (never open cut cylinders!).
//  2. Fixed 3D rubber-hose arm solver: elbow bends cleanly downward & slightly outward ([side*0.85, -1.0]),
//     never flipping upward like wings, plus genuine forward (+Z) reach when holding briefcase or pushing chips!
//  3. Fixed facial hair UV painting: clean FULL jaw beard (wraps lower chin — never mimics a second mouth!)
//     and classic mustache strictly tucked between nose base and upper lip.
//  4. Keeps Boy's EXACT approved test_3d_4s.mp4 hair, backwards cap, glasses & bright 2-band toon shader!

import * as THREE from "/lib/three.module.js";
import { INK, drawFace } from "./face.js";
import { rubberHose } from "./cast.js";

const INK_HEX = 0x2a1e21;

let _grad = null;
export function getToonGrad() {
  if (_grad) return _grad;
  const data = new Uint8Array([198, 198, 198, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return (_grad = t);
}

const _outMat = new THREE.MeshBasicMaterial({ color: INK_HEX, side: THREE.BackSide });

export function toonMat(opts = {}) {
  return new THREE.MeshToonMaterial({ gradientMap: getToonGrad(), ...opts });
}

export function addOutline(mesh, scale = 1.04) {
  const hull = new THREE.Mesh(mesh.geometry, _outMat);
  if (typeof scale === "number") hull.scale.setScalar(scale);
  else hull.scale.set(scale[0], scale[1], scale[2]);
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  return mesh;
}

function makeTorsoTexture(spec) {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const col = spec.colors;
  const p = spec.polo;
  const pr = spec.torsoProfile;
  const yMin = pr[0][1], yMax = pr[pr.length - 1][1];
  const yToPx = (y) => H * (1 - (y - yMin) / (yMax - yMin));
  const xToPx = (x) => W * 0.5 + x * (W / (2 * Math.PI * 0.52));

  g.fillStyle = col.shirt;
  g.fillRect(0, 0, W, H);

  const yPants = yToPx(p.pants[1]);
  g.fillStyle = spec.dressStyle ? col.shirt : col.black;
  g.fillRect(0, yPants, W, H - yPants);

  const yBeltTop = yToPx(p.belt[1]), yBeltBot = yToPx(p.belt[0]);
  g.fillStyle = spec.dressStyle ? "#f5cb45" : col.belt;
  g.fillRect(0, yBeltTop, W, yBeltBot - yBeltTop);
  g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, yBeltTop); g.lineTo(W, yBeltTop); g.moveTo(0, yBeltBot); g.lineTo(W, yBeltBot); g.stroke();

  const yBuckle = yToPx(p.buckleY);
  const bh = Math.max(26, (yBeltBot - yBeltTop) * 0.85), bw = bh * 1.35;
  g.fillStyle = col.gold;
  g.beginPath(); g.roundRect(W * 0.5 - bw / 2, yBuckle - bh / 2, bw, bh, 5); g.fill(); g.stroke();

  if (spec.suitStyle) {
    // Tuxedo / Dealer vest front V + crisp white shirt + bowtie!
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(W * 0.5 - 64, 0);
    g.lineTo(W * 0.5 + 64, 0);
    g.lineTo(W * 0.5, yToPx(p.placket[1]) + 28);
    g.closePath();
    g.fill(); g.stroke();

    // Subtle lapel lines for crisp tuxedo polish
    g.strokeStyle = "#3e3a48"; g.lineWidth = 5;
    g.beginPath();
    g.moveTo(W * 0.5 - 78, 0); g.lineTo(W * 0.5 - 12, yToPx(p.placket[1]) + 26);
    g.moveTo(W * 0.5 + 78, 0); g.lineTo(W * 0.5 + 12, yToPx(p.placket[1]) + 26);
    g.stroke();

    const by = yToPx(p.collarTop) + 52;
    g.strokeStyle = INK; g.lineWidth = 5;
    g.fillStyle = spec.bowtieColor || "#e6242d";
    g.beginPath();
    g.moveTo(W * 0.5 - 42, by - 16); g.lineTo(W * 0.5, by);
    g.lineTo(W * 0.5 + 42, by - 16); g.lineTo(W * 0.5 + 42, by + 16);
    g.lineTo(W * 0.5, by); g.lineTo(W * 0.5 - 42, by + 16);
    g.closePath(); g.fill(); g.stroke();

    // Pocket square / gold pin
    g.fillStyle = "#ffe566";
    g.fillRect(xToPx(p.badge[0]) - 22, yToPx(p.badge[1]) - 8, 44, 18);
    g.strokeRect(xToPx(p.badge[0]) - 22, yToPx(p.badge[1]) - 8, 44, 18);
  } else if (spec.dressStyle) {
    // Elegant casino pearl necklace!
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.arc(W * 0.5 + i * 24, yToPx(p.collarTop) + 26 + (9 - i * i) * 3.2, 10, 0, Math.PI * 2);
      g.fillStyle = "#fffaf0"; g.fill(); g.stroke();
    }
  } else {
    // Classic orange store polo (exact test_3d_4s.mp4 Boy!)
    const yCollar = yToPx(p.collarTop);
    g.fillStyle = col.black; g.fillRect(0, 0, W, yCollar);
    g.beginPath(); g.moveTo(0, yCollar); g.lineTo(W, yCollar); g.stroke();
    g.beginPath();
    p.collarV.forEach(([x, y], i) => (i ? g.lineTo(xToPx(x), yToPx(y)) : g.moveTo(xToPx(x), yToPx(y))));
    g.closePath(); g.fillStyle = col.black; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(W * 0.5, yToPx(p.placket[0])); g.lineTo(W * 0.5, yToPx(p.placket[1])); g.stroke();
    for (const k of [0.35, 0.75]) {
      const by = yToPx(p.placket[0] + (p.placket[1] - p.placket[0]) * k);
      g.beginPath(); g.arc(W * 0.5 + 10, by, 5, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    }
    const bx = xToPx(p.badge[0]), by = yToPx(p.badge[1]);
    g.fillStyle = col.white;
    g.beginPath(); g.roundRect(bx - 30, by - 16, 60, 32, 6); g.fill(); g.stroke();
    g.fillStyle = INK; g.fillRect(bx - 18, by - 3, 36, 7);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Upgraded capped rubber-hose limb: NEVER has open flat cut cylinder ends!
function buildCappedLimb(radius, color, outlineScale = 1.16) {
  const mat = toonMat({ color });
  const initCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0, -1, 0)
  );
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(initCurve, 14, radius, 12, false), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  const outMesh = new THREE.Mesh(new THREE.TubeGeometry(initCurve, 14, radius * outlineScale, 12, false), _outMat);

  // Rounded start & end cap spheres matching exact tube radius + outline
  const capGeo = new THREE.SphereGeometry(radius, 12, 10);
  const capStart = new THREE.Mesh(capGeo, mat);
  const capEnd = new THREE.Mesh(capGeo, mat);
  capStart.castShadow = true; capEnd.castShadow = true;
  addOutline(capStart, outlineScale);
  addOutline(capEnd, outlineScale);

  const grp = new THREE.Group();
  grp.add(mesh, outMesh, capStart, capEnd);

  function update(S, C, T) {
    const pS = new THREE.Vector3(S[0], S[1], S[2] || 0);
    const pC = new THREE.Vector3(C[0], C[1], C[2] || 0);
    const pT = new THREE.Vector3(T[0], T[1], T[2] || 0);
    const curve = new THREE.QuadraticBezierCurve3(pS, pC, pT);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.TubeGeometry(curve, 14, radius, 12, false);
    outMesh.geometry.dispose();
    outMesh.geometry = new THREE.TubeGeometry(curve, 14, radius * outlineScale, 12, false);
    capStart.position.copy(pS);
    capEnd.position.copy(pT);
  }
  return { group: grp, update };
}

export function createProChar3D(spec) {
  const col = spec.colors;
  const kind = spec.kind;
  const isHuman = kind === "human";
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);
  const upper = new THREE.Group();
  bodyRoot.add(upper);

  // 1. Single-piece Lathe torso (phiStart = PI -> DEAD FRONT +Z!)
  const lathePts = spec.torsoProfile.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const torsoMesh = new THREE.Mesh(
    new THREE.LatheGeometry(lathePts, 28, Math.PI, Math.PI * 2),
    toonMat({ map: makeTorsoTexture(spec) })
  );
  torsoMesh.scale.set(1, 1, spec.flatten);
  torsoMesh.castShadow = true; torsoMesh.receiveShadow = true;
  addOutline(torsoMesh, [1.04, 1.02, 1.04]);
  upper.add(torsoMesh);

  if (kind === "bear" || kind === "fox") {
    const tail = new THREE.Mesh(new THREE.SphereGeometry(kind === "fox" ? 0.22 : 0.15, 14, 12), toonMat({ color: col.fur }));
    tail.scale.set(1.0, kind === "fox" ? 1.4 : 0.9, 1.2);
    tail.position.set(-0.36, 0.78, -0.44);
    addOutline(tail, 1.12);
    upper.add(tail);
  }
  if (isHuman) {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 14), toonMat({ color: col.skinShade }));
    neck.position.set(0, 2.2, 0);
    addOutline(neck, [1.14, 1.02, 1.14]);
    upper.add(neck);
  }

  // 2. Smooth 3D head with live 2D animated face texture (EXACT test_3d_4s.mp4 formula!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, spec.head.cy, 0);
  upper.add(headPivot);

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 1024; faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(spec.head.r, 36, 24, -Math.PI / 2, Math.PI * 2),
    toonMat({ map: faceTex })
  );
  headMesh.scale.set(spec.head.sx, spec.head.sy, spec.head.sz);
  headMesh.castShadow = true; headMesh.receiveShadow = false;
  addOutline(headMesh, 1.038);
  headPivot.add(headMesh);

  // 3. Head accessories (EXACT clean test_3d_4s.mp4 Boy + Animals with human hair/hats!)
  if (isHuman) {
    const hairMat = toonMat({ color: col.hair });
    const spGeo = new THREE.ConeGeometry(0.15, 0.34, 6);
    for (const [sx, sy, sz, rx, rz] of [
      [-0.64, 0.02, -0.14, 0.0, 1.55],
      [-0.62, -0.22, -0.18, 0.1, 2.05],
      [-0.46, -0.44, -0.20, 0.15, 2.45],
      [0.64, 0.02, -0.14, 0.0, -1.55],
      [0.62, -0.22, -0.18, 0.1, -2.05],
      [0.46, -0.44, -0.20, 0.15, -2.45],
    ]) {
      const sp = new THREE.Mesh(spGeo, hairMat);
      sp.position.set(sx, sy, sz); sp.rotation.set(rx, 0, rz);
      addOutline(sp, 1.09); headPivot.add(sp);
    }

    const capMat = toonMat({ color: col.cap });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(spec.head.r * 1.09, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      capMat
    );
    capDome.position.set(0, 0.12, -0.02); capDome.scale.set(1.02, 0.92, 1.02);
    addOutline(capDome, 1.035); headPivot.add(capDome);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.42), capMat);
    visor.position.set(-0.76, 0.40, -0.22); visor.rotation.set(0.06, -0.35, 0.12);
    addOutline(visor, [1.05, 1.25, 1.06]); headPivot.add(visor);

    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.04), toonMat({ color: col.capPatch }));
    patch.position.set(0.14, 0.56, 0.53); patch.rotation.set(-0.42, 0.22, 0);
    addOutline(patch, 1.12); headPivot.add(patch);
  } else if (kind === "bear") {
    const furMat = toonMat({ color: col.fur });
    const earInMat = toonMat({ color: col.earInner });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), furMat);
      ear.scale.set(1.0, 1.0, 0.58); ear.position.set(side * 0.56, 0.52, -0.02);
      addOutline(ear, 1.1); headPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), earInMat);
      inner.scale.set(1.0, 1.0, 0.4); inner.position.set(side * 0.54, 0.51, 0.075);
      headPivot.add(inner);
    }
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 6), furMat);
    tuft.position.set(0.02, 0.69, 0.0); tuft.rotation.z = -0.18;
    addOutline(tuft, 1.12); headPivot.add(tuft);
  } else if (kind === "deer") {
    const furMat = toonMat({ color: col.fur });
    const antMat = toonMat({ color: col.antler || "#dcc39a" });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), furMat);
      ear.scale.set(1.25, 0.50, 0.45); ear.position.set(side * 0.66, 0.28, -0.06);
      ear.rotation.z = side * 0.25; addOutline(ear, 1.09); headPivot.add(ear);

      const mainA = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.72, 8), antMat);
      mainA.position.set(side * 0.34, 0.80, 0.0); mainA.rotation.z = side * -0.42; addOutline(mainA, 1.18);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.36, 8), antMat);
      b1.position.set(side * 0.54, 0.86, 0.04); b1.rotation.z = side * -1.1; addOutline(b1, 1.2);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.034, 0.30, 8), antMat);
      b2.position.set(side * 0.38, 1.02, -0.02); b2.rotation.z = side * 0.24; addOutline(b2, 1.2);
      headPivot.add(mainA, b1, b2);
    }
  } else if (kind === "fox") {
    const furMat = toonMat({ color: col.fur });
    const tipMat = toonMat({ color: col.earInner });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.46, 6), furMat);
      ear.position.set(side * 0.40, 0.60, -0.02); ear.rotation.z = side * -0.32; addOutline(ear, 1.09);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 6), tipMat);
      tip.position.set(side * 0.46, 0.75, 0.0); tip.rotation.z = side * -0.32;
      headPivot.add(ear, tip);
    }
    if (spec.femaleHair) {
      const hMat = toonMat({ color: spec.femaleHairColor || "#4a1f28" });
      for (const side of [-1, 1]) {
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), hMat);
        curl.scale.set(0.8, 1.35, 0.85);
        curl.position.set(side * 0.58, -0.06, -0.14);
        addOutline(curl, 1.08);
        headPivot.add(curl);
      }
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), toonMat({ color: "#ff3b52" }));
      bow.scale.set(1.5, 0.75, 0.7); bow.position.set(0.28, 0.58, 0.22);
      addOutline(bow, 1.12); headPivot.add(bow);
    }
  }

  // 4. Upgraded rubber-hose 3D limbs with EMBEDDED shoulder/hip spheres + CAPPED sleeves!
  const skinCol = isHuman ? col.skin : col.fur;
  const armCol = spec.suitStyle ? col.shirt : skinCol;
  const sleeveCol = spec.suitStyle || spec.dressStyle ? col.shirt : col.black;

  const armL = buildCappedLimb(spec.armR, armCol, 1.20);
  const armR = buildCappedLimb(spec.armR, armCol, 1.20);
  const slvL = buildCappedLimb(spec.sleeveR, sleeveCol, 1.14);
  const slvR = buildCappedLimb(spec.sleeveR, sleeveCol, 1.14);
  upper.add(armL.group, armR.group, slvL.group, slvR.group);

  // Embedded 3D shoulder spheres bridging torso <-> sleeve seamlessly!
  const shMat = toonMat({ color: sleeveCol });
  const shL = new THREE.Mesh(new THREE.SphereGeometry(spec.sleeveR * 1.02, 14, 12), shMat);
  const shR = new THREE.Mesh(new THREE.SphereGeometry(spec.sleeveR * 1.02, 14, 12), shMat);
  shL.position.set(-(spec.shoulder[0] - 0.06), spec.shoulder[1], 0.02);
  shR.position.set(spec.shoulder[0] - 0.06, spec.shoulder[1], 0.02);
  addOutline(shL, 1.12); addOutline(shR, 1.12);
  upper.add(shL, shR);

  const handL = new THREE.Mesh(new THREE.SphereGeometry(spec.handR, 14, 12), toonMat({ color: skinCol }));
  const handR = new THREE.Mesh(new THREE.SphereGeometry(spec.handR, 14, 12), toonMat({ color: skinCol }));
  addOutline(handL, 1.18); addOutline(handR, 1.18);
  upper.add(handL, handR);

  const legL = buildCappedLimb(spec.legR, col.black, 1.14);
  const legR = buildCappedLimb(spec.legR, col.black, 1.14);
  bodyRoot.add(legL.group, legR.group);

  for (const side of [-1, 1]) {
    if (!isHuman) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), toonMat({ color: col.black }));
      paw.scale.set(1.15, 0.56, 1.35); paw.position.set(side * 0.28, 0.11, 0.08);
      addOutline(paw, 1.1); bodyRoot.add(paw);
    } else {
      const shoeGrp = new THREE.Group();
      shoeGrp.position.set(side * 0.27, 0.0, 0.08);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.48), toonMat({ color: col.black }));
      top.position.y = 0.14; addOutline(top, 1.09);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.52), toonMat({ color: col.sole }));
      sole.position.y = 0.04; addOutline(sole, 1.07);
      shoeGrp.add(top, sole); bodyRoot.add(shoeGrp);
    }
  }

  function paintHeadTexture(faceState) {
    const W = faceCanvas.width, H = faceCanvas.height;
    faceCtx.fillStyle = isHuman ? col.skin : col.fur;
    faceCtx.fillRect(0, 0, W, H);

    // Paint FULL jaw beard BEFORE face? No — paint jaw beard BELOW mouth & wrapping lower chin!
    // Never a thin curved crescent line mimicking a second mouth!
    const cx = W * 0.5, cy = H * 0.51, sc = 178;

    if (spec.beardStyle === "full_beard") {
      faceCtx.fillStyle = spec.beardColor || "#4a2c1c";
      faceCtx.strokeStyle = INK;
      faceCtx.lineWidth = 6;
      faceCtx.beginPath();
      // Broad rounded gentleman beard wrapping lower jaw & chin edge, safely BELOW even wide laughing mouths!
      faceCtx.moveTo(cx - 128, cy + 78);
      faceCtx.quadraticCurveTo(cx - 72, cy + 116, cx, cy + 120);
      faceCtx.quadraticCurveTo(cx + 72, cy + 116, cx + 128, cy + 78);
      faceCtx.quadraticCurveTo(cx + 158, cy + 152, cx + 118, cy + 225);
      faceCtx.quadraticCurveTo(cx, cy + 252, cx - 118, cy + 225);
      faceCtx.quadraticCurveTo(cx - 158, cy + 152, cx - 128, cy + 78);
      faceCtx.closePath();
      faceCtx.fill();
      faceCtx.stroke();
    }

    const fState3D = typeof faceState === "string"
      ? { expr: faceState, turn: 0 }
      : { ...faceState, turn: 0 };
    drawFace(faceCtx, spec, fState3D, cx, cy, sc, sc, { templeTo: 1.05 });

    // Classic handlebar/gentleman mustache strictly ABOVE the upper lip (between nose bottom & mouth top)!
    if (spec.beardStyle === "mustache") {
      const mY = cy + (spec.face.mouthY - 0.115) * sc;
      faceCtx.fillStyle = spec.beardColor || "#38231a";
      faceCtx.strokeStyle = INK; faceCtx.lineWidth = 5;
      for (const s of [-1, 1]) {
        faceCtx.beginPath();
        faceCtx.moveTo(cx, mY - 6);
        faceCtx.quadraticCurveTo(cx + s * 22, mY - 14, cx + s * 46, mY + 2);
        faceCtx.quadraticCurveTo(cx + s * 24, mY + 14, cx, mY + 6);
        faceCtx.closePath();
        faceCtx.fill(); faceCtx.stroke();
      }
    }

    // Clean female eyelashes + bangs painted on Lady Fox UV!
    if (spec.femaleHair) {
      faceCtx.strokeStyle = INK; faceCtx.lineWidth = 7; faceCtx.lineCap = "round";
      for (const s of [-1, 1]) {
        const ex = cx + s * 86;
        faceCtx.beginPath();
        faceCtx.moveTo(ex, H * 0.44);
        faceCtx.lineTo(ex + s * 18, H * 0.40);
        faceCtx.moveTo(ex - s * 6, H * 0.41);
        faceCtx.lineTo(ex + s * 12, H * 0.36);
        faceCtx.stroke();
      }
      faceCtx.fillStyle = spec.femaleHairColor || "#4a1f28";
      faceCtx.beginPath();
      faceCtx.moveTo(270, 0); faceCtx.lineTo(W - 270, 0);
      faceCtx.lineTo(W - 270, 175);
      faceCtx.quadraticCurveTo(cx, 195, 270, 175);
      faceCtx.closePath(); faceCtx.fill(); faceCtx.stroke();
    }

    // Boy: clean peeking spiky bangs from test_3d_4s.mp4 (tips peek below cap rim, stay above raised brows!)
    if (isHuman) {
      faceCtx.fillStyle = col.hair;
      faceCtx.fillRect(0, 0, 276, H);
      faceCtx.fillRect(W - 276, 0, 276, H);
      faceCtx.strokeStyle = INK; faceCtx.lineWidth = 6;
      faceCtx.beginPath();
      faceCtx.moveTo(270, 0); faceCtx.lineTo(W - 270, 0); faceCtx.lineTo(W - 270, 168);
      const xL = 330, xR = 694;
      faceCtx.lineTo(xR, 168);
      const sp = 5;
      for (let i = 0; i <= sp * 2; i++) {
        const x = xR - (i / (sp * 2)) * (xR - xL);
        const y = i % 2 === 1 ? 194 : 154;
        faceCtx.lineTo(x, y);
      }
      faceCtx.lineTo(xL, 168); faceCtx.lineTo(270, 168);
      faceCtx.closePath(); faceCtx.fill(); faceCtx.stroke();
    }
    faceTex.needsUpdate = true;
  }

  function quadPoint3(P0, C, P1, t) {
    const u = 1 - t;
    return [
      u * u * P0[0] + 2 * u * t * C[0] + t * t * P1[0],
      u * u * P0[1] + 2 * u * t * C[1] + t * t * P1[1],
      u * u * P0[2] + 2 * u * t * C[2] + t * t * P1[2],
    ];
  }

  // Natural 3D arm bend solver — NEVER wings upward above the shoulder!
  function solveArm3D(S, T, maxLen, side) {
    const dx = T[0] - S[0];
    const dy = T[1] - S[1];
    const dz = T[2] - S[2];
    const d = Math.hypot(dx, dy, dz) || 1e-4;
    let tx = T[0], ty = T[1], tz = T[2];
    if (d > maxLen * 0.99) {
      const k = (maxLen * 0.99) / d;
      tx = S[0] + dx * k;
      ty = S[1] + dy * k;
      tz = S[2] + dz * k;
    }
    const cd = Math.hypot(tx - S[0], ty - S[1], tz - S[2]);
    // Gentle controlled bow (clamped so short reaches like hugging a briefcase stay natural!)
    const rawBow = 0.5 * Math.sqrt(Math.max(0, maxLen * maxLen - cd * cd)) * 0.62;
    const bow = Math.min(rawBow, 0.24);

    // Midpoint + guaranteed downward-and-slightly-outward elbow preference
    const mx = (S[0] + tx) * 0.5;
    const my = (S[1] + ty) * 0.5;
    const mz = (S[2] + tz) * 0.5;
    const prefLen = Math.hypot(side * 0.85, -1.0, 0.25);
    let ex = (side * 0.85) / prefLen;
    let ey = -1.0 / prefLen;
    let ez = (tz > 0.22 ? 0.45 : 0.15) / prefLen;
    const eNorm = Math.hypot(ex, ey, ez);
    ex /= eNorm; ey /= eNorm; ez /= eNorm;

    const Cx = mx + ex * bow;
    // Clamp elbow Y so it NEVER spikes higher than shoulder + 0.08!
    const Cy = Math.min(my + ey * bow, Math.max(S[1], ty) + 0.06);
    const Cz = mz + ez * bow;

    return { T: [tx, ty, tz], C: [Cx, Cy, Cz] };
  }

  function setPose(p = {}) {
    const x = p.x ?? 0, z = p.z ?? 0, jump = p.jump ?? 0, crouch = p.crouch ?? 0;
    const squash = p.squash ?? 1, lean = p.lean ?? 0, yaw = p.yaw ?? 0;
    root.position.set(x, p.y ?? 0, z);
    root.rotation.y = yaw;
    bodyRoot.position.y = jump;

    const sxq = 1 / Math.sqrt(squash);
    const co = crouch * 0.18;
    const th = -lean;
    upper.position.y = -co;
    upper.rotation.z = th;
    upper.scale.set(sxq, squash, sxq);

    const fObj = p.face || { expr: "neutral" };
    headPivot.rotation.set(p.headPitch || 0, (fObj.turn || 0) * 0.42, -(p.headTilt || 0));
    paintHeadTexture(fObj);

    const cs = Math.cos(th), sn = Math.sin(th);
    const U = (lx, ly) => {
      const X = lx * sxq, Y = ly * squash;
      return [X * cs - Y * sn, X * sn + Y * cs - co];
    };
    const Uinv = (lx, ly) => {
      const Y0 = ly + co;
      const X = lx * cs + Y0 * sn, Y = -lx * sn + Y0 * cs;
      return [X / sxq, Y / squash];
    };

    for (const [side, leg] of [[-1, legL], [1, legR]]) {
      const hip = U(side * spec.hip[0], spec.hip[1]);
      const ank = [side * spec.ankle[0], Math.max(0.12, spec.ankle[1] - 0.11)];
      const { T, C } = rubberHose(hip, ank, spec.legLen + 0.12, side, [side, 0]);
      leg.update([hip[0], hip[1], 0], [C[0], C[1], 0.06], [T[0], T[1], 0]);
    }

    const defL = [-0.68, isHuman ? 1.18 : 0.86, 0.12];
    const defR = [0.68, isHuman ? 1.18 : 0.86, 0.12];
    for (const [side, arm, slv, hand, localTgt] of [
      [-1, armL, slvL, handL, p.armL || defL],
      [1, armR, slvR, handR, p.armR || defR],
    ]) {
      // Anchor shoulder INSIDE the torso sphere socket!
      const S = [side * (spec.shoulder[0] - 0.06), spec.shoulder[1], 0.02];
      const tgtXY = Uinv(localTgt[0], localTgt[1]);
      const tgtZ = localTgt[2] !== undefined
        ? localTgt[2]
        : 0.12 + Math.min(0.28, Math.max(0, (localTgt[1] - 1.2) * 0.18));

      const { T, C } = solveArm3D(S, [tgtXY[0], tgtXY[1], tgtZ], spec.armLen + 0.06, side);
      arm.update(S, C, T);
      const slEnd = quadPoint3(S, C, T, spec.sleeveT);
      const slMid = quadPoint3(S, C, T, spec.sleeveT * 0.5);
      slv.update(S, slMid, slEnd);
      hand.position.set(T[0], T[1], T[2]);
    }
  }

  setPose({});
  return { group: root, upper, headPivot, setPose };
}

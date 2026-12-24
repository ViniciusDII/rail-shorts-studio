// STANDARDIZED 3D TOON CHARACTER RIG (Adventure Time cel-shaded style)
// Key design principles (eliminates ALL mesh clipping & deformation bugs):
//  1. 2D ANIMATED FACE TEXTURE painted directly onto the smooth 3D head UV via drawFace()
//     -> eyes, lids, glasses, brows, nose & mouth NEVER poke through or clip the head!
//  2. SINGLE-PIECE LATHE TORSO with painted polo/belt/badge texture (no stacked colliding boxes)
//  3. RUBBER-HOSE CONTINUOUS LIMBS (TubeGeometry along QuadraticBezierCurve3 driven by rubberHose())
//     -> smooth noodle bends with ZERO broken elbows/knees!
//  4. 2-band Adventure Time toon gradient + thin uniform inverted-hull ink outlines (#2a1e21).

import * as THREE from "/lib/three.module.js";
import { INK, drawFace } from "./face.js";
import { rubberHose } from "./cast.js";

const INK_HEX = 0x2a1e21;

let _grad = null;
export function getToonGrad() {
  if (_grad) return _grad;
  // Soft 2-band Adventure Time toon ramp: clean warm shadow + bright flat lit color
  const data = new Uint8Array([
    196, 196, 196, 255,
    255, 255, 255, 255,
  ]);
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

export function addOutline(mesh, scale = 1.045) {
  const hull = new THREE.Mesh(mesh.geometry, _outMat);
  if (typeof scale === "number") hull.scale.setScalar(scale);
  else hull.scale.set(scale[0], scale[1], scale[2]);
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  return mesh;
}

// Paints the single-piece polo/pants/belt/collar/badge texture for the Lathe torso
function makeTorsoTexture(spec) {
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const col = spec.colors;
  const p = spec.polo;
  const pr = spec.torsoProfile;
  const yMin = pr[0][1];
  const yMax = pr[pr.length - 1][1];
  const yToPx = (y) => H * (1 - (y - yMin) / (yMax - yMin));
  const xToPx = (x) => W * 0.5 + x * (W / (2 * Math.PI * 0.52));

  // Base orange polo
  g.fillStyle = col.shirt;
  g.fillRect(0, 0, W, H);

  // Pants band at bottom
  const yPants = yToPx(p.pants[1]);
  g.fillStyle = col.black;
  g.fillRect(0, yPants, W, H - yPants);

  // Belt band
  const yBeltTop = yToPx(p.belt[1]);
  const yBeltBot = yToPx(p.belt[0]);
  g.fillStyle = col.belt;
  g.fillRect(0, yBeltTop, W, yBeltBot - yBeltTop);
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, yBeltTop); g.lineTo(W, yBeltTop);
  g.moveTo(0, yBeltBot); g.lineTo(W, yBeltBot);
  g.stroke();

  // Gold buckle centered on front (u = 0.5)
  const yBuckle = yToPx(p.buckleY);
  const bh = Math.max(26, (yBeltBot - yBeltTop) * 0.85);
  const bw = bh * 1.35;
  g.fillStyle = col.gold;
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(W * 0.5 - bw / 2, yBuckle - bh / 2, bw, bh, 5);
  g.fill();
  g.stroke();

  // Black collar ring at top
  const yCollar = yToPx(p.collarTop);
  g.fillStyle = col.black;
  g.fillRect(0, 0, W, yCollar);
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, yCollar); g.lineTo(W, yCollar);
  g.stroke();

  // Front collar V flaps
  g.beginPath();
  p.collarV.forEach(([x, y], i) => {
    const px = xToPx(x);
    const py = yToPx(y);
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  });
  g.closePath();
  g.fillStyle = col.black;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.stroke();

  // Placket + buttons
  g.beginPath();
  g.moveTo(W * 0.5, yToPx(p.placket[0]));
  g.lineTo(W * 0.5, yToPx(p.placket[1]));
  g.stroke();
  for (const k of [0.35, 0.75]) {
    const by = yToPx(p.placket[0] + (p.placket[1] - p.placket[0]) * k);
    g.beginPath();
    g.arc(W * 0.5 + 10, by, 5, 0, Math.PI * 2);
    g.fillStyle = INK;
    g.fill();
  }

  // White name badge on chest
  const bx = xToPx(p.badge[0]);
  const by = yToPx(p.badge[1]);
  g.fillStyle = col.white;
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(bx - 30, by - 16, 60, 32, 6);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.fillRect(bx - 18, by - 3, 36, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Updates a live 2D curved tube mesh between S -> C -> T (rubber-hose limb, zero broken joints!)
function buildTubeLimb(radius, color, outlineScale = 1.18) {
  const mat = toonMat({ color });
  const initCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.5, 0),
    new THREE.Vector3(0, -1, 0)
  );
  const geo = new THREE.TubeGeometry(initCurve, 14, radius, 10, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const hull = new THREE.Mesh(geo, _outMat);
  hull.scale.set(1, 1, 1); // replaced by custom radius outline tube for uniform line weight!
  const outGeo = new THREE.TubeGeometry(initCurve, 14, radius * outlineScale, 10, false);
  const outMesh = new THREE.Mesh(outGeo, _outMat);
  const grp = new THREE.Group();
  grp.add(mesh, outMesh);

  function update(S, C, T) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(S[0], S[1], S[2] || 0),
      new THREE.Vector3(C[0], C[1], C[2] || 0),
      new THREE.Vector3(T[0], T[1], T[2] || 0)
    );
    mesh.geometry.dispose();
    mesh.geometry = new THREE.TubeGeometry(curve, 14, radius, 10, false);
    outMesh.geometry.dispose();
    outMesh.geometry = new THREE.TubeGeometry(curve, 14, radius * outlineScale, 10, false);
  }
  return { group: grp, update };
}

export function createChar3D(spec) {
  const col = spec.colors;
  const isBear = spec.kind === "bear";
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group(); // receives jump
  root.add(bodyRoot);

  const upper = new THREE.Group(); // receives crouch, lean, squash
  bodyRoot.add(upper);

  // ---- 1. SINGLE-PIECE LATHE TORSO (no colliding boxes!) ----
  const lathePts = spec.torsoProfile.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  // LatheGeometry: x = r*sin(phi), z = r*cos(phi) -> phiStart = Math.PI puts u = 0.5 DEAD FRONT (+Z)!
  const torsoGeo = new THREE.LatheGeometry(lathePts, 28, Math.PI, Math.PI * 2);
  const torsoMesh = new THREE.Mesh(torsoGeo, toonMat({ map: makeTorsoTexture(spec) }));
  torsoMesh.scale.set(1, 1, spec.flatten);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  addOutline(torsoMesh, [1.04, 1.02, 1.04]);
  upper.add(torsoMesh);

  // Bear tail
  if (isBear) {
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), toonMat({ color: col.fur }));
    tail.scale.set(1.0, 0.9, 1.2);
    tail.position.set(-0.36, 0.78, -0.42);
    addOutline(tail, 1.12);
    upper.add(tail);
  }

  // Human neck
  if (!isBear) {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 14), toonMat({ color: col.skinShade }));
    neck.position.set(0, 2.2, 0);
    addOutline(neck, [1.14, 1.02, 1.14]);
    upper.add(neck);
  }

  // ---- 2. SMOOTH 3D HEAD WITH LIVE 2D ANIMATED FACE TEXTURE! ----
  const headPivot = new THREE.Group();
  headPivot.position.set(0, spec.head.cy, 0);
  upper.add(headPivot);

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 1024;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;

  // phiStart = -PI/2 maps u = 0.5 cleanly to +Z (front) with zero horizontal mirroring!
  const headGeo = new THREE.SphereGeometry(spec.head.r, 36, 24, -Math.PI / 2, Math.PI * 2);
  const headMesh = new THREE.Mesh(headGeo, toonMat({ map: faceTex }));
  headMesh.scale.set(spec.head.sx, spec.head.sy, spec.head.sz);
  headMesh.castShadow = true;
  headMesh.receiveShadow = false; // keeps face texture crisp with zero self-shadow acne
  addOutline(headMesh, 1.038);
  headPivot.add(headMesh);

  // Hair + backwards cap (Human) OR round ears (Bear)
  // Note: back hair is painted directly into the head CanvasTexture (u < 0.28 & u > 0.72)
  // so it can NEVER clip or cover the front face from any angle!
  if (!isBear) {
    const hairMat = toonMat({ color: col.hair });

    // Side & lower-back spikes (cleanly behind z <= -0.14 so they never clip face/glasses!)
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
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
      addOutline(sp, 1.09);
      headPivot.add(sp);
    }

    // Backwards cap dome (sitting cleanly HIGH on crown)
    const capMat = toonMat({ color: col.cap });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(spec.head.r * 1.09, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
      capMat
    );
    capDome.position.set(0, 0.12, -0.02);
    capDome.scale.set(1.02, 0.92, 1.02);
    addOutline(capDome, 1.035);
    headPivot.add(capDome);

    // Backwards cap visor pointing left-back (matching Image 3!)
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.42), capMat);
    visor.position.set(-0.76, 0.40, -0.22);
    visor.rotation.set(0.06, -0.35, 0.12);
    addOutline(visor, [1.05, 1.25, 1.06]);
    headPivot.add(visor);

    // Cream rectangular patch on front of cap
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.04),
      toonMat({ color: col.capPatch })
    );
    patch.position.set(0.14, 0.56, 0.52);
    patch.rotation.set(-0.42, 0.22, 0);
    addOutline(patch, 1.12);
    headPivot.add(patch);
  } else {
    // Bear round 3D ears + cute top tuft
    const furMat = toonMat({ color: col.fur });
    const earInMat = toonMat({ color: col.earInner });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), furMat);
      ear.scale.set(1.0, 1.0, 0.58);
      ear.position.set(side * 0.56, 0.52, -0.02);
      addOutline(ear, 1.1);
      headPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), earInMat);
      inner.scale.set(1.0, 1.0, 0.4);
      inner.position.set(side * 0.54, 0.51, 0.075);
      headPivot.add(inner);
    }
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 6), furMat);
    tuft.position.set(0.02, 0.69, 0.0);
    tuft.rotation.z = -0.18;
    addOutline(tuft, 1.12);
    headPivot.add(tuft);
  }

  // ---- 3. RUBBER-HOSE 3D ARMS + SHORT SLEEVES + MITTEN HANDS ----
  const skinCol = isBear ? col.fur : col.skin;
  const armL = buildTubeLimb(spec.armR, skinCol, 1.22);
  const armR = buildTubeLimb(spec.armR, skinCol, 1.22);
  const slvL = buildTubeLimb(spec.sleeveR, col.black, 1.15);
  const slvR = buildTubeLimb(spec.sleeveR, col.black, 1.15);
  upper.add(armL.group, armR.group, slvL.group, slvR.group);

  const handL = new THREE.Mesh(new THREE.SphereGeometry(spec.handR, 14, 12), toonMat({ color: skinCol }));
  const handR = new THREE.Mesh(new THREE.SphereGeometry(spec.handR, 14, 12), toonMat({ color: skinCol }));
  addOutline(handL, 1.18);
  addOutline(handR, 1.18);
  upper.add(handL, handR);

  // ---- 4. RUBBER-HOSE 3D LEGS + SHOES/PAWS ----
  const legL = buildTubeLimb(spec.legR, col.black, 1.15);
  const legR = buildTubeLimb(spec.legR, col.black, 1.15);
  bodyRoot.add(legL.group, legR.group);

  for (const side of [-1, 1]) {
    if (isBear) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), toonMat({ color: col.black }));
      paw.scale.set(1.15, 0.56, 1.35);
      paw.position.set(side * 0.28, 0.11, 0.08);
      addOutline(paw, 1.1);
      bodyRoot.add(paw);
    } else {
      const shoeGrp = new THREE.Group();
      shoeGrp.position.set(side * 0.27, 0.0, 0.08);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.48), toonMat({ color: col.black }));
      top.position.y = 0.14;
      addOutline(top, 1.09);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.52), toonMat({ color: col.sole }));
      sole.position.y = 0.04;
      addOutline(sole, 1.07);
      shoeGrp.add(top, sole);
      bodyRoot.add(shoeGrp);
    }
  }

  // Helper: paints the 2D face cleanly onto the 3D head's front UV (with front bangs for human!)
  function paintHeadTexture(faceState) {
    const W = faceCanvas.width, H = faceCanvas.height;
    faceCtx.fillStyle = isBear ? col.fur : col.skin;
    faceCtx.fillRect(0, 0, W, H);

    // Draw exact same 2D face engine centered at u=0.5, v=0.5 (1:1 isotropic scale!)
    const fState3D = { ...faceState, turn: 0 }; // 3D head actually rotates via headYaw!
    drawFace(faceCtx, spec, fState3D, W * 0.5, H * 0.51, 178, 178, { templeTo: 1.05 });

    // For human: paint back hair (left/right edges of UV) + crisp spiky front bangs on forehead!
    if (!isBear) {
      faceCtx.fillStyle = col.hair;
      // Back half of sphere (u < 0.27 and u > 0.73) — cleanly behind ears!
      faceCtx.fillRect(0, 0, 276, H);
      faceCtx.fillRect(W - 276, 0, 276, H);
      // Spiky front bangs across forehead (u = 0.27 .. 0.73)
      faceCtx.strokeStyle = INK;
      faceCtx.lineWidth = 6;
      faceCtx.beginPath();
      faceCtx.moveTo(270, 0);
      faceCtx.lineTo(W - 270, 0);
      faceCtx.lineTo(W - 270, 178);
      const xL = 330, xR = 694;
      faceCtx.lineTo(xR, 178);
      const sp = 5;
      for (let i = 0; i <= sp * 2; i++) {
        const x = xR - (i / (sp * 2)) * (xR - xL);
        const y = i % 2 === 1 ? 208 : 154;
        faceCtx.lineTo(x, y);
      }
      faceCtx.lineTo(xL, 178);
      faceCtx.lineTo(270, 178);
      faceCtx.closePath();
      faceCtx.fill();
      faceCtx.stroke();
    }
    faceTex.needsUpdate = true;
  }

  function quadPoint(P0, C, P1, t) {
    const u = 1 - t;
    return [
      u * u * P0[0] + 2 * u * t * C[0] + t * t * P1[0],
      u * u * P0[1] + 2 * u * t * C[1] + t * t * P1[1],
    ];
  }

  function setPose(p) {
    root.position.x = p.x;
    bodyRoot.position.y = p.jump;

    const sq = p.squash;
    const sxq = 1 / Math.sqrt(sq);
    const co = p.crouch * 0.18;
    const th = -p.lean;
    upper.position.y = -co;
    upper.rotation.z = th;
    upper.scale.set(sxq, sq, sxq);

    // True 3D head rotation (turn + tilt!)
    headPivot.rotation.set(p.headPitch || 0, (p.face.turn || 0) * 0.42, -(p.headTilt || 0));

    // Update live 2D face texture
    paintHeadTexture(p.face);

    // Update rubber-hose 3D legs (planted ankles!)
    const cs = Math.cos(th), sn = Math.sin(th);
    const U = (x, y) => {
      const X = x * sxq, Y = y * sq;
      return [X * cs - Y * sn, X * sn + Y * cs - co];
    };
    const Uinv = (x, y) => {
      const Y0 = y + co;
      const X = x * cs + Y0 * sn;
      const Y = -x * sn + Y0 * cs;
      return [X / sxq, Y / sq];
    };

    for (const [side, leg] of [[-1, legL], [1, legR]]) {
      const hip = U(side * spec.hip[0], spec.hip[1]);
      // Anchor slightly inside shoe/paw top so legs NEVER detach when jumping!
      const ank = [side * spec.ankle[0], Math.max(0.12, spec.ankle[1] - 0.11)];
      const { T, C } = rubberHose(hip, ank, spec.legLen + 0.12, side, [side, 0]);
      leg.update([hip[0], hip[1], 0], [C[0], C[1], 0.06], [T[0], T[1], 0]);
    }

    // Update rubber-hose 3D arms + sleeves + hands
    for (const [side, arm, slv, hand, worldTgt] of [
      [-1, armL, slvL, handL, p.armL],
      [1, armR, slvR, handR, p.armR],
    ]) {
      const S = [side * spec.shoulder[0], spec.shoulder[1]];
      const tgt = Uinv(worldTgt[0] - p.x, worldTgt[1] - p.jump);
      const { T, C } = rubberHose(S, tgt, spec.armLen, side, [side, -1]);
      const zReach = Math.min(0.32, Math.max(0, (worldTgt[1] - 1.3) * 0.16));
      arm.update([S[0], S[1], 0.04], [C[0], C[1], 0.10 + zReach * 0.5], [T[0], T[1], 0.14 + zReach]);
      const slEnd = quadPoint(S, C, T, spec.sleeveT);
      const slMid = quadPoint(S, C, T, spec.sleeveT * 0.5);
      slv.update([S[0], S[1], 0.04], [slMid[0], slMid[1], 0.07], [slEnd[0], slEnd[1], 0.10]);
      hand.position.set(T[0], T[1], 0.14 + zReach);
    }
  }

  return { group: root, setPose };
}

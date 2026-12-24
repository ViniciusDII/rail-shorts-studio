// Reusable articulated 3D Animal model with 2D Toon Shader + Inverted-Hull Ink Outlines
// Faithful to Reference Image 2 (Bear/Marmot) + Deer Reference Video + Fox!
//
// Returns { group, rig, setPose(state) }

import * as THREE from "/lib/three.module.js";
import { toonMat, addInkOutline, INK_HEX, makeAlertMarker } from "./toon_shader.js";

function part(geo, color, outlineScale = 1.06, cast = true) {
  const m = new THREE.Mesh(geo, toonMat({ color }));
  m.castShadow = cast;
  m.receiveShadow = true;
  if (outlineScale > 0) addInkOutline(m, outlineScale, INK_HEX);
  return m;
}

export function createAnimal3D(opts = {}) {
  const {
    species = "bear",           // "bear" | "deer" | "fox"
    vestColor = species === "bear" ? 0x261e26 : species === "deer" ? 0x2d4f4f : 0xc99622,
    isDealer = false,
  } = opts;

  const fur = species === "bear" ? 0xe08f45 : species === "deer" ? 0xa56b44 : 0xe35f2c;
  const muzzleCol = species === "fox" ? 0xf8e9d6 : fur;
  const noseCol = species === "deer" ? 0x20242b : 0x45271a;

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.62;
  root.add(hips);

  const spine = new THREE.Group();
  hips.add(spine);

  // ---- CHUNKY PEAR-SHAPED TORSO (exact Image 2 silhouette!) ----
  const body = part(new THREE.SphereGeometry(0.46, 20, 16), vestColor, 1.05);
  body.scale.set(1.0, 1.18, 0.86);
  body.position.y = 0.42;
  spine.add(body);

  // Cute chunky tail peeking behind
  if (species === "bear" || species === "fox") {
    const tail = part(new THREE.SphereGeometry(species === "fox" ? 0.22 : 0.16, 12, 10), fur, 1.08);
    tail.scale.set(0.85, species === "fox" ? 1.55 : 1.25, 0.9);
    tail.position.set(-0.22, 0.16, -0.36);
    tail.rotation.z = 0.45;
    spine.add(tail);
  }

  // Belt + gold buckle + white name tag (Image 2 details!)
  const belt = part(new THREE.CylinderGeometry(0.45, 0.46, 0.12, 18), 0x1e1a22, 1.05);
  belt.position.y = 0.16;
  belt.scale.set(1.0, 1.0, 0.88);
  spine.add(belt);
  const buckle = part(new THREE.BoxGeometry(0.20, 0.14, 0.08), 0xf2c144, 1.12);
  buckle.position.set(0, 0.16, 0.39);
  spine.add(buckle);

  if (isDealer) {
    // Casino dealer white shirt V + bright crimson bowtie
    const shirt = part(new THREE.BoxGeometry(0.28, 0.34, 0.08), 0xffffff, 1.08);
    shirt.position.set(0, 0.68, 0.34);
    spine.add(shirt);
    const bowL = part(new THREE.ConeGeometry(0.085, 0.14, 4), 0xe6242d, 1.16);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.08, 0.78, 0.40);
    const bowR = part(new THREE.ConeGeometry(0.085, 0.14, 4), 0xe6242d, 1.16);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.08, 0.78, 0.40);
    spine.add(bowL, bowR);
  } else {
    // Shirt collar
    const collar = part(new THREE.CylinderGeometry(0.26, 0.34, 0.15, 12), 0x242024, 1.06);
    collar.position.set(0, 0.82, 0.02);
    collar.scale.set(1, 1, 0.86);
    spine.add(collar);
  }

  // Name badge (Image 2 signature!)
  const badge = part(new THREE.BoxGeometry(0.20, 0.11, 0.05), 0xfbf8f2, 1.12);
  badge.position.set(0.20, 0.56, 0.36);
  badge.rotation.y = 0.25;
  spine.add(badge);
  const badgeBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.026, 0.02),
    new THREE.MeshBasicMaterial({ color: INK_HEX })
  );
  badgeBar.position.set(0.20, 0.56, 0.39);
  badgeBar.rotation.y = 0.25;
  spine.add(badgeBar);

  // ---- HEAD ----
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.04);
  spine.add(head);

  const headMesh = part(new THREE.SphereGeometry(0.50, 28, 22), fur, 1.05, false);
  headMesh.scale.set(1.12, 0.94, 0.96);
  head.add(headMesh);

  // Fluffy cheek tufts (Image 2!)
  for (const side of [-1, 1]) {
    const tuft = part(new THREE.ConeGeometry(0.12, 0.22, 5), fur, 1.07);
    tuft.position.set(side * 0.52, -0.10, 0.0);
    tuft.rotation.z = side * -1.55;
    head.add(tuft);
  }

  // Species-specific ears & antlers
  if (species === "bear") {
    // Top cute hair tuft
    const topTuft = part(new THREE.ConeGeometry(0.12, 0.22, 5), fur, 1.08);
    topTuft.position.set(0.02, 0.50, 0.02);
    topTuft.rotation.z = -0.25;
    head.add(topTuft);

    for (const side of [-1, 1]) {
      const ear = part(new THREE.SphereGeometry(0.175, 14, 12), fur, 1.08);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(side * 0.42, 0.38, -0.02);
      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 8),
        toonMat({ color: 0xb85e2e })
      );
      inner.scale.set(1.0, 1.0, 0.4);
      inner.position.set(side * 0.42, 0.38, 0.05);
      head.add(ear, inner);
    }
  } else if (species === "deer") {
    // Iconic branching 3D antlers inspired by the deer reference video!
    const antCol = 0xdcc49c;
    for (const side of [-1, 1]) {
      const mainAnt = part(new THREE.CylinderGeometry(0.036, 0.056, 0.72, 8), antCol, 1.16);
      mainAnt.position.set(side * 0.34, 0.68, 0.0);
      mainAnt.rotation.z = side * -0.45;
      head.add(mainAnt);

      const branch1 = part(new THREE.CylinderGeometry(0.028, 0.038, 0.36, 8), antCol, 1.18);
      branch1.position.set(side * 0.52, 0.74, 0.04);
      branch1.rotation.z = side * -1.15;
      head.add(branch1);

      const branch2 = part(new THREE.CylinderGeometry(0.024, 0.034, 0.30, 8), antCol, 1.18);
      branch2.position.set(side * 0.38, 0.88, -0.02);
      branch2.rotation.z = side * 0.25;
      head.add(branch2);

      // Lateral deer ears
      const ear = part(new THREE.SphereGeometry(0.20, 12, 10), fur, 1.07);
      ear.scale.set(1.25, 0.52, 0.42);
      ear.position.set(side * 0.58, 0.22, -0.05);
      ear.rotation.z = side * 0.28;
      head.add(ear);
    }
  } else {
    // Fox pointy ears
    for (const side of [-1, 1]) {
      const ear = part(new THREE.ConeGeometry(0.18, 0.44, 5), fur, 1.08);
      ear.position.set(side * 0.36, 0.48, 0.0);
      ear.rotation.z = side * -0.35;
      head.add(ear);
      const tip = part(new THREE.ConeGeometry(0.09, 0.22, 5), 0x2a1d1a, 1.06);
      tip.position.set(side * 0.42, 0.62, 0.02);
      tip.rotation.z = side * -0.35;
      head.add(tip);
    }
  }

  // Slight 3D muzzle/snout
  const snout = part(
    new THREE.SphereGeometry(species === "deer" ? 0.21 : 0.16, 14, 12),
    muzzleCol,
    species === "deer" ? 1.06 : 0.0
  );
  snout.scale.set(1.25, 0.88, species === "deer" ? 1.15 : 0.72);
  snout.position.set(0, -0.10, species === "deer" ? 0.46 : 0.39);
  head.add(snout);

  const nose = part(new THREE.SphereGeometry(species === "deer" ? 0.11 : 0.075, 12, 10), noseCol, 1.12, false);
  nose.scale.set(1.25, 0.85, 0.78);
  nose.position.set(0, -0.05, species === "deer" ? 0.64 : 0.485);
  head.add(nose);

  // ---- EXPRESSIVE 3D EYES (Image 2 deadpan heavy lids OR huge O_O shock!) ----
  const eyes = [];
  for (const side of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(side * 0.20, 0.08, 0.42);
    head.add(eg);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sclera.scale.set(1.08, 0.90, 0.46);
    addInkOutline(sclera, 1.12, INK_HEX);
    eg.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 10, 10),
      new THREE.MeshBasicMaterial({ color: INK_HEX })
    );
    pupil.scale.set(1, 1, 0.5);
    pupil.position.set(0, -0.004, 0.056);
    eg.add(pupil);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.125, 0.06),
      new THREE.MeshBasicMaterial({ color: fur })
    );
    lid.position.set(0, 0.078, 0.046);
    const lash = new THREE.Mesh(
      new THREE.BoxGeometry(0.295, 0.024, 0.066),
      new THREE.MeshBasicMaterial({ color: INK_HEX })
    );
    lash.position.set(0, -0.056, 0.002);
    lid.add(lash);
    eg.add(lid);

    eyes.push({ eg, sclera, pupil, lid, side });
  }

  // Mouth (grumpy frown bar OR shocked open oval OR happy grin)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.22, 0.46);
  head.add(mouthGroup);

  const frown = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, 0.16, 4, 8),
    new THREE.MeshBasicMaterial({ color: INK_HEX })
  );
  frown.rotation.z = Math.PI / 2;
  mouthGroup.add(frown);

  const openMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x6e1824 })
  );
  openMouth.scale.set(1.0, 1.1, 0.45);
  addInkOutline(openMouth, 1.18, INK_HEX);
  openMouth.visible = false;
  mouthGroup.add(openMouth);

  // Alert markers
  const alertL = makeAlertMarker("exclaim");
  const alertR = makeAlertMarker("exclaim");
  alertL.position.set(-0.62, 0.52, 0.1);
  alertL.rotation.z = 0.25;
  alertR.position.set(0.62, 0.52, 0.1);
  alertR.rotation.z = -0.25;
  head.add(alertL, alertR);

  // ---- STUBBY ARTICULATED 3D ARMS ----
  function buildArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.44, 0.66, 0);
    spine.add(sh);
    const sleeve = part(new THREE.CylinderGeometry(0.11, 0.10, 0.24, 10), vestColor, 1.09);
    sleeve.position.y = -0.10;
    sh.add(sleeve);
    const paw = part(new THREE.CapsuleGeometry(0.095, 0.24, 6, 10), fur, 1.09);
    paw.position.y = -0.32;
    sh.add(paw);
    return { shoulder: sh };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // ---- STUBBY ARTICULATED 3D LEGS ----
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.22, 0.04, 0);
    hips.add(hip);
    const leg = part(new THREE.CylinderGeometry(0.15, 0.135, 0.50, 12), 0x262229, 1.08);
    leg.position.y = -0.24;
    hip.add(leg);
    const paw = part(new THREE.SphereGeometry(0.16, 12, 10), 0x262229, 1.08);
    paw.scale.set(1.05, 0.55, 1.45);
    paw.position.set(0, -0.52, 0.08);
    hip.add(paw);
    return { hip };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  function setPose(s = {}) {
    const {
      jumpY = 0,
      squash = 1.0,
      torsoLean = 0,
      torsoTwist = 0,
      headYaw = 0,
      headPitch = 0,
      headRoll = 0,
      lShoulder = [0, 0, 0.22],
      rShoulder = [0, 0, -0.22],
      expr = "deadpan",
      blink = false,
      lookX = 0,
      lookY = 0,
      alertPop = 0,
    } = s;

    hips.position.y = 0.62 + jumpY;
    spine.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    spine.rotation.set(torsoLean, torsoTwist, 0);
    head.rotation.set(headPitch, headYaw, headRoll);

    armL.shoulder.rotation.set(lShoulder[0], lShoulder[1], lShoulder[2]);
    armR.shoulder.rotation.set(rShoulder[0], rShoulder[1], rShoulder[2]);

    for (const e of eyes) {
      const isShock = expr === "shock";
      if (blink) {
        e.sclera.scale.set(1.08, 0.14, 0.45);
        e.pupil.visible = false;
        e.lid.visible = false;
      } else if (expr === "ecstatic") {
        e.sclera.scale.set(1.10, 0.28, 0.45);
        e.pupil.visible = false;
        e.lid.visible = false;
      } else {
        e.sclera.scale.set(isShock ? 1.24 : 1.08, isShock ? 1.28 : 0.90, 0.46);
        e.pupil.visible = true;
        e.pupil.scale.setScalar(isShock ? 0.62 : 1.0);
        e.pupil.position.set(lookX * 0.052, lookY * 0.036, 0.056);
        e.lid.visible = expr === "deadpan" || expr === "focused";
        e.lid.rotation.z = expr === "deadpan" ? e.side * -0.10 : e.side * -0.18;
      }
    }

    frown.visible = expr === "deadpan" || expr === "focused";
    openMouth.visible = expr === "shock" || expr === "ecstatic";
    if (expr === "shock") openMouth.scale.set(0.95, 1.32, 0.45);
    if (expr === "ecstatic") openMouth.scale.set(1.38, 0.95, 0.45);

    const showAlert = alertPop > 0.02;
    alertL.visible = alertR.visible = showAlert;
    if (showAlert) {
      alertL.scale.setScalar(alertPop);
      alertR.scale.setScalar(alertPop);
    }
  }

  setPose({});
  return { group: root, rig: { hips, spine, head, armL, armR, legL, legR }, setPose };
}

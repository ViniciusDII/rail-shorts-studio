// Reusable articulated 3D Humanoid model with 2D Toon Shader + Inverted-Hull Ink Outlines
// Faithful to Reference Image 1: big stylized head, spiky layered hair, optional cap & glasses,
// expressive 3D eyes with sliding heavy upper eyelids, articulated shoulders/elbows/hands,
// articulated hips/knees/sneakers with white sole trim!
//
// Returns { group, rig, setPose(state) }

import * as THREE from "/lib/three.module.js";
import { toonMat, addInkOutline, INK_HEX, makeSweatDrop, makeAlertMarker } from "./toon_shader.js";

function part(geo, color, outlineScale = 1.06, cast = true) {
  const m = new THREE.Mesh(geo, toonMat({ color }));
  m.castShadow = cast;
  m.receiveShadow = true;
  if (outlineScale > 0) addInkOutline(m, outlineScale, INK_HEX);
  return m;
}

export function createHumanoid3D(opts = {}) {
  const {
    outfit = "tuxedo",         // "tuxedo" | "worker_cap" | "lady"
    skin = 0xffd2ab,
    hairColor = 0x1e1c24,
    vestColor = 0xf5822a,
  } = opts;

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 1.02;
  root.add(hips);

  const torsoColor =
    outfit === "tuxedo" ? 0x22202b : outfit === "worker_cap" ? vestColor : 0xc42040;
  const sleeveColor =
    outfit === "tuxedo" ? 0x22202b : outfit === "worker_cap" ? 0x26242a : 0xc42040;
  const pantsColor =
    outfit === "worker_cap" ? 0x27252c : outfit === "lady" ? skin : 0x1d1b24;

  // ---- SPINE & TORSO ----
  const spine = new THREE.Group();
  hips.add(spine);

  const torsoGeo = new THREE.CylinderGeometry(0.28, 0.31, 0.72, 16);
  const torso = part(torsoGeo, torsoColor, [1.06, 1.03, 1.09]);
  torso.position.y = 0.39;
  torso.scale.set(1.0, 1.0, 0.78);
  spine.add(torso);

  // Pelvis cap so hips connect seamlessly
  const pelvis = part(new THREE.CylinderGeometry(0.30, 0.27, 0.16, 14), pantsColor, 1.06);
  pelvis.position.y = 0.04;
  pelvis.scale.set(1.0, 1.0, 0.78);
  spine.add(pelvis);

  // Belt + gold buckle (signature detail in both references!)
  const belt = part(new THREE.CylinderGeometry(0.315, 0.315, 0.10, 16), 0x1b1920, 1.05);
  belt.position.y = 0.13;
  belt.scale.set(1.0, 1.0, 0.80);
  spine.add(belt);
  const buckle = part(new THREE.BoxGeometry(0.16, 0.12, 0.07), 0xf2c144, 1.12);
  buckle.position.set(0, 0.13, 0.245);
  spine.add(buckle);

  if (outfit === "tuxedo") {
    // Crisp white shirt front V
    const shirt = part(new THREE.BoxGeometry(0.24, 0.38, 0.05), 0xffffff, 1.08);
    shirt.position.set(0, 0.56, 0.22);
    spine.add(shirt);
    // Bold red 3D bowtie!
    const bowL = part(new THREE.ConeGeometry(0.08, 0.13, 4), 0xe6242d, 1.15);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.075, 0.68, 0.265);
    const bowR = part(new THREE.ConeGeometry(0.08, 0.13, 4), 0xe6242d, 1.15);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.075, 0.68, 0.265);
    const bowC = part(new THREE.SphereGeometry(0.036, 8, 8), 0xe6242d, 1.2);
    bowC.position.set(0, 0.68, 0.275);
    spine.add(bowL, bowR, bowC);
    // Gold pocket square
    const pocket = part(new THREE.BoxGeometry(0.11, 0.06, 0.04), 0xffe454, 1.15);
    pocket.position.set(0.15, 0.51, 0.235);
    spine.add(pocket);
    // Dark lapels
    for (const side of [-1, 1]) {
      const lapel = part(new THREE.BoxGeometry(0.09, 0.36, 0.06), 0x16141c, 1.08);
      lapel.position.set(side * 0.125, 0.55, 0.22);
      lapel.rotation.z = side * -0.22;
      spine.add(lapel);
    }
  } else if (outfit === "worker_cap") {
    // Collar + white name badge (exact Image 1 match!)
    const collar = part(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 12), 0x26242a, 1.06);
    collar.position.set(0, 0.72, 0);
    collar.scale.set(1.0, 1.0, 0.8);
    spine.add(collar);
    const badge = part(new THREE.BoxGeometry(0.17, 0.10, 0.04), 0xfaf7f0, 1.12);
    badge.position.set(0.14, 0.52, 0.235);
    spine.add(badge);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.022, 0.02),
      new THREE.MeshBasicMaterial({ color: INK_HEX })
    );
    bar.position.set(0.14, 0.52, 0.258);
    spine.add(bar);
  } else {
    // Lady dress skirt flare
    const skirt = part(new THREE.ConeGeometry(0.46, 0.56, 16), 0xc42040, 1.05);
    skirt.position.y = -0.02;
    spine.add(skirt);
    const broach = part(new THREE.SphereGeometry(0.06, 10, 10), 0xffe454, 1.15);
    broach.position.set(0, 0.62, 0.25);
    spine.add(broach);
  }

  // ---- NECK & HEAD ----
  const neck = new THREE.Group();
  neck.position.set(0, 0.77, 0);
  spine.add(neck);

  const neckCyl = part(new THREE.CylinderGeometry(0.095, 0.105, 0.16, 10), skin, 1.08);
  neckCyl.position.y = 0.05;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.position.set(0, 0.54, 0);
  neck.add(head);

  // Big round stylized head (smooth 32x24, NO self-shadow acne so skin stays crisp cel-shaded!)
  const headMesh = part(new THREE.SphereGeometry(0.47, 32, 24), skin, 1.045, false);
  headMesh.scale.set(1.06, 0.96, 0.94);
  head.add(headMesh);

  // ---- SPIKY 3D HAIR (Image 1 silhouette — forehead stays 100% clean!) ----
  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  const hairCap = part(
    new THREE.SphereGeometry(0.495, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairColor,
    1.035,
    false
  );
  hairCap.scale.set(1.08, 0.98, 0.96);
  hairCap.position.set(0, 0.08, -0.05);
  hairCap.rotation.x = -0.52;
  hairGroup.add(hairCap);

  // Back hair bowl/spikes cleanly BEHIND the face plane
  const backHair = part(new THREE.SphereGeometry(0.47, 20, 16), hairColor, 1.035, false);
  backHair.scale.set(1.05, 0.96, 0.62);
  backHair.position.set(0, 0.03, -0.24);
  hairGroup.add(backHair);

  // Chunky layered spikes around sides & back (cleanly behind forehead!)
  const spikeGeo = new THREE.ConeGeometry(0.155, 0.34, 5);
  const spikeDefs = [
    [-0.44, 0.06, -0.08, 0.0, 0.0, 1.55],
    [-0.45, -0.14, -0.12, 0.1, 0.0, 1.95],
    [-0.36, -0.30, -0.16, 0.2, 0.0, 2.35],
    [0.44, 0.06, -0.08, 0.0, 0.0, -1.55],
    [0.45, -0.14, -0.12, 0.1, 0.0, -1.95],
    [0.36, -0.30, -0.16, 0.2, 0.0, -2.35],
    [0.0, 0.44, -0.18, -0.65, 0.0, 0.0],
    [-0.24, 0.38, -0.19, -0.55, 0.0, 0.55],
    [0.24, 0.38, -0.19, -0.55, 0.0, -0.55],
  ];
  for (const [sx, sy, sz, rx, ry, rz] of spikeDefs) {
    const sp = part(spikeGeo, hairColor, 1.05, false);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, ry, rz);
    hairGroup.add(sp);
  }

  // Front spiky bangs resting cleanly HIGH on forehead (never covering eyes!)
  const bangGeo = new THREE.ConeGeometry(0.125, 0.24, 5);
  for (const [bx, by, bz, rz] of [
    [-0.24, 0.30, 0.34, 2.95],
    [-0.08, 0.33, 0.38, 3.12],
    [0.09, 0.33, 0.38, -3.10],
    [0.25, 0.30, 0.34, -2.92],
  ]) {
    const bg = part(bangGeo, hairColor, 1.04, false);
    bg.position.set(bx, by, bz);
    bg.rotation.set(0.32, 0, rz);
    hairGroup.add(bg);
  }

  // Optional backward baseball cap (EXACT Image 1 match!)
  if (outfit === "worker_cap") {
    const capDome = part(
      new THREE.SphereGeometry(0.515, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      0x27252b,
      1.045
    );
    capDome.scale.set(1.09, 0.88, 1.05);
    capDome.position.set(0, 0.16, -0.02);
    head.add(capDome);
    // Backward visor
    const brim = part(new THREE.BoxGeometry(0.46, 0.06, 0.44), 0x27252b, 1.06);
    brim.position.set(0, 0.18, -0.58);
    brim.rotation.x = 0.08;
    head.add(brim);
    // Cream front patch
    const patch = part(new THREE.BoxGeometry(0.24, 0.15, 0.04), 0xf0ece0, 1.12);
    patch.position.set(0.14, 0.30, 0.46);
    patch.rotation.set(-0.35, 0.25, 0);
    head.add(patch);
  }

  // ---- EXPRESSIVE 3D EYES, EYELIDS, BROWS & MOUTH ----
  const eyes = [];
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.165, 0.0, 0.405);
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sclera.scale.set(1.06, 0.92, 0.48);
    addInkOutline(sclera, 1.12, INK_HEX);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 10, 10),
      new THREE.MeshBasicMaterial({ color: INK_HEX })
    );
    pupil.scale.set(1, 1, 0.55);
    pupil.position.set(0, -0.005, 0.056);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.position.set(-0.014, 0.015, 0.022);
    pupil.add(glint);

    // Sliding heavy upper eyelid (clean flat skin tone + crisp bottom ink lash line!)
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.115, 0.055),
      new THREE.MeshBasicMaterial({ color: skin })
    );
    lid.position.set(0, 0.072, 0.044);
    const lash = new THREE.Mesh(
      new THREE.BoxGeometry(0.275, 0.022, 0.062),
      new THREE.MeshBasicMaterial({ color: INK_HEX })
    );
    lash.position.set(0, -0.052, 0.002);
    lid.add(lash);
    eyeGroup.add(lid);

    // Bold 3D eyebrow bar
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.18, 4, 8),
      new THREE.MeshBasicMaterial({ color: INK_HEX })
    );
    brow.rotation.z = Math.PI / 2;
    brow.position.set(0, 0.145, 0.06);
    eyeGroup.add(brow);

    eyes.push({ eyeGroup, sclera, pupil, lid, brow, side });
  }

  // Glasses frames for worker_cap (exact Image 1 match!)
  if (outfit === "worker_cap") {
    const gMat = toonMat({ color: 0x3b383d });
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 20), gMat);
      frame.scale.set(1.06, 0.84, 0.65);
      frame.position.set(side * 0.165, -0.01, 0.455);
      addInkOutline(frame, 1.18);
      head.add(frame);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.032, 0.03), gMat);
    bridge.position.set(0, 0.0, 0.46);
    head.add(bridge);
  }

  // Tiny crisp 3D nose
  const nose = part(new THREE.SphereGeometry(0.034, 8, 8), 0xeba97d, 1.15, false);
  nose.scale.set(0.7, 1.1, 0.85);
  nose.position.set(0, -0.075, 0.45);
  head.add(nose);

  // 3D Mouth assembly (switches cleanly between line, open, tense teeth, happy grin)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.195, 0.415);
  head.add(mouthGroup);

  const mouthLine = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.02, 0.14, 4, 8),
    new THREE.MeshBasicMaterial({ color: INK_HEX })
  );
  mouthLine.rotation.z = Math.PI / 2;
  mouthGroup.add(mouthLine);

  const mouthOpenMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x8f1a28 })
  );
  mouthOpenMesh.scale.set(1.1, 0.85, 0.45);
  addInkOutline(mouthOpenMesh, 1.18, INK_HEX);
  mouthOpenMesh.visible = false;
  mouthGroup.add(mouthOpenMesh);

  const teethBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.185, 0.068, 0.045),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  addInkOutline(teethBar, 1.15, INK_HEX);
  // Crisp comic tooth grid lines
  const tHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.011, 0.052), new THREE.MeshBasicMaterial({ color: INK_HEX }));
  teethBar.add(tHoriz);
  for (const tx of [-0.045, 0, 0.045]) {
    const tv = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.068, 0.052), new THREE.MeshBasicMaterial({ color: INK_HEX }));
    tv.position.x = tx;
    teethBar.add(tv);
  }
  teethBar.visible = false;
  mouthGroup.add(teethBar);

  // 3D Sweat drops on temples (for tense close-up!)
  const sweatDrops = [makeSweatDrop(), makeSweatDrop(), makeSweatDrop(), makeSweatDrop()];
  for (const sd of sweatDrops) head.add(sd);

  // 3D Alert / Sparkle markers above head
  const alertL = makeAlertMarker("exclaim");
  const alertR = makeAlertMarker("exclaim");
  alertL.position.set(-0.56, 0.48, 0.1);
  alertL.rotation.z = 0.25;
  alertR.position.set(0.56, 0.48, 0.1);
  alertR.rotation.z = -0.25;
  head.add(alertL, alertR);

  // ---- ARTICULATED 3D ARMS (shoulder -> upperArm -> elbow -> forearm -> hand) ----
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.34, 0.65, 0);
    spine.add(shoulder);

    const sleeveGeo = new THREE.CylinderGeometry(0.092, 0.082, 0.30, 12);
    const upper = part(sleeveGeo, sleeveColor, 1.09);
    upper.position.y = -0.15;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const forearmColor = outfit === "worker_cap" ? skin : sleeveColor;
    const foreGeo = new THREE.CylinderGeometry(0.078, 0.070, 0.29, 12);
    const fore = part(foreGeo, forearmColor, 1.09);
    fore.position.y = -0.14;
    elbow.add(fore);

    const hand = part(new THREE.SphereGeometry(0.098, 12, 12), skin, 1.1);
    hand.position.y = -0.30;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // ---- ARTICULATED 3D LEGS (hip -> thigh -> knee -> shin -> chunky sneaker!) ----
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0, 0);
    hips.add(hip);

    const thigh = part(new THREE.CylinderGeometry(0.115, 0.10, 0.46, 12), pantsColor, 1.08);
    thigh.position.y = -0.23;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.45, 0);
    hip.add(knee);

    const shin = part(new THREE.CylinderGeometry(0.098, 0.092, 0.43, 12), pantsColor, 1.08);
    shin.position.y = -0.21;
    knee.add(shin);

    // Chunky stylized sneakers with white sole trim (Image 1!)
    const foot = new THREE.Group();
    foot.position.set(0, -0.45, 0.09);
    knee.add(foot);
    const shoeTop = part(new THREE.BoxGeometry(0.22, 0.14, 0.38), 0x222028, 1.08);
    shoeTop.position.y = 0.02;
    const sole = part(new THREE.BoxGeometry(0.235, 0.06, 0.40), 0xf6f3ea, 1.06);
    sole.position.y = -0.065;
    foot.add(shoeTop, sole);

    return { hip, knee, foot };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // ---- REAL-TIME POSE CONTROLLER ----
  function setPose(s = {}) {
    const {
      jumpY = 0,
      squash = 1.0,
      torsoLean = 0,
      torsoTwist = 0,
      headYaw = 0,
      headPitch = 0,
      headRoll = 0,
      lShoulder = [0.05, 0, 0.16],
      lElbow = [-0.25, 0, 0],
      rShoulder = [0.05, 0, -0.16],
      rElbow = [-0.25, 0, 0],
      lHip = [0, 0, 0.04],
      lKnee = 0,
      rHip = [0, 0, -0.04],
      rKnee = 0,
      expr = "deadpan",
      mouthOpen = 0,
      blink = false,
      lookX = 0,
      lookY = 0,
      sweatPhase = 0,
      alertPop = 0,
    } = s;

    hips.position.y = 1.02 + jumpY;
    spine.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    spine.rotation.set(torsoLean, torsoTwist, 0);
    head.rotation.set(headPitch, headYaw, headRoll);

    armL.shoulder.rotation.set(lShoulder[0], lShoulder[1], lShoulder[2]);
    armL.elbow.rotation.set(lElbow[0], lElbow[1], lElbow[2]);
    armR.shoulder.rotation.set(rShoulder[0], rShoulder[1], rShoulder[2]);
    armR.elbow.rotation.set(rElbow[0], rElbow[1], rElbow[2]);

    legL.hip.rotation.set(lHip[0], lHip[1], lHip[2]);
    legL.knee.rotation.x = lKnee;
    legR.hip.rotation.set(rHip[0], rHip[1], rHip[2]);
    legR.knee.rotation.x = rKnee;

    // Facial expressions
    for (const e of eyes) {
      const isShock = expr === "shock" || expr === "sweat_tense";
      if (blink) {
        e.sclera.scale.set(1.06, 0.14, 0.45);
        e.pupil.visible = false;
        e.lid.visible = false;
      } else if (expr === "ecstatic") {
        e.sclera.scale.set(1.08, 0.28, 0.45);
        e.pupil.visible = false;
        e.lid.visible = false;
      } else {
        e.sclera.scale.set(isShock ? 1.18 : 1.06, isShock ? 1.18 : 0.92, 0.48);
        e.pupil.visible = true;
        e.pupil.scale.setScalar(expr === "shock" ? 0.65 : expr === "sweat_tense" ? 0.78 : 1.0);
        e.pupil.position.set(lookX * 0.048, lookY * 0.036, 0.056);
        e.lid.visible = expr === "deadpan" || expr === "smug" || expr === "determined";
        e.lid.position.y = expr === "smug" ? 0.068 : expr === "determined" ? 0.082 : 0.074;
        e.lid.rotation.z = expr === "determined" ? e.side * -0.18 : 0;
      }

      // Eyebrow angles
      if (expr === "determined") {
        e.brow.position.y = 0.125;
        e.brow.rotation.z = Math.PI / 2 + e.side * -0.24;
      } else if (isShock || expr === "ecstatic") {
        e.brow.position.y = 0.195;
        e.brow.rotation.z = Math.PI / 2 + e.side * 0.18;
      } else if (expr === "smug") {
        e.brow.position.y = e.side < 0 ? 0.128 : 0.158;
        e.brow.rotation.z = Math.PI / 2 + e.side * -0.08;
      } else {
        e.brow.position.y = 0.145;
        e.brow.rotation.z = Math.PI / 2;
      }
    }

    // Mouth morphing
    mouthLine.visible = false;
    mouthOpenMesh.visible = false;
    teethBar.visible = false;
    if (expr === "sweat_tense") {
      teethBar.visible = true;
      teethBar.scale.set(1.15, 1.35, 1);
      teethBar.position.y = 0;
    } else if (expr === "ecstatic") {
      mouthOpenMesh.visible = true;
      mouthOpenMesh.scale.set(1.55, 1.25, 0.45);
      teethBar.visible = true;
      teethBar.scale.set(1.2, 0.65, 1);
      teethBar.position.y = 0.045;
    } else if (expr === "shock") {
      mouthOpenMesh.visible = true;
      mouthOpenMesh.scale.set(0.82, 1.25, 0.45);
    } else if (mouthOpen > 0.12) {
      mouthOpenMesh.visible = true;
      mouthOpenMesh.scale.set(1.05, 0.45 + mouthOpen * 0.78, 0.45);
    } else {
      mouthLine.visible = true;
      mouthLine.rotation.z = expr === "smug" ? Math.PI / 2 + 0.16 : Math.PI / 2;
    }

    // Animated 3D sweat drops sliding cleanly down front temples (visible in close-up!)
    for (let i = 0; i < sweatDrops.length; i++) {
      const sd = sweatDrops[i];
      if (sweatPhase <= 0) {
        sd.visible = false;
        continue;
      }
      sd.visible = true;
      const side = i % 2 === 0 ? 1 : -1;
      const p = (sweatPhase + i * 0.27) % 1.0;
      sd.position.set(
        side * (0.29 + (i > 1 ? 0.07 : 0.0)),
        0.18 - p * 0.34,
        0.43
      );
      const sc = Math.sin(p * Math.PI) * 1.15 + 0.35;
      sd.scale.setScalar(sc);
    }

    // Comic alerts
    const showAlert = alertPop > 0.02;
    alertL.visible = alertR.visible = showAlert;
    if (showAlert) {
      alertL.scale.setScalar(alertPop);
      alertR.scale.setScalar(alertPop);
    }
  }

  setPose({});
  return { group: root, rig: { hips, spine, neck, head, armL, armR, legL, legR }, setPose };
}

// SHARED 4-SECOND INTERACTIVE CHOREOGRAPHY (120 frames @ 30fps)
// Drives BOTH the 2D Puppet renderer AND the 3D Toon renderer with identical motion
// so the user can compare 2D vs 3D side by side!
//
// Beats:
//   0.0 - 1.2s (f0..35):   Human turns to Bear & talks animatedly; Bear listens deadpan + blinks
//   1.2 - 2.2s (f36..65):  Human leans in excitedly pointing; Bear widens eyes (O_O) & hops back!
//   2.2 - 3.1s (f66..92):  Both burst laughing (happy + grin) & give a synchronized HIGH-FIVE!
//   3.1 - 4.0s (f93..119): Both crouch -> jump joyfully together with squash-and-stretch & wave!

import { clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutBack } from "./ease.js";

export const TOTAL_FRAMES = 120;
export const FPS = 30;

export function getChoreo(f) {
  const t = f / FPS;

  // Base world positions (side by side with comfortable breathing room!)
  const hx = -1.16;
  const bx = 1.16;

  // Natural idle breathing & blinks
  const hBreath = Math.sin(t * 4.2) * 0.025;
  const bBreath = Math.sin(t * 3.8 + 1.1) * 0.028;
  const hBlink = (f >= 18 && f <= 20) || (f >= 106 && f <= 108);
  const bBlink = (f >= 24 && f <= 26);

  // Beat progress values
  const talkP = smoothstep(4, 14, f) * (1 - smoothstep(58, 66, f));
  const exciteP = smoothstep(34, 46, f) * (1 - smoothstep(64, 70, f));
  const shockP = smoothstep(40, 46, f) * (1 - smoothstep(64, 70, f));
  const laughP = smoothstep(66, 72, f);
  const hfReach = smoothstep(68, 79, f) * (1 - smoothstep(87, 94, f));
  const hfImpact = f >= 79 && f <= 88 ? easeOutBack(clamp((f - 79) / 4)) * (1 - smoothstep(84, 89, f)) : 0;

  // Jump cycle at 3.1s..4.0s (f93..119): anticipation crouch (93..98) -> jump (99..114) -> settle (115..119)
  let hCrouch = 0, hJump = 0, hSquash = 1 + hBreath;
  let bCrouch = 0, bJump = 0, bSquash = 1 + bBreath;

  if (f >= 40 && f < 56) {
    // Bear startled mini-hop back!
    const sp = (f - 40) / 16;
    bJump = Math.sin(sp * Math.PI) * 0.24;
    bSquash = 1 + Math.sin(sp * Math.PI) * 0.14;
  }

  if (f >= 92 && f < 99) {
    // Shared anticipation crouch!
    const cp = easeOutCubic((f - 92) / 7);
    hCrouch = cp * 0.85;
    bCrouch = cp * 0.85;
    hSquash = 1 - cp * 0.13;
    bSquash = 1 - cp * 0.14;
  } else if (f >= 99 && f < 115) {
    // Joyful synchronized jump!
    const jp = (f - 99) / 16;
    const arc = Math.sin(jp * Math.PI);
    hJump = arc * 0.72;
    bJump = Math.sin(clamp((f - 100) / 15) * Math.PI) * 0.62;
    hSquash = 1 + (arc - 0.35) * 0.18;
    bSquash = 1 + (arc - 0.35) * 0.18;
  } else if (f >= 115) {
    // Soft squash landing bounce
    const lp = (f - 115) / 5;
    const dip = Math.sin(lp * Math.PI);
    hCrouch = dip * 0.35;
    bCrouch = dip * 0.35;
    hSquash = 1 - dip * 0.09;
    bSquash = 1 - dip * 0.10;
  }

  // ---- HUMAN POSE ----
  const hMouthOpen = talkP > 0.1 ? (0.35 + 0.65 * Math.abs(Math.sin(t * 16.5))) * talkP : 0;
  let hEyes = "half", hMouth = "flat", hBrow = 0;
  if (laughP > 0.4) {
    hEyes = "happy"; hMouth = "grin"; hBrow = 0.65;
  } else if (exciteP > 0.3) {
    hEyes = "open"; hMouth = "talk"; hBrow = 0.75;
  } else if (talkP > 0.1) {
    hEyes = "half"; hMouth = "talk"; hBrow = 0.25;
  }
  if (hBlink && hEyes !== "happy") hEyes = "closed";

  // Human hand targets in world space
  let hArmL = [hx - 0.68, 1.18 + Math.sin(t * 4) * 0.04];
  let hArmR = [hx + 0.68, 1.18 + Math.cos(t * 4) * 0.04];

  if (talkP > 0.05) {
    // Right hand gesturing while talking/pointing toward bear!
    const gx = lerp(hx + 0.68, hx + 0.96 + exciteP * 0.18, talkP);
    const gy = lerp(1.18, 1.88 + Math.sin(t * 11) * 0.14 + exciteP * 0.22, talkP);
    hArmR = [gx, gy];
  }
  if (hfReach > 0.02) {
    // High-five target dead center between them!
    hArmR = [lerp(hArmR[0], -0.04, easeOutCubic(hfReach)), lerp(hArmR[1], 2.28, easeOutCubic(hfReach))];
    hArmL = [lerp(hArmL[0], hx - 0.78, hfReach), lerp(hArmL[1], 1.55, hfReach)];
  }
  if (f >= 96) {
    // Victory arms raised + waving!
    const wp = smoothstep(96, 102, f);
    const wave = Math.sin(t * 18) * 0.16;
    hArmL = [lerp(hArmL[0], hx - 0.85 + wave, wp), lerp(hArmL[1], 2.95 + hJump, wp)];
    hArmR = [lerp(hArmR[0], hx + 0.85 - wave, wp), lerp(hArmR[1], 2.95 + hJump, wp)];
  }

  const human = {
    x: hx + exciteP * 0.14 + hfReach * 0.10,
    jump: hJump,
    crouch: hCrouch,
    squash: hSquash,
    lean: exciteP * 0.14 + hfReach * 0.08 - (f >= 99 && f < 115 ? 0.05 : 0),
    headTilt: exciteP * -0.09 + Math.sin(t * 5) * 0.04,
    armL: hArmL,
    armR: hArmR,
    face: {
      eyes: hEyes,
      lookX: laughP > 0.5 ? 0 : 0.72,
      lookY: exciteP * -0.15,
      browL: hBrow,
      browR: hBrow,
      mouth: hMouth,
      open: laughP > 0.5 ? 0.85 : hMouthOpen,
      turn: laughP > 0.5 ? 0.15 : 0.65,
    },
  };

  // ---- BEAR POSE ----
  let bEyes = "half", bMouth = "frown", bBrow = -0.1;
  if (laughP > 0.4) {
    bEyes = "happy"; bMouth = "grin"; bBrow = 0.75;
  } else if (shockP > 0.25) {
    bEyes = "wide"; bMouth = "o"; bBrow = 0.95;
  }
  if (bBlink && bEyes !== "happy" && bEyes !== "wide") bEyes = "closed";

  let bArmL = [bx - 0.78, 0.86 + Math.sin(t * 3.8 + 1) * 0.04];
  let bArmR = [bx + 0.78, 0.86 + Math.cos(t * 3.8 + 1) * 0.04];

  if (shockP > 0.05) {
    // Bear throws paws up in shock!
    bArmL = [lerp(bArmL[0], bx - 0.92, shockP), lerp(bArmL[1], 1.72, shockP)];
    bArmR = [lerp(bArmR[0], bx + 0.92, shockP), lerp(bArmR[1], 1.72, shockP)];
  }
  if (hfReach > 0.02) {
    // Bear reaches left paw to meet Human's right hand at center!
    bArmL = [lerp(bArmL[0], 0.04, easeOutCubic(hfReach)), lerp(bArmL[1], 2.28, easeOutCubic(hfReach))];
    bArmR = [lerp(bArmR[0], bx + 0.86, hfReach), lerp(bArmR[1], 1.35, hfReach)];
  }
  if (f >= 96) {
    const wp = smoothstep(96, 102, f);
    const wave = Math.sin(t * 18 + 0.5) * 0.16;
    bArmL = [lerp(bArmL[0], bx - 0.92 + wave, wp), lerp(bArmL[1], 2.22 + bJump, wp)];
    bArmR = [lerp(bArmR[0], bx + 0.92 - wave, wp), lerp(bArmR[1], 2.22 + bJump, wp)];
  }

  const bear = {
    x: bx + shockP * 0.16 - hfReach * 0.10,
    jump: bJump,
    crouch: bCrouch,
    squash: bSquash,
    lean: -shockP * 0.14 - hfReach * 0.08 + (f >= 99 && f < 115 ? 0.04 : 0),
    headTilt: shockP * 0.12 + Math.sin(t * 4.5 + 1) * 0.04,
    armL: bArmL,
    armR: bArmR,
    face: {
      eyes: bEyes,
      lookX: laughP > 0.5 ? 0 : -0.78,
      lookY: shockP * -0.1,
      browL: bBrow,
      browR: bBrow,
      mouth: bMouth,
      open: laughP > 0.5 ? 0.9 : 0.4,
      turn: laughP > 0.5 ? -0.15 : -0.65,
    },
  };

  return { human, bear, hfImpact, hfPos: [0, 2.28] };
}

// Flat 2D hand-drawn stickman billboard cards matching the Ricks Clips style & PDF Style Bible:
// - Large PURE WHITE (#ffffff) slightly imperfect hand-drawn circle head (NO nose, NO face shading)
// - Thick dark navy-black outline (#1a1a2e), uneven marker-like weight
// - Simple oval/capsule outfit torso
// - Thin BLACK stick arms & legs, small round BLACK dot hands, NO shoes
// - Supports idle breathing, blinking, arm poses, purple rage head tint + ear steam!

const INK = "#1a1a2e";

function drawImperfectCircle(g, cx, cy, rx, ry, seed = 1, wobble = 3.2) {
  const pts = 40;
  g.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const n =
      Math.sin(a * 2 + seed * 1.7) * wobble +
      Math.cos(a * 3 + seed * 3.1) * wobble * 0.65 +
      Math.sin(a * 5 + seed * 0.9) * wobble * 0.35;
    const x = cx + Math.cos(a) * (rx + n);
    const y = cy + Math.sin(a) * (ry + n * 0.9);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

export function drawStickman(canvas, opts = {}) {
  const {
    role = "engineer",   // "engineer" | "boss" | "rival"
    expr = "deadpan",    // "deadpan" | "smug" | "angry" | "purple_rage" | "shock" | "happy" | "panic"
    blink = false,
    facing = 1,          // 1 right, -1 left
    bob = 0,             // -1..1 scaled to pixels
    sway = 0,            // radians
    armPose = "idle",    // "idle" | "point" | "hips" | "panic" | "hold_wheel" | "shrug"
    walkPhase = 0,       // 0 = standing, >0 active legs
    seed = 1,
    steamPhase = 0,      // >0 draws steam puffs from boss ears
    hatFly = 0,          // 0..1 hat flies off head
    lookDir = 0,         // -1..1 pupil offset
  } = opts;

  const W = canvas.width;
  const H = canvas.height;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, W, H);
  g.save();

  // Base coordinate system: 512 x 768
  const sx = W / 512;
  const sy = H / 768;
  g.scale(sx, sy);

  const cx = 256;
  const footY = 720;
  const bobPx = bob * 24;

  // Pivot softly at feet for idle sway
  g.translate(cx, footY);
  g.rotate(sway * 0.65);
  g.translate(-cx, -footY);

  // Flip horizontally if facing left
  if (facing < 0) {
    g.translate(cx, 0);
    g.scale(-1, 1);
    g.translate(-cx, 0);
  }

  // ---- LEGS (thin BLACK sticks, NO shoes, NO feet detail) ----
  const hipY = 535 + bobPx;
  g.strokeStyle = INK;
  g.lineWidth = 13;
  g.lineCap = "round";
  g.lineJoin = "round";

  const legSwing = walkPhase > 0 ? Math.sin(walkPhase * Math.PI * 2) * 34 : 0;
  // Left leg
  g.beginPath();
  g.moveTo(cx - 32, hipY);
  g.lineTo(cx - 46 - legSwing * 0.7, footY);
  g.stroke();
  // Right leg
  g.beginPath();
  g.moveTo(cx + 32, hipY);
  g.lineTo(cx + 46 + legSwing * 0.7, footY);
  g.stroke();

  // ---- TORSO (simple colored blob / oval created by outfit) ----
  const torsoY = 445 + bobPx;
  const torsoRx = role === "boss" ? 96 : 82;
  const torsoRy = 104;
  drawImperfectCircle(g, cx, torsoY, torsoRx, torsoRy, seed + 5, 2.5);
  if (role === "engineer") {
    g.fillStyle = "#1fa193"; // vibrant teal overalls/shirt
  } else if (role === "boss") {
    g.fillStyle = "#f2be32"; // arrogant golden-yellow vest
  } else {
    g.fillStyle = "#b8362a"; // rival crimson uniform
  }
  g.fill();
  g.lineWidth = 12;
  g.strokeStyle = INK;
  g.stroke();

  // Minimal outfit details (flat, marker-drawn)
  if (role === "engineer") {
    // red bandana / scarf
    g.fillStyle = "#d9362b";
    g.beginPath();
    g.moveTo(cx - 34, 348 + bobPx);
    g.lineTo(cx + 34, 348 + bobPx);
    g.lineTo(cx + 12, 396 + bobPx);
    g.lineTo(cx - 24, 384 + bobPx);
    g.closePath();
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.stroke();
    // simple suspenders
    g.strokeStyle = "#2b4263";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(cx - 34, 362 + bobPx); g.lineTo(cx - 30, 520 + bobPx);
    g.moveTo(cx + 34, 362 + bobPx); g.lineTo(cx + 30, 520 + bobPx);
    g.stroke();
    // brass buttons
    g.fillStyle = "#f4c842";
    g.beginPath(); g.arc(cx - 30, 448 + bobPx, 7, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + 30, 448 + bobPx, 7, 0, Math.PI * 2); g.fill();
  } else if (role === "boss") {
    // crisp white shirt V + dark bowtie + gold pocket chain
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(cx - 36, 342 + bobPx);
    g.lineTo(cx + 36, 342 + bobPx);
    g.lineTo(cx, 445 + bobPx);
    g.closePath();
    g.fill();
    g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    // bowtie
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(cx - 18, 354 + bobPx); g.lineTo(cx + 18, 370 + bobPx);
    g.lineTo(cx + 18, 354 + bobPx); g.lineTo(cx - 18, 370 + bobPx);
    g.closePath(); g.fill();
    // gold pocket chain
    g.strokeStyle = "#d98218";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx - 4, 466 + bobPx);
    g.quadraticCurveTo(cx + 46, 502 + bobPx, cx + 68, 456 + bobPx);
    g.stroke();
    // vest buttons
    g.fillStyle = INK;
    for (const by of [444, 474, 504]) {
      g.beginPath(); g.arc(cx - 2, by + bobPx, 5.5, 0, Math.PI * 2); g.fill();
    }
  } else {
    // rival sleek sash + gold badge
    g.strokeStyle = "#1a1a2e";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(cx - 44, 360 + bobPx); g.lineTo(cx + 46, 512 + bobPx);
    g.stroke();
    g.fillStyle = "#ffe066";
    g.beginPath(); g.arc(cx + 26, 405 + bobPx, 10, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  }

  // ---- ARMS (thin BLACK sticks ending in small round BLACK circle dots) ----
  const shY = 392 + bobPx;
  const drawArm = (pts) => {
    g.strokeStyle = INK;
    g.lineWidth = 12;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    const end = pts[pts.length - 1];
    g.fillStyle = INK;
    g.beginPath();
    g.arc(end[0], end[1], 13, 0, Math.PI * 2);
    g.fill();
  };

  if (armPose === "hips") {
    drawArm([[cx - 72, shY], [cx - 122, shY + 56], [cx - 74, shY + 106]]);
    drawArm([[cx + 72, shY], [cx + 122, shY + 56], [cx + 74, shY + 106]]);
  } else if (armPose === "point") {
    drawArm([[cx - 72, shY], [cx - 118, shY + 62], [cx - 78, shY + 114]]);
    drawArm([[cx + 72, shY], [cx + 146, shY - 8], [cx + 198, shY - 38]]);
  } else if (armPose === "panic") {
    drawArm([[cx - 72, shY], [cx - 134, shY - 46], [cx - 150, shY - 118]]);
    drawArm([[cx + 72, shY], [cx + 134, shY - 46], [cx + 150, shY - 118]]);
  } else if (armPose === "hold_wheel") {
    drawArm([[cx - 72, shY], [cx - 112, shY + 66], [cx - 64, shY + 118]]);
    drawArm([[cx + 72, shY], [cx + 138, shY + 34], [cx + 186, shY + 46]]);
  } else if (armPose === "shrug") {
    drawArm([[cx - 72, shY], [cx - 128, shY + 26], [cx - 160, shY - 24]]);
    drawArm([[cx + 72, shY], [cx + 128, shY + 26], [cx + 160, shY - 24]]);
  } else {
    drawArm([[cx - 72, shY], [cx - 112, shY + 72], [cx - 98, shY + 140]]);
    drawArm([[cx + 72, shY], [cx + 112, shY + 72], [cx + 98, shY + 140]]);
  }

  // ---- HEAD (PURE WHITE #ffffff slightly imperfect circle, NO nose, NO shading!) ----
  const headY = 236 + bobPx;
  const headRx = 114;
  const headRy = 108;

  // Purple rage steam puffs behind/around ears
  if (expr === "purple_rage" || steamPhase > 0) {
    const sp = steamPhase || 0.5;
    for (const side of [-1, 1]) {
      const px = cx + side * (118 + Math.sin(sp * 8) * 14);
      const py = headY - 34 - ((sp * 70) % 45);
      const rad = 28 + Math.sin(sp * 11 + side) * 6;
      g.fillStyle = "#ffffff";
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath(); g.arc(px, py, rad, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(px + side * 24, py - 18, rad * 0.72, 0, Math.PI * 2); g.fill(); g.stroke();
    }
  }

  // Slight hair tufts peeking out at sides (flat brown/gray)
  g.fillStyle = role === "boss" ? "#5a545d" : "#5e3d28";
  g.beginPath();
  g.arc(cx - 96, headY - 12, 22, 0, Math.PI * 2);
  g.arc(cx + 96, headY - 12, 22, 0, Math.PI * 2);
  g.fill();

  drawImperfectCircle(g, cx, headY, headRx, headRy, seed, 3.6);
  g.fillStyle = expr === "purple_rage" ? "#7e3fa8" : "#ffffff"; // PURE WHITE normally, PURPLE on rage!
  g.fill();
  g.lineWidth = 13;
  g.strokeStyle = INK;
  g.stroke();

  // ---- FACE (Minimal black marks ONLY — NO nose, NO blush, NO shading) ----
  const exL = cx - 32 + lookDir * 10;
  const exR = cx + 38 + lookDir * 10;
  const ey = headY - 6;

  g.strokeStyle = INK;
  g.fillStyle = INK;
  g.lineCap = "round";

  if (blink) {
    // Simple curved closed eyes
    g.lineWidth = 9;
    g.beginPath(); g.moveTo(exL - 16, ey); g.quadraticCurveTo(exL, ey + 10, exL + 16, ey); g.stroke();
    g.beginPath(); g.moveTo(exR - 16, ey); g.quadraticCurveTo(exR, ey + 10, exR + 16, ey); g.stroke();
  } else if (expr === "shock" || expr === "panic") {
    // Wide round WHITE eyes + small BLACK DOT pupils
    for (const ex of [exL, exR]) {
      g.fillStyle = "#ffffff";
      g.lineWidth = 7;
      g.beginPath(); g.arc(ex, ey, 21, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK;
      g.beginPath(); g.arc(ex + lookDir * 3, ey, 6, 0, Math.PI * 2); g.fill();
    }
  } else if (expr === "happy") {
    // Joyful upward arcs
    g.lineWidth = 9;
    g.beginPath(); g.arc(exL, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.beginPath(); g.arc(exR, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  } else {
    // Classic deadpan / smug / angry dot + heavy upper lid
    for (const ex of [exL, exR]) {
      g.fillStyle = INK;
      g.beginPath(); g.arc(ex, ey + 4, 8.5, 0, Math.PI * 2); g.fill();
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(ex - 16, ey - 8);
      g.lineTo(ex + 16, ey - 8);
      g.stroke();
    }
  }

  // Eyebrows
  g.strokeStyle = INK;
  g.lineWidth = 10;
  if (expr === "angry" || expr === "purple_rage") {
    g.beginPath(); g.moveTo(exL - 18, ey - 38); g.lineTo(exL + 16, ey - 22); g.stroke();
    g.beginPath(); g.moveTo(exR + 18, ey - 38); g.lineTo(exR - 16, ey - 22); g.stroke();
  } else if (expr === "shock" || expr === "panic") {
    g.beginPath(); g.moveTo(exL - 18, ey - 36); g.quadraticCurveTo(exL, ey - 50, exL + 18, ey - 36); g.stroke();
    g.beginPath(); g.moveTo(exR - 18, ey - 36); g.quadraticCurveTo(exR, ey - 50, exR + 18, ey - 36); g.stroke();
  } else if (expr === "smug") {
    g.beginPath(); g.moveTo(exL - 16, ey - 28); g.lineTo(exL + 16, ey - 28); g.stroke();
    g.beginPath(); g.moveTo(exR - 16, ey - 34); g.lineTo(exR + 18, ey - 26); g.stroke();
  } else {
    g.beginPath(); g.moveTo(exL - 16, ey - 30); g.lineTo(exL + 16, ey - 26); g.stroke();
    g.beginPath(); g.moveTo(exR - 16, ey - 26); g.lineTo(exR + 16, ey - 30); g.stroke();
  }

  // Mouth
  const my = headY + 46;
  g.strokeStyle = INK;
  g.lineWidth = 8;
  if (expr === "shock") {
    g.fillStyle = INK;
    g.beginPath(); g.ellipse(cx + 4, my + 4, 16, 22, 0, 0, Math.PI * 2); g.fill();
  } else if (expr === "panic" || expr === "purple_rage" || expr === "angry") {
    // Gritted teeth rectangle shout
    g.fillStyle = "#ffffff";
    g.beginPath(); g.roundRect(cx - 26, my - 10, 58, 28, 10); g.fill(); g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx - 24, my + 4); g.lineTo(cx + 30, my + 4);
    g.moveTo(cx - 6, my - 10); g.lineTo(cx - 6, my + 18);
    g.moveTo(cx + 12, my - 10); g.lineTo(cx + 12, my + 18);
    g.stroke();
  } else if (expr === "happy") {
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(cx - 28, my - 6);
    g.quadraticCurveTo(cx + 4, my + 32, cx + 32, my - 6);
    g.closePath();
    g.fill(); g.stroke();
  } else if (expr === "smug") {
    g.beginPath();
    g.moveTo(cx - 18, my + 4);
    g.quadraticCurveTo(cx + 12, my + 12, cx + 28, my - 8);
    g.stroke();
  } else {
    // deadpan flat line
    g.beginPath();
    g.moveTo(cx - 22, my);
    g.lineTo(cx + 24, my);
    g.stroke();
  }

  // ---- HATS (instant silhouette identity!) ----
  const hatLift = hatFly * 160;
  const hatRot = hatFly * 0.65;
  g.save();
  g.translate(cx, headY - 92 - hatLift);
  g.rotate(hatRot);

  if (role === "engineer") {
    // Striped blue & white railroad engineer cap
    g.fillStyle = "#2b4d9c";
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(0, -14, 96, 48, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill();
    // white stripes
    g.save();
    g.clip();
    g.fillStyle = "#f7f9fc";
    for (let sx0 = -90; sx0 <= 90; sx0 += 24) {
      g.fillRect(sx0, -70, 9, 80);
    }
    g.restore();
    g.beginPath();
    g.ellipse(0, -14, 96, 48, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.stroke();
    // cap bill
    g.fillStyle = "#1f3775";
    g.beginPath();
    g.roundRect(-92, -20, 184, 24, 12);
    g.fill();
    g.stroke();
  } else if (role === "boss") {
    // Bowler hat
    g.fillStyle = "#28222a";
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(0, -14, 82, 64, 0, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill(); g.stroke();
    g.beginPath();
    g.roundRect(-114, -18, 228, 22, 11);
    g.fill(); g.stroke();
  } else {
    // Rival tall top hat / peaked conductor cap
    g.fillStyle = "#2c1e24";
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.beginPath();
    g.roundRect(-64, -104, 128, 92, 12);
    g.fill(); g.stroke();
    g.fillStyle = "#d9362b";
    g.fillRect(-62, -34, 124, 20);
    g.fillStyle = "#2c1e24";
    g.beginPath();
    g.roundRect(-104, -18, 208, 22, 11);
    g.fill(); g.stroke();
  }
  g.restore();

  g.restore();
}

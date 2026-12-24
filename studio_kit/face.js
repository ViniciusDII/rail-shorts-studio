// SHARED FACE SYSTEM — the exact same drawing code paints the face in the 2D renderer AND into the
// animated face texture of the 3D head. Eyes, lids, brows and mouth are 2D drawings, never geometry,
// so nothing can ever intersect or poke through the head.
//
// Face units: 1 = head radius, origin = head centre, y DOWN.
// state: { eyes: open|half|closed|happy|wide, lookX, lookY, browL, browR (-1..1 raise),
//          mouth: flat|frown|smile|talk|o|grin, open (0..1), turn (-1..1, 2D only) }

export const INK = "#2a1e21";

export function drawFace(ctx, spec, st, cx, cy, sx, sy, opt = {}) {
  const f = spec.face;
  const templeTo = opt.templeTo ?? 0.95;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.translate((st.turn || 0) * 0.14, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const lw = 0.045;
  for (const side of [-1, 1]) eye(ctx, f, st, side, lw);
  if (f.glasses) glasses(ctx, f, lw, templeTo);
  for (const side of [-1, 1]) brow(ctx, f, st, side);
  nose(ctx, f, lw);
  mouth(ctx, f, st, lw);
  ctx.restore();
}

function eye(ctx, f, st, side, lw) {
  const x = side * f.eyeX;
  const y = f.eyeY;
  const mode = st.eyes || "open";
  const wide = mode === "wide";
  const rx = f.eyeRX * (wide ? 1.15 : 1);
  const ry = f.eyeRY * (wide ? 1.22 : 1);
  ctx.strokeStyle = INK;

  if (mode === "closed") {
    ctx.lineWidth = lw * 1.4;
    ctx.beginPath();
    ctx.moveTo(x - rx, y + ry * 0.15);
    ctx.quadraticCurveTo(x, y + ry * 0.8, x + rx, y + ry * 0.15);
    ctx.stroke();
    return;
  }
  if (mode === "happy") {
    ctx.lineWidth = lw * 1.5;
    ctx.beginPath();
    ctx.moveTo(x - rx, y + ry * 0.45);
    ctx.quadraticCurveTo(x, y - ry * 0.95, x + rx, y + ry * 0.45);
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  const lid = mode === "half" ? f.lidHalf : mode === "open" ? f.lidOpen : 0;
  const pr = rx * (wide ? 0.27 : 0.38);
  const px = x + (st.lookX || 0) * rx * 0.45;
  const py = y + (st.lookY || 0) * ry * 0.4 + lid * ry * 0.35;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(px - pr * 0.35, py - pr * 0.38, pr * 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (lid > 0) {
    const ly = y - ry + 2 * ry * lid;
    ctx.fillStyle = f.lidColor;
    ctx.fillRect(x - rx - 0.05, y - ry - 0.05, 2 * rx + 0.1, ly - (y - ry - 0.05));
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 1.5;
    ctx.beginPath();
    ctx.moveTo(x - rx - 0.05, ly);
    ctx.lineTo(x + rx + 0.05, ly);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function glasses(ctx, f, lw, templeTo) {
  const y = f.eyeY;
  ctx.strokeStyle = f.glassesColor || "#3a3640";
  ctx.lineWidth = lw * 1.15;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(side * f.eyeX - 0.215, y - 0.175, 0.43, 0.33, 0.085);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * (f.eyeX + 0.215), y - 0.06);
    ctx.lineTo(side * templeTo, y - 0.09);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-f.eyeX + 0.215, y - 0.04);
  ctx.quadraticCurveTo(0, y - 0.085, f.eyeX - 0.215, y - 0.04);
  ctx.stroke();
}

function brow(ctx, f, st, side) {
  const raise = side < 0 ? st.browL || 0 : st.browR || 0;
  const xi = side * (f.eyeX - 0.13);
  const xo = side * (f.eyeX + 0.14);
  const base = f.browY - raise * 0.09;
  const yi = base + f.browSlope * 0.5 - raise * 0.04;
  const yo = base - f.browSlope * 0.5;
  ctx.strokeStyle = f.browColor;
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  ctx.moveTo(xi, yi);
  ctx.quadraticCurveTo((xi + xo) / 2, Math.min(yi, yo) - 0.035, xo, yo);
  ctx.stroke();
}

function nose(ctx, f, lw) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 0.8;
  if (f.nose === "human") {
    ctx.beginPath();
    ctx.moveTo(0.05, 0.11);
    ctx.quadraticCurveTo(-0.035, 0.2, 0.035, 0.225);
    ctx.stroke();
  } else if (f.nose === "bear") {
    ctx.fillStyle = f.noseColor;
    ctx.beginPath();
    ctx.moveTo(-0.08, 0.1);
    ctx.quadraticCurveTo(0, 0.075, 0.08, 0.1);
    ctx.quadraticCurveTo(0.05, 0.2, 0, 0.215);
    ctx.quadraticCurveTo(-0.05, 0.2, -0.08, 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(-0.025, 0.11, 0.022, 0.012, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0.215);
    ctx.lineTo(0, 0.27);
    ctx.stroke();
  }
}

function mouth(ctx, f, st, lw) {
  const my = f.mouthY;
  const mw = f.mouthW;
  const m = st.mouth || "flat";
  const o = st.open || 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;

  if (m === "flat") {
    ctx.beginPath();
    ctx.moveTo(-mw, my);
    ctx.lineTo(mw, my);
    ctx.stroke();
  } else if (m === "frown") {
    ctx.beginPath();
    ctx.moveTo(-mw, my + 0.035);
    ctx.quadraticCurveTo(0, my - 0.05, mw, my + 0.035);
    ctx.stroke();
  } else if (m === "smile") {
    ctx.beginPath();
    ctx.moveTo(-mw * 1.25, my - 0.03);
    ctx.quadraticCurveTo(0, my + 0.1, mw * 1.25, my - 0.03);
    ctx.stroke();
  } else if (m === "talk" || m === "o") {
    const h = m === "o" ? 0.1 : 0.045 + 0.17 * o;
    const w = m === "o" ? mw * 0.55 : mw * 0.95;
    const c = my + h * 0.25;
    const path = () => {
      ctx.beginPath();
      ctx.ellipse(0, c, w, h * 0.62, 0, 0, Math.PI * 2);
    };
    path();
    ctx.fillStyle = "#7c2433";
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = "#e8737f";
    ctx.beginPath();
    ctx.ellipse(0, c + h * 0.5, w * 0.7, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    path();
    ctx.stroke();
  } else if (m === "grin") {
    const w = mw * 1.6;
    const h = 0.2 + 0.08 * o;
    const top = my - 0.04;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-w, top);
      ctx.lineTo(w, top);
      ctx.quadraticCurveTo(w * 0.9, top + h * 1.15, 0, top + h);
      ctx.quadraticCurveTo(-w * 0.9, top + h * 1.15, -w, top);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = "#7c2433";
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-w, top - 0.01, 2 * w, 0.075);
    ctx.fillStyle = "#e8737f";
    ctx.beginPath();
    ctx.ellipse(0, top + h, w * 0.55, h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    path();
    ctx.stroke();
  }
}

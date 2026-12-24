// SHARED 2D FACE ENGINE (used directly on the 3D head UV texture — ZERO mesh clipping!)
// Upgraded to consume the 10 clean, symmetric cinema presets from ./expressions.js.
// NO asymmetricLid drunk-eye bug!

import { EXPRESSION_NAMES, resolveExpression } from "./expressions.js";

export const INK = "#2a1e21";
export const EXPRESSIONS = EXPRESSION_NAMES;

export function presetToFace(expr = "neutral", opts = {}) {
  return resolveExpression(expr, opts);
}

export function drawFace(ctx, spec, stInput, cx, cy, sx, sy, opt = {}) {
  const st = typeof stInput === "string"
    ? resolveExpression(stInput)
    : stInput.expr
    ? { ...resolveExpression(stInput.expr, stInput) }
    : resolveExpression("neutral", stInput);

  const f = spec.face;
  const templeTo = opt.templeTo ?? 0.95;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.translate((st.turn || 0) * 0.14, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const lw = 0.044;

  // Optional warm blush cheeks under eyes for happy / excited / crying
  if (st.blush > 0.01) {
    drawBlush(ctx, f, st.blush);
  }

  for (const side of [-1, 1]) eye(ctx, f, st, side, lw);
  if (f.glasses) glasses(ctx, f, lw, templeTo);
  for (const side of [-1, 1]) brow(ctx, f, st, side);
  nose(ctx, f, lw);
  mouth(ctx, f, st, lw);
  if (st.sweat) drawSweat(ctx, st.phase || 0, lw);
  if (st.tears) drawTears(ctx, f, st.phase || 0, lw);
  ctx.restore();
}

function drawBlush(ctx, f, alpha) {
  ctx.save();
  ctx.globalAlpha = 0.36 * alpha;
  ctx.fillStyle = "#ff6f80";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * (f.eyeX + 0.13), f.eyeY + 0.21, 0.125, 0.062, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function eye(ctx, f, st, side, lw) {
  const x = side * f.eyeX;
  const y = f.eyeY;
  const mode = st.eyes || "open";
  const wide = mode === "wide" || mode === "wide_shake";
  const sparkle = mode === "sparkle";
  const squint = mode === "squint";
  const rx = f.eyeRX * (wide ? 1.18 : sparkle ? 1.12 : 1.0);
  const ry = f.eyeRY * (wide ? 1.24 : sparkle ? 1.18 : squint ? 0.72 : 1.0);
  ctx.strokeStyle = INK;

  if (mode === "closed") {
    ctx.lineWidth = lw * 1.45;
    ctx.beginPath();
    ctx.moveTo(x - rx * 0.92, y + ry * 0.15);
    ctx.quadraticCurveTo(x, y + ry * 0.72, x + rx * 0.92, y + ry * 0.15);
    ctx.stroke();
    return;
  }
  if (mode === "happy") {
    ctx.lineWidth = lw * 1.6;
    ctx.beginPath();
    ctx.moveTo(x - rx * 0.92, y + ry * 0.42);
    ctx.quadraticCurveTo(x, y - ry * 0.92, x + rx * 0.92, y + ry * 0.42);
    ctx.stroke();
    return;
  }
  if (mode === "crying") {
    // Clean symmetric pinched >< crying eyes + shiny tear pools
    ctx.fillStyle = "#91e6ff";
    ctx.beginPath();
    ctx.ellipse(x, y + ry * 0.42, rx * 0.92, ry * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = lw * 1.55;
    ctx.beginPath();
    if (side < 0) {
      ctx.moveTo(x - rx * 0.80, y - ry * 0.42);
      ctx.lineTo(x + rx * 0.55, y + ry * 0.04);
      ctx.lineTo(x - rx * 0.80, y + ry * 0.50);
    } else {
      ctx.moveTo(x + rx * 0.80, y - ry * 0.42);
      ctx.lineTo(x - rx * 0.55, y + ry * 0.04);
      ctx.lineTo(x + rx * 0.80, y + ry * 0.50);
    }
    ctx.stroke();
    return;
  }

  // White sclera
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  // STRICTLY SYMMETRIC eyelid height on both eyes
  const lid = typeof st.lidOverride === "number"
    ? st.lidOverride
    : mode === "half" ? f.lidHalf
    : mode === "open" ? f.lidOpen
    : squint ? 0.48
    : 0;

  const pScale = st.pupilScale || (mode === "wide_shake" ? 0.21 : wide ? 0.24 : 0.39);
  const pr = rx * pScale;
  const jx = mode === "wide_shake" ? Math.sin((st.phase || 0) * 34) * 0.022 : 0;
  const px = x + (st.lookX || 0) * rx * 0.40 + jx;
  const py = y + (st.lookY || 0) * ry * 0.35 + lid * ry * 0.34;

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();

  // Clean eye glint(s)
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(px - pr * 0.32, py - pr * 0.35, pr * (sparkle ? 0.38 : 0.30), 0, Math.PI * 2);
  ctx.fill();
  if (sparkle) {
    ctx.beginPath();
    ctx.arc(px + pr * 0.32, py + pr * 0.30, pr * 0.20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Symmetric top eyelid + crisp lash line
  if (lid > 0.01) {
    const ly = y - ry + 2 * ry * lid;
    ctx.fillStyle = f.lidColor;
    ctx.fillRect(x - rx - 0.05, y - ry - 0.05, 2 * rx + 0.1, ly - (y - ry - 0.05));
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 1.45;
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
  // Purely SYMMETRIC brow height + tilt!
  // browTilt > 0: inner edges lifted (worried / desperate / crying)
  // browTilt < 0: inner edges lowered (suspicious / smug / focused)
  const lift = (st.browY || 0) * 0.095;
  const tilt = (st.browTilt || 0) * 0.095;
  const xi = side * (f.eyeX - 0.13);
  const xo = side * (f.eyeX + 0.15);
  const base = f.browY - lift;
  const yi = base - tilt * 0.7;
  const yo = base + tilt * 0.7;
  const arch = (st.browY || 0) > 0.3 ? -0.045 : -0.022;

  ctx.strokeStyle = f.browColor;
  ctx.lineWidth = 0.068;
  ctx.beginPath();
  ctx.moveTo(xi, yi);
  ctx.quadraticCurveTo((xi + xo) / 2, (yi + yo) / 2 + arch, xo, yo);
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
  } else {
    ctx.fillStyle = f.noseColor || "#3b2620";
    const nw = f.nose === "deer" ? 0.115 : 0.082;
    ctx.beginPath();
    ctx.moveTo(-nw, 0.085);
    ctx.quadraticCurveTo(0, 0.052, nw, 0.085);
    ctx.quadraticCurveTo(nw * 0.65, 0.195, 0, 0.205);
    ctx.quadraticCurveTo(-nw * 0.65, 0.195, -nw, 0.085);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath();
    ctx.ellipse(-nw * 0.3, 0.095, 0.024, 0.013, 0, 0, Math.PI * 2);
    ctx.fill();
    // Clean short philtrum line (stops above mouth!)
    ctx.beginPath();
    ctx.moveTo(0, 0.205);
    ctx.lineTo(0, 0.258);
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
    ctx.beginPath(); ctx.moveTo(-mw, my); ctx.lineTo(mw, my); ctx.stroke();
  } else if (m === "smirk") {
    // Subtle confident smirk (clean, gentle curve)
    ctx.beginPath();
    ctx.moveTo(-mw * 0.85, my + 0.015);
    ctx.quadraticCurveTo(0.03, my + 0.05, mw * 1.12, my - 0.045);
    ctx.stroke();
  } else if (m === "frown") {
    ctx.beginPath();
    ctx.moveTo(-mw, my + 0.04);
    ctx.quadraticCurveTo(0, my - 0.05, mw, my + 0.04);
    ctx.stroke();
  } else if (m === "wobble_frown") {
    ctx.beginPath();
    ctx.moveTo(-mw * 1.2, my + 0.06);
    ctx.bezierCurveTo(-mw * 0.4, my - 0.065, mw * 0.4, my - 0.065, mw * 1.2, my + 0.06);
    ctx.stroke();
  } else if (m === "smile") {
    ctx.beginPath();
    ctx.moveTo(-mw * 1.28, my - 0.03);
    ctx.quadraticCurveTo(0, my + 0.125, mw * 1.28, my - 0.03);
    ctx.stroke();
  } else if (m === "grit") {
    const w = mw * 1.4, h = 0.12;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.roundRect(-w, my - h * 0.48, w * 2, h, 0.042); ctx.fill(); ctx.stroke();
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath();
    ctx.moveTo(-w, my + 0.01); ctx.lineTo(w, my + 0.01);
    for (const tx of [-w * 0.45, 0, w * 0.45]) {
      ctx.moveTo(tx, my - h * 0.48); ctx.lineTo(tx, my + h * 0.52);
    }
    ctx.stroke();
  } else if (m === "talk" || m === "o" || m === "shout") {
    const h = m === "o" ? (0.10 + 0.08 * o) : m === "shout" ? 0.23 : 0.055 + 0.155 * o;
    const w = m === "o" ? mw * (0.62 + 0.24 * o) : m === "shout" ? mw * 1.32 : mw * 0.96;
    const c = my + h * 0.20;
    const path = () => { ctx.beginPath(); ctx.ellipse(0, c, w, h * 0.60, 0, 0, Math.PI * 2); };
    path(); ctx.fillStyle = "#7c2433"; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = "#e8737f";
    ctx.beginPath(); ctx.ellipse(0, c + h * 0.48, w * 0.68, h * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    path(); ctx.stroke();
  } else if (m === "grin" || m === "laugh") {
    const isLaugh = m === "laugh";
    const w = mw * (isLaugh ? 1.65 : 1.50);
    const h = (isLaugh ? 0.24 : 0.18) + 0.05 * o;
    const top = my - 0.035;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-w, top); ctx.lineTo(w, top);
      ctx.quadraticCurveTo(w * 0.88, top + h * 1.12, 0, top + h);
      ctx.quadraticCurveTo(-w * 0.88, top + h * 1.12, -w, top);
      ctx.closePath();
    };
    path(); ctx.fillStyle = "#7c2433"; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-w, top - 0.01, 2 * w, 0.068);
    ctx.fillStyle = "#e8737f";
    ctx.beginPath(); ctx.ellipse(0, top + h * 0.98, w * 0.56, h * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    path(); ctx.stroke();
  }
}

function drawSweat(ctx, phase, lw) {
  for (let i = 0; i < 2; i++) {
    const p = (phase + i * 0.5) % 1;
    const side = i === 0 ? 1 : -1;
    const x = side * (0.64 - i * 0.04);
    const y = -0.22 + p * 0.42;
    ctx.save();
    ctx.globalAlpha = p < 0.85 ? 1 : (1 - p) / 0.15;
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -0.09);
    ctx.bezierCurveTo(0.06, 0, 0.07, 0.09, 0, 0.10);
    ctx.bezierCurveTo(-0.07, 0.09, -0.06, 0, 0, -0.09);
    ctx.closePath();
    ctx.fillStyle = "#62dbff"; ctx.fill();
    ctx.lineWidth = lw * 0.7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
}

function drawTears(ctx, f, phase, lw) {
  for (const side of [-1, 1]) {
    const x = side * f.eyeX;
    ctx.fillStyle = "rgba(110, 220, 255, 0.88)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.55;
    ctx.beginPath();
    ctx.roundRect(x - 0.052, f.eyeY + 0.06, 0.104, 0.44 + Math.sin(phase * 12) * 0.04, 0.048);
    ctx.fill();
    ctx.stroke();
    const dy = (phase * 0.55) % 0.40;
    ctx.beginPath();
    ctx.arc(x + side * 0.048, f.eyeY + 0.22 + dy, 0.04, 0, Math.PI * 2);
    ctx.fillStyle = "#a6eeff";
    ctx.fill();
    ctx.stroke();
  }
}

// 2D VECTOR PUPPET RENDERER (Adventure-Time-like): layered vector shapes, rubber-hose limbs,
// one soft cel-shadow tone, uniform ink outline. The caller sets the canvas transform so that
// 1 unit = character unit, origin = character root on the ground, y UP (ctx.scale(S, -S)).

import { INK, drawFace } from "./face.js";
import { rubberHose, torsoOutline } from "./cast.js";

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

function smoothClosed(ctx, pts) {
  const n = pts.length;
  ctx.beginPath();
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

function quadSplit(P0, C, P1, t) {
  const A = [P0[0] + (C[0] - P0[0]) * t, P0[1] + (C[1] - P0[1]) * t];
  const B = [C[0] + (P1[0] - C[0]) * t, C[1] + (P1[1] - C[1]) * t];
  const M = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  return { first: [P0, A, M], second: [M, B, P1] };
}

function qPath(ctx, P0, C, P1) {
  ctx.beginPath();
  ctx.moveTo(P0[0], P0[1]);
  ctx.quadraticCurveTo(C[0], C[1], P1[0], P1[1]);
}

// Noodle limb: ink stroke, shadow tone, then a lit core shifted up-left.
function hose(ctx, P0, C, P1, w, col, shade, lw) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  qPath(ctx, P0, C, P1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 2 * lw;
  ctx.stroke();
  ctx.strokeStyle = shade;
  ctx.lineWidth = w;
  ctx.stroke();
  const a = quadSplit(P0, C, P1, 0.94).first;
  const core = quadSplit(a[0], a[1], a[2], 0.06 / 0.94).second;
  ctx.save();
  ctx.translate(-w * 0.12, w * 0.1);
  ctx.lineCap = "butt";
  qPath(ctx, core[0], core[1], core[2]);
  ctx.strokeStyle = col;
  ctx.lineWidth = w * 0.55;
  ctx.stroke();
  ctx.restore();
}

function shadeFill(ctx, pathFn, base, shade, dx = -0.06, dy = 0.05) {
  ctx.save();
  pathFn();
  ctx.clip();
  pathFn();
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.translate(dx, dy);
  pathFn();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.restore();
}

function ink(ctx, pathFn, lw) {
  pathFn();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function blobPath(ctx, cx, cy, rx, ry, zones, n = 240) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    let k = 1;
    for (const z of zones) {
      if (a >= z.a0 && a <= z.a1) {
        const ph = ((a - z.a0) / (z.a1 - z.a0)) * z.n;
        k += z.amp * (1 - Math.abs(2 * (ph % 1) - 1));
      }
    }
    const x = cx + Math.cos(a) * rx * k;
    const y = cy + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function rrect(ctx, cx, cy, w, h, r, fill, lw) {
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawPolo(ctx, spec, lw) {
  const c = spec.colors;
  const p = spec.polo;
  const outline = torsoOutline(spec);
  const tp = () => smoothClosed(ctx, outline);
  ctx.save();
  tp();
  ctx.clip();
  ctx.fillStyle = c.shirtShade;
  ctx.fillRect(-2, -1, 4, 5);
  ctx.save();
  ctx.translate(-0.07, 0.05);
  tp();
  ctx.fillStyle = c.shirt;
  ctx.fill();
  ctx.restore();
  const band = (y0, y1, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(-2, y0, 4, y1 - y0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-2, y0);
    ctx.lineTo(2, y0);
    ctx.moveTo(-2, y1);
    ctx.lineTo(2, y1);
    ctx.stroke();
  };
  band(-1, p.pants[1], c.black);
  band(p.belt[0], p.belt[1], c.belt);
  ctx.fillStyle = c.black;
  ctx.fillRect(-2, p.collarTop, 4, 2);
  ctx.beginPath();
  p.collarV.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = c.black;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, p.placket[0]);
  ctx.lineTo(0, p.placket[1]);
  ctx.stroke();
  for (const k of [0.35, 0.75]) {
    ctx.beginPath();
    ctx.arc(0.035, p.placket[0] + (p.placket[1] - p.placket[0]) * k, 0.018, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  rrect(ctx, p.badge[0], p.badge[1], 0.17, 0.1, 0.02, c.white, lw);
  ctx.fillStyle = INK;
  ctx.fillRect(p.badge[0] - 0.05, p.badge[1] - 0.012, 0.1, 0.024);
  rrect(ctx, 0, p.buckleY, 0.14, 0.1, 0.015, c.gold, lw);
  ctx.restore();
  ink(ctx, tp, lw);
}

function drawHumanHead(ctx, spec, p, lw) {
  const h = spec.head;
  const c = spec.colors;
  const cy = h.cy;
  const R = h.r;
  ctx.save();
  ctx.translate(0, cy);
  ctx.rotate(-(p.headTilt || 0));
  ctx.translate(0, -cy);

  // backwards cap visor (behind the head, sticking out to the left)
  const vp = () => {
    ctx.beginPath();
    ctx.moveTo(-0.42, cy + 0.66);
    ctx.quadraticCurveTo(-1.05, cy + 0.8, -1.44, cy + 0.58);
    ctx.quadraticCurveTo(-1.02, cy + 0.5, -0.48, cy + 0.47);
    ctx.closePath();
  };
  shadeFill(ctx, vp, c.cap, c.capShade);
  ink(ctx, vp, lw);

  // spiky back hair, clipped above the jaw
  ctx.save();
  ctx.beginPath();
  ctx.rect(-3, cy - 0.45, 6, 4);
  ctx.clip();
  const zones = [
    { a0: Math.PI - 0.15, a1: Math.PI + 0.6, n: 3, amp: 0.18 },
    { a0: 2 * Math.PI - 0.6, a1: 2 * Math.PI, n: 3, amp: 0.18 },
  ];
  const hb = () => blobPath(ctx, 0, cy + 0.03, R * 1.07, R * 1.04, zones);
  hb();
  ctx.fillStyle = c.hair;
  ctx.fill();
  ink(ctx, hb, lw);
  ctx.restore();

  const hp = () => {
    ctx.beginPath();
    ctx.ellipse(0, cy, R * h.sx, R * h.sy, 0, 0, Math.PI * 2);
  };
  shadeFill(ctx, hp, c.skin, c.skinShade, -0.06, 0.05);
  ink(ctx, hp, lw);

  drawFace(ctx, spec, p.face, 0, cy, R * h.sx, -R * h.sy, { templeTo: 0.93 });

  // front spiky bangs
  const bp = () => {
    ctx.beginPath();
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + 0.28 - (i / n) * (Math.PI + 0.56);
      const x = Math.cos(a) * R * 1.025 * h.sx;
      const y = cy + Math.sin(a) * R * h.sy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const sp = 7;
    const xr = 0.6;
    for (let i = 0; i <= sp * 2; i++) {
      const x = xr - (i / (sp * 2)) * 2 * xr;
      const base = cy + 0.46 - 0.22 * Math.pow(Math.abs(x) / xr, 3);
      ctx.lineTo(x, i % 2 === 1 ? base - 0.16 : base);
    }
    ctx.closePath();
  };
  bp();
  ctx.fillStyle = c.hair;
  ctx.fill();
  ink(ctx, bp, lw);

  // cap dome
  const dp = () => {
    ctx.beginPath();
    ctx.moveTo(-0.7, cy + 0.33);
    ctx.bezierCurveTo(-0.72, cy + 0.74, -0.38, cy + 0.86, 0, cy + 0.86);
    ctx.bezierCurveTo(0.38, cy + 0.86, 0.72, cy + 0.74, 0.7, cy + 0.33);
    ctx.quadraticCurveTo(0, cy + 0.42, -0.7, cy + 0.33);
    ctx.closePath();
  };
  shadeFill(ctx, dp, c.cap, c.capShade, -0.06, 0.04);
  ink(ctx, dp, lw);
  rrect(ctx, 0.12, cy + 0.62, 0.3, 0.15, 0.03, c.capPatch, lw);
  ctx.restore();
}

function drawBearHead(ctx, spec, p, lw) {
  const h = spec.head;
  const c = spec.colors;
  const cy = h.cy;
  ctx.save();
  ctx.translate(0, cy);
  ctx.rotate(-(p.headTilt || 0));
  ctx.translate(0, -cy);
  const tx = (p.face.turn || 0) * 0.05;
  for (const side of [-1, 1]) {
    const ep = () => {
      ctx.beginPath();
      ctx.arc(side * 0.55 + tx, cy + 0.5, 0.21, 0, Math.PI * 2);
    };
    shadeFill(ctx, ep, c.fur, c.furShade);
    ink(ctx, ep, lw);
    const ip = () => {
      ctx.beginPath();
      ctx.arc(side * 0.53 + tx, cy + 0.49, 0.11, 0, Math.PI * 2);
    };
    ip();
    ctx.fillStyle = c.earInner;
    ctx.fill();
    ink(ctx, ip, lw * 0.8);
  }
  const zones = [
    { a0: Math.PI / 2 - 0.22, a1: Math.PI / 2 + 0.22, n: 2, amp: 0.09 },
    { a0: Math.PI + 0.05, a1: Math.PI + 0.6, n: 3, amp: 0.085 },
    { a0: 2 * Math.PI - 0.6, a1: 2 * Math.PI - 0.05, n: 3, amp: 0.085 },
  ];
  const hp = () => blobPath(ctx, 0, cy, h.r * h.sx, h.r * h.sy, zones);
  shadeFill(ctx, hp, c.fur, c.furShade, -0.07, 0.06);
  ink(ctx, hp, lw);
  drawFace(ctx, spec, p.face, 0, cy, h.r * h.sx, -h.r * h.sy);
  ctx.restore();
}

export function drawChar2D(ctx, spec, p, lw) {
  const c = spec.colors;
  const isBear = spec.kind === "bear";
  const sq = p.squash;
  const sxq = 1 / Math.sqrt(sq);
  const th = -p.lean;
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  const co = p.crouch * 0.18;
  const U = (x, y) => {
    const X = x * sxq;
    const Y = y * sq;
    return [X * cs - Y * sn, X * sn + Y * cs - co];
  };
  const Uinv = (x, y) => {
    const Y0 = y + co;
    const X = x * cs + Y0 * sn;
    const Y = -x * sn + Y0 * cs;
    return [X / sxq, Y / sq];
  };
  const toLocal = (w) => Uinv(w[0] - p.x, w[1] - p.jump);

  ctx.save();
  ctx.translate(0, p.jump);

  // legs (root space; ankles stay planted, knees bow automatically)
  for (const side of [-1, 1]) {
    const hip = U(side * spec.hip[0], spec.hip[1]);
    const ank = [side * spec.ankle[0], spec.ankle[1]];
    const { T, C } = rubberHose(hip, ank, spec.legLen, side, [side, 0]);
    hose(ctx, hip, C, T, 2 * spec.legR, c.black, c.blackShade, lw);
  }
  // feet
  for (const side of [-1, 1]) {
    if (isBear) {
      const fp = () => {
        ctx.beginPath();
        ctx.ellipse(side * 0.29, 0.1, 0.24, 0.12, 0, 0, Math.PI * 2);
      };
      shadeFill(ctx, fp, c.black, c.blackShade);
      ink(ctx, fp, lw);
    } else {
      const cx = side * 0.27;
      const sp = () => {
        ctx.beginPath();
        ctx.moveTo(cx - 0.22, 0.05);
        ctx.quadraticCurveTo(cx - 0.25, 0.28, cx, 0.28);
        ctx.quadraticCurveTo(cx + 0.27, 0.27, cx + 0.25, 0.05);
        ctx.closePath();
      };
      shadeFill(ctx, sp, c.black, c.blackShade);
      ink(ctx, sp, lw);
      rrect(ctx, cx + 0.01, 0.04, 0.5, 0.08, 0.035, c.sole, lw);
    }
  }

  // upper body (lean / squash / crouch)
  ctx.save();
  ctx.translate(0, -co);
  ctx.rotate(th);
  ctx.scale(sxq, sq);

  if (isBear) {
    const tl = () => {
      ctx.beginPath();
      ctx.ellipse(-0.6, 0.8, 0.16, 0.13, 0.4, 0, Math.PI * 2);
    };
    shadeFill(ctx, tl, c.fur, c.furShade);
    ink(ctx, tl, lw);
  }

  drawPolo(ctx, spec, lw);

  if (!isBear) {
    const np = () => {
      ctx.beginPath();
      ctx.rect(-0.11, 2.08, 0.22, 0.26);
    };
    np();
    ctx.fillStyle = c.skinShade;
    ctx.fill();
    ink(ctx, np, lw);
    drawHumanHead(ctx, spec, p, lw);
  } else {
    drawBearHead(ctx, spec, p, lw);
  }

  // arms (sleeve + noodle arm + mitten hand), drawn last so hands read in front
  const skin = isBear ? c.fur : c.skin;
  const skinShade = isBear ? c.furShade : c.skinShade;
  for (const side of [-1, 1]) {
    const S = [side * spec.shoulder[0], spec.shoulder[1]];
    const tgt = toLocal(side < 0 ? p.armL : p.armR);
    const { T, C } = rubberHose(S, tgt, spec.armLen, side, [side, -1]);
    hose(ctx, S, C, T, 2 * spec.armR, skin, skinShade, lw);
    const sl = quadSplit(S, C, T, spec.sleeveT).first;
    hose(ctx, sl[0], sl[1], sl[2], 2 * spec.sleeveR, c.black, c.blackShade, lw);
    const hp = () => {
      ctx.beginPath();
      ctx.arc(T[0], T[1], spec.handR, 0, Math.PI * 2);
    };
    shadeFill(ctx, hp, skin, skinShade, -0.03, 0.025);
    ink(ctx, hp, lw);
  }

  ctx.restore();
  ctx.restore();
}

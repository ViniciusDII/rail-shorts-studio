// 4-second 2D Puppet Style Test using Nano Banana's Adventure Time meadow plate + studio_kit/draw2d.js
import { CAST } from "/studio_kit/cast.js";
import { INK } from "/studio_kit/face.js";
import { drawChar2D } from "/studio_kit/draw2d.js";
import { getChoreo, TOTAL_FRAMES } from "/studio_kit/choreo.js";
import { easeInOutCubic, lerp } from "/studio_kit/ease.js";

const W = 720, H = 1280;
const cv = document.getElementById("cv");
const ctx = cv.getContext("2d");

const bgImg = new Image();
bgImg.src = "/studio_kit/refs/bg_meadow_9x16.jpg";

function drawStarBurst(ctx, x, y, r, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = "#fff176";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

function drawBadge(ctx, text) {
  ctx.save();
  ctx.fillStyle = "rgba(42, 30, 33, 0.82)";
  ctx.beginPath();
  ctx.roundRect(145, 36, 430, 56, 28);
  ctx.fill();
  ctx.strokeStyle = "#fff4cc";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#fff8e1";
  ctx.font = "900 26px 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 360, 65);
  ctx.restore();
}

function renderFrame(f) {
  const { human, bear, hfImpact, hfPos } = getChoreo(f);
  const p = easeInOutCubic(f / (TOTAL_FRAMES - 1));

  // Gentle cinematic camera push-in + subtle drift
  const camZoom = lerp(1.0, 1.07, Math.sin(p * Math.PI));
  const camShiftX = lerp(-14, 14, p);

  ctx.clearRect(0, 0, W, H);

  // 1. Background plate (slower parallax)
  ctx.save();
  ctx.translate(W / 2 + camShiftX * 0.45, H / 2);
  ctx.scale(camZoom * 1.04, camZoom * 1.04);
  ctx.drawImage(bgImg, -W / 2, -H / 2, W, H);
  ctx.restore();

  // 2. Character stage (world units: 1 unit = 148px, ground at y = 1045)
  const S = 148 * camZoom;
  const originX = W / 2 + camShiftX;
  const groundY = 1048 + (camZoom - 1) * 40;

  // Soft Adventure Time ground shadows (shrink dynamically as characters jump!)
  for (const ch of [human, bear]) {
    const shScale = Math.max(0.45, 1 - ch.jump * 0.45);
    ctx.save();
    ctx.fillStyle = "rgba(88, 86, 32, 0.36)";
    ctx.beginPath();
    ctx.ellipse(originX + ch.x * S, groundY + 6, 0.68 * S * shScale, 0.14 * S * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw Human & Bear using shared 2D vector puppet renderer
  const lw = 0.042;
  for (const [spec, pose] of [[CAST.human, human], [CAST.bear, bear]]) {
    ctx.save();
    ctx.translate(originX + pose.x * S, groundY);
    ctx.scale(S, -S);
    drawChar2D(ctx, spec, pose, lw);
    ctx.restore();
  }

  // High-five comic impact star!
  if (hfImpact > 0.01) {
    drawStarBurst(ctx, originX + hfPos[0] * S, groundY - hfPos[1] * S, 62 * hfImpact, Math.min(1, hfImpact));
  }

  drawBadge(ctx, "ESTILO 2D • PUPPET");
}

bgImg.onload = () => {
  window.__RENDER_FRAME__ = renderFrame;
  window.__READY__ = true;
  renderFrame(0);
};

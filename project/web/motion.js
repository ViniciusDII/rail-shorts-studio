// Motion helpers following the Stickman Animation Master Prompt rules.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const smootherstep = (t) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutQuad = (t) => {
  t = clamp(t);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};

// Anticipation -> overshoot -> settle curve
export const backOut = (t, s = 1.70158) => {
  t = clamp(t);
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};

export const anticip = (t) => {
  t = clamp(t);
  if (t < 0.25) return -0.18 * Math.sin((t / 0.25) * Math.PI);
  return backOut((t - 0.25) / 0.75, 1.4);
};

// Continuous idle life so no character is ever frozen > 4 frames
export const idle = (f, seed = 1) => {
  const t = f / 30;
  const p = seed * 1.73;
  return {
    bob: Math.sin(t * 3.1 + p) * 0.032 + Math.sin(t * 6.2 + p * 0.7) * 0.009,
    sway: Math.sin(t * 1.9 + p * 1.3) * 0.045,
    armWave: Math.sin(t * 2.4 + p * 0.9) * 0.14,
  };
};

// Natural deterministic blinks (~every 2.1 - 3.0s, lasting 4 frames)
export const blinkAt = (f, seed = 1) => {
  const period = 62 + ((seed * 17) % 29);
  const phase = (f + seed * 23) % period;
  return phase >= 0 && phase < 4;
};

// Active walk cycle phase (0..1)
export const walk = (f, f0 = 0, speed = 2.4, stride = 1.0) => {
  const t = Math.max(0, (f - f0) / 30);
  const phase = (t * speed) % 1;
  return {
    phase,
    bob: Math.abs(Math.sin(phase * Math.PI * 2)) * 0.075 * stride,
    tilt: Math.sin(phase * Math.PI * 2) * 0.045 * stride,
  };
};

// Camera keyframe interpolation with smootherstep glides + continuous micro-creep
export const camFromKeys = (f, keys) => {
  if (f <= keys[0].f) return { ...keys[0] };
  const last = keys[keys.length - 1];
  if (f >= last.f) return { ...last };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f >= a.f && f <= b.f) {
      const raw = (f - a.f) / Math.max(1, b.f - a.f);
      const t = a.cut ? 0 : smootherstep(raw);
      return {
        pos: [lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t)],
        look: [lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t)],
        fov: lerp(a.fov ?? 48, b.fov ?? 48, t),
        roll: lerp(a.roll ?? 0, b.roll ?? 0, t),
      };
    }
  }
  return { ...last };
};

// 7-frame decaying camera shake for impacts
export const shake = (f, f0, amp = 0.22, dur = 9) => {
  const d = f - f0;
  if (d < 0 || d > dur) return [0, 0, 0];
  const k = Math.pow(1 - d / dur, 1.8) * amp;
  return [
    Math.sin(d * 2.9 + 0.4) * k,
    Math.cos(d * 3.7 + 1.1) * k * 0.8,
    Math.sin(d * 4.3) * k * 0.04,
  ];
};

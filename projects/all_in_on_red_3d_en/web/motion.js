// Deterministic animation & easing utilities (zero wall-clock randomness!)

export function clamp(x, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = clamp(t, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

export function easeInCubic(t) {
  const u = clamp(t, 0, 1);
  return u * u * u;
}

export function easeInOutCubic(t) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOutBack(t, c1 = 1.70158) {
  const u = clamp(t, 0, 1);
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

export function easeOutElastic(t) {
  const u = clamp(t, 0, 1);
  if (u === 0 || u === 1) return u;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * c4) + 1;
}

// Deterministic seeded PRNG (Mulberry32)
export function rng(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth procedural mouth openness synchronized to speech windows
export function mouthForFrame(f, windows) {
  for (const [s, e] of windows) {
    if (f >= s && f <= e) {
      const env = smoothstep(s, s + 2, f) * (1 - smoothstep(e - 2, e, f));
      const beat = 0.5 + 0.5 * Math.sin(f * 1.15) * Math.cos(f * 0.43);
      return env * (0.28 + 0.72 * beat);
    }
  }
  return 0;
}

// Deterministic natural blink curve (returns true during blink)
export function isBlinking(f, period = 72, offset = 0) {
  const k = (f + offset) % period;
  return k >= 0 && k <= 2;
}

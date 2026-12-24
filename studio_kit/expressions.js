// CINEMA EXPRESSION PRESET LIBRARY (10 clean, SYMMETRIC, high-readability presets)
// Root-cause fix: eliminates the old `asymmetricLid` drunk-eye bug and unbalanced brows.
// Every preset keeps both eyes and brows harmonious so characters look expressive & professional.

export const EXPRESSION_NAMES = [
  "neutral",
  "curious",
  "smug",
  "suspicious",
  "shocked",
  "desperate",
  "happy",
  "excited",
  "crying",
  "talking",
];

// Backward-compatible alias for older code
export const EXPRESSIONS = EXPRESSION_NAMES;

/**
 * Pure preset definitions:
 *  - eyes: "half" | "open" | "squint" | "wide" | "wide_shake" | "happy" | "sparkle" | "crying" | "closed"
 *  - lidOverride: null | number (0..0.75) applied SYMMETRICALLY to both eyes
 *  - pupilScale: multiplier on pupil radius
 *  - browY: vertical offset (+ = raised higher, - = lowered)
 *  - browTilt: symmetric tilt (+ = inner edges up / worried, - = inner edges down / determined/focused)
 *  - mouth: "flat" | "smile" | "smirk" | "frown" | "wobble_frown" | "o" | "grit" | "grin" | "laugh" | "talk"
 *  - open: default mouth open amount (0..1)
 *  - blush: 0..1 optional subtle cheek warmth
 *  - sweat: 0 | 1 animated sweat drops
 *  - tears: 0 | 1 animated crying tear streams
 */
export const EXPRESSION_PRESETS = {
  neutral: {
    eyes: "half",
    lidOverride: 0.42,
    pupilScale: 0.40,
    browY: 0.0,
    browTilt: 0.0,
    mouth: "flat",
    open: 0.0,
    blush: 0,
    sweat: 0,
    tears: 0,
  },
  curious: {
    eyes: "open",
    lidOverride: 0.06,
    pupilScale: 0.42,
    browY: 0.65,
    browTilt: 0.16,
    mouth: "o",
    open: 0.35,
    blush: 0,
    sweat: 0,
    tears: 0,
  },
  smug: {
    eyes: "half",
    lidOverride: 0.44,
    pupilScale: 0.38,
    browY: 0.15,
    browTilt: -0.18,
    mouth: "smirk",
    open: 0.0,
    blush: 0,
    sweat: 0,
    tears: 0,
  },
  suspicious: {
    eyes: "squint",
    lidOverride: 0.50,
    pupilScale: 0.36,
    browY: -0.35,
    browTilt: -0.45,
    mouth: "flat",
    open: 0.0,
    blush: 0,
    sweat: 0,
    tears: 0,
  },
  shocked: {
    eyes: "wide",
    lidOverride: 0.0,
    pupilScale: 0.24,
    browY: 1.0,
    browTilt: 0.22,
    mouth: "o",
    open: 0.85,
    blush: 0,
    sweat: 0,
    tears: 0,
  },
  desperate: {
    eyes: "wide_shake",
    lidOverride: 0.0,
    pupilScale: 0.21,
    browY: 0.45,
    browTilt: 0.85,
    mouth: "grit",
    open: 0.45,
    blush: 0,
    sweat: 1,
    tears: 0,
  },
  happy: {
    eyes: "happy",
    lidOverride: 0.0,
    pupilScale: 0.40,
    browY: 0.55,
    browTilt: 0.10,
    mouth: "smile",
    open: 0.65,
    blush: 0.55,
    sweat: 0,
    tears: 0,
  },
  excited: {
    eyes: "sparkle",
    lidOverride: 0.0,
    pupilScale: 0.46,
    browY: 0.90,
    browTilt: 0.15,
    mouth: "laugh",
    open: 0.95,
    blush: 0.70,
    sweat: 0,
    tears: 0,
  },
  crying: {
    eyes: "crying",
    lidOverride: 0.0,
    pupilScale: 0.35,
    browY: 0.30,
    browTilt: 0.90,
    mouth: "wobble_frown",
    open: 0.25,
    blush: 0.35,
    sweat: 0,
    tears: 1,
  },
  talking: {
    eyes: "open",
    lidOverride: 0.12,
    pupilScale: 0.40,
    browY: 0.35,
    browTilt: 0.05,
    mouth: "talk",
    open: 0.60,
    blush: 0,
    sweat: 0,
    tears: 0,
  },
};

export function resolveExpression(expr = "neutral", opts = {}) {
  // Support old alias "surprised" -> "shocked" cleanly
  const key = expr === "surprised" ? "shocked" : expr;
  const preset = EXPRESSION_PRESETS[key] || EXPRESSION_PRESETS.neutral;
  const {
    blink = false,
    mouthOpen,
    lookX = 0,
    lookY = 0,
    phase = 0,
    turn = 0,
  } = opts;

  const hasTalk = typeof mouthOpen === "number" && mouthOpen > 0.14;
  let mouth = preset.mouth;
  let open = typeof mouthOpen === "number" ? mouthOpen : preset.open;

  // Allow natural lip-sync without breaking expressive shapes like happy/excited/crying/desperate
  if (hasTalk && (key === "neutral" || key === "curious" || key === "smug" || key === "suspicious" || key === "talking")) {
    mouth = "talk";
  } else if (key === "happy" && open > 0.35) {
    mouth = "grin";
  } else if (key === "desperate" && hasTalk && open > 0.65) {
    mouth = "shout";
  } else if (key === "shocked" && hasTalk && open < 0.55) {
    mouth = "o";
  }

  let eyes = preset.eyes;
  if (blink && eyes !== "happy" && eyes !== "crying") {
    eyes = "closed";
  }

  return {
    expr: key,
    eyes,
    lidOverride: preset.lidOverride,
    pupilScale: preset.pupilScale,
    browY: preset.browY,
    browTilt: preset.browTilt,
    mouth,
    open,
    blush: preset.blush,
    sweat: preset.sweat,
    tears: preset.tears,
    lookX,
    lookY,
    phase,
    turn,
  };
}

// CHARACTER SPECS — single source of truth shared by the 2D and the 3D renderers.
// Units: character-local, y up, origin between the feet. 1 unit ~ 1/3.5 of the human's height.

export const CAST = {
  human: {
    id: "human",
    kind: "human",
    colors: {
      skin: "#f8c79f", skinShade: "#e2a47a",
      hair: "#1f1c23",
      cap: "#2b2830", capShade: "#1b191f", capPatch: "#efe7d3",
      shirt: "#f68a2a", shirtShade: "#d96f17",
      black: "#28252d", blackShade: "#18161b", belt: "#1e1c22",
      white: "#fbf8f0", gold: "#e8b53a", sole: "#f4f1e8",
    },
    torsoProfile: [[0, 1.12], [0.47, 1.13], [0.48, 1.5], [0.46, 1.86], [0.4, 2.06], [0.22, 2.16], [0, 2.18]],
    flatten: 0.74,
    polo: {
      pants: [1.12, 1.15], belt: [1.15, 1.27], buckleY: 1.21, collarTop: 2.12,
      collarV: [[-0.31, 2.21], [-0.03, 1.95], [0, 1.99], [0.03, 1.95], [0.31, 2.21]],
      placket: [1.99, 1.74], badge: [0.25, 1.8],
    },
    shoulder: [0.4, 2.02], armLen: 1.05, armR: 0.085, sleeveR: 0.15, sleeveT: 0.27, handR: 0.12,
    hip: [0.21, 1.22], ankle: [0.24, 0.26], legLen: 1.0, legR: 0.15,
    head: { cy: 2.8, r: 0.66, sx: 1.0, sy: 0.97, sz: 0.98 },
    face: {
      eyeX: 0.3, eyeY: -0.02, eyeRX: 0.165, eyeRY: 0.15, lidHalf: 0.5, lidOpen: 0.1,
      lidColor: "#f8c79f", browY: -0.31, browSlope: 0.0, browColor: "#1f1c23",
      glasses: true, glassesColor: "#3a3640", nose: "human", mouthY: 0.43, mouthW: 0.13,
    },
  },

  bear: {
    id: "bear",
    kind: "bear",
    colors: {
      fur: "#c98a52", furShade: "#a76a37", earInner: "#9a5e33", nose: "#3b2620",
      shirt: "#f68a2a", shirtShade: "#d96f17",
      black: "#28252d", blackShade: "#18161b", belt: "#1e1c22",
      white: "#fbf8f0", gold: "#e8b53a",
    },
    torsoProfile: [[0, 0.48], [0.6, 0.5], [0.66, 0.82], [0.64, 1.1], [0.55, 1.36], [0.34, 1.54], [0, 1.6]],
    flatten: 0.84,
    polo: {
      pants: [0.48, 0.56], belt: [0.56, 0.68], buckleY: 0.62, collarTop: 1.5,
      collarV: [[-0.33, 1.62], [-0.03, 1.38], [0, 1.42], [0.03, 1.38], [0.33, 1.62]],
      placket: [1.42, 1.2], badge: [0.32, 1.16],
    },
    shoulder: [0.52, 1.38], armLen: 0.8, armR: 0.105, sleeveR: 0.17, sleeveT: 0.3, handR: 0.14,
    hip: [0.25, 0.62], ankle: [0.27, 0.2], legLen: 0.46, legR: 0.17,
    head: { cy: 2.16, r: 0.7, sx: 1.12, sy: 0.94, sz: 1.0 },
    face: {
      eyeX: 0.33, eyeY: -0.06, eyeRX: 0.17, eyeRY: 0.14, lidHalf: 0.52, lidOpen: 0.12,
      lidColor: "#c98a52", browY: -0.27, browSlope: 0.1, browColor: "#4a2e1c",
      glasses: false, nose: "bear", noseColor: "#3b2620", mouthY: 0.36, mouthW: 0.12,
    },
  },
};

// Closed 2D outline of the torso, mirrored from the lathe profile (same source as the 3D mesh).
export function torsoOutline(spec) {
  const pr = spec.torsoProfile;
  const right = pr.map(([r, y]) => [r, y]);
  const left = pr.slice(1, -1).reverse().map(([r, y]) => [-r, y]);
  return [...right, ...left];
}

// RUBBER-HOSE LIMB SOLVER (Adventure-Time style noodle limbs).
// A limb is ONE smooth quadratic curve from root S to tip T: it can never crack, intersect itself
// or show a broken joint. If the target is closer than the limb length the curve bows out
// (elbow/knee), if it is farther the limb straightens and the tip is clamped.
export function rubberHose(S, T, L, side, pref = [side, -1]) {
  let dx = T[0] - S[0];
  let dy = T[1] - S[1];
  let d = Math.hypot(dx, dy) || 1e-4;
  let Tx = T[0];
  let Ty = T[1];
  const maxD = L * 0.985;
  if (d > maxD) {
    Tx = S[0] + (dx / d) * maxD;
    Ty = S[1] + (dy / d) * maxD;
    dx = Tx - S[0];
    dy = Ty - S[1];
    d = maxD;
  }
  const bow = 0.5 * Math.sqrt(Math.max(0, L * L - d * d)) * 0.95;
  let px = -dy / d;
  let py = dx / d;
  if (px * pref[0] + py * pref[1] < 0) {
    px = -px;
    py = -py;
  }
  return { T: [Tx, Ty], C: [(S[0] + Tx) / 2 + px * bow, (S[1] + Ty) / 2 + py * bow] };
}

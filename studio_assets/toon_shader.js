// Shared 2D Toon Shader & Inverted-Hull Ink Outline helpers for The Curious Clube.
// Reusable across all 3D characters, props, and environments!
import * as THREE from "/lib/three.module.js";

export const INK_HEX = 0x161114;

let cachedGrad = null;
export function makeToonGradient() {
  if (cachedGrad) return cachedGrad;
  // Bright, crisp 3-band toon ramp (no muddy dark shadows!)
  const data = new Uint8Array([
    148, 148, 148, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGrad = tex;
  return tex;
}

const outlineMatCache = new Map();
export function getOutlineMat(color = INK_HEX) {
  if (!outlineMatCache.has(color)) {
    outlineMatCache.set(
      color,
      new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
    );
  }
  return outlineMatCache.get(color);
}

export function toonMat(opts = {}) {
  return new THREE.MeshToonMaterial({ gradientMap: makeToonGradient(), ...opts });
}

// Adds a crisp uniform inverted-hull black ink outline around any 3D mesh
export function addInkOutline(mesh, scale = 1.055, color = INK_HEX) {
  const hull = new THREE.Mesh(mesh.geometry, getOutlineMat(color));
  if (typeof scale === "number") {
    hull.scale.setScalar(scale);
  } else {
    hull.scale.set(scale[0], scale[1], scale[2]);
  }
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  return mesh;
}

// Adds crisp ink crease lines for architectural/hard-surface 3D props
export function addCreaseLines(mesh, thresh = 34, color = INK_HEX) {
  const eg = new THREE.EdgesGeometry(mesh.geometry, thresh);
  const lines = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color }));
  mesh.add(lines);
  return mesh;
}

// Builds a bright 3D comic exclamation mark or golden burst star
export function makeAlertMarker(kind = "exclaim") {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: kind === "exclaim" ? 0xffe44a : 0xffdf38 });
  if (kind === "exclaim") {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), mat);
    bar.position.y = 0.16;
    addInkOutline(bar, 1.24);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), mat);
    dot.position.y = -0.07;
    addInkOutline(dot, 1.24);
    g.add(bar, dot);
  } else {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
    addInkOutline(star, 1.2);
    g.add(star);
  }
  g.visible = false;
  return g;
}

// Creates a reusable 3D teardrop sweat drop (animated on temples in tense shots!)
export function makeSweatDrop() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x56d9ff });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), mat);
  body.scale.set(0.85, 1.25, 0.65);
  addInkOutline(body, 1.22);
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  glint.position.set(-0.016, 0.018, 0.032);
  g.add(body, glint);
  g.visible = false;
  return g;
}

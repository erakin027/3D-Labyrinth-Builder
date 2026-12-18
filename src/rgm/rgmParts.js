/*
 * rgm/rgmParts.js  [A3.2 Task 3 - Person 3]
 * Small helpers that create SceneNodes with a unit mesh (cube / sphere / cylinder), a material and a texture.
 * Mesh nodes are always LEAVES (they carry the non-uniform scale), so the transforms of their parents stay rigid.
 */
var RGM_MAT = {
  wood:   { Ka: 0.35, Kd: 0.85, Ks: 0.15, shininess: 16 },
  metal:  { Ka: 0.25, Kd: 0.45, Ks: 0.90, shininess: 96 },
  plastic:{ Ka: 0.30, Kd: 0.75, Ks: 0.55, shininess: 48 },
  rubber: { Ka: 0.30, Kd: 0.80, Ks: 0.10, shininess: 8 }
};
var RGM_TEX = {
  wood:    { mode: 2, uvMode: 3, cells: 8 },   // planar mapping for planks / boxes
  woodSph: { mode: 2, uvMode: 1, cells: 8 },
  woodCyl: { mode: 2, uvMode: 2, cells: 8 },
  checkS:  { mode: 1, uvMode: 1, cells: 6 },
  checkC:  { mode: 1, uvMode: 3, cells: 3 }
};
function rgmMesh(kind) { return kind === "sphere" ? getSphere() : kind === "cyl" ? getCylinder() : getCube(); }

// part(parent, name, kind, pos, scale, color, material, tex, quat)
function part(parent, name, kind, pos, scale, color, material, tex, q) {
  var n = new SceneNode(name, { mesh: rgmMesh(kind), pos: pos, scale: scale, tint: color, material: material || RGM_MAT.wood, tex: tex || null, quat: q });
  return parent.add(n);
}
function group(parent, name, pos, q) { return parent.add(new SceneNode(name, { pos: pos, quat: q })); }
function qz(a) { return quat.fromAxisAngle([0, 0, 1], a); }
function qx(a) { return quat.fromAxisAngle([1, 0, 0], a); }
function qy(a) { return quat.fromAxisAngle([0, 1, 0], a); }

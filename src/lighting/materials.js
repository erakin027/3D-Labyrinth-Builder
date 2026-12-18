/*
 * lighting/materials.js  [A3.1 Task 2 - Person 2]
 * Optical properties (Ka, Kd, Ks, shininess), presets, and per-object vs all-objects resolution.
 */
var MATERIAL_PARAMS = [   // slider metadata: key, label, min, max, step
  { key: "Ka", label: "Ambient Ka", min: 0, max: 1, step: 0.01 },
  { key: "Kd", label: "Diffuse Kd", min: 0, max: 1, step: 0.01 },
  { key: "Ks", label: "Specular Ks", min: 0, max: 1, step: 0.01 },
  { key: "shininess", label: "Shininess n", min: 1, max: 256, step: 1 }
];
var MATERIAL_PRESETS = {
  matte:   { Ka: 0.30, Kd: 0.90, Ks: 0.04, shininess: 8 },
  plastic: { Ka: 0.25, Kd: 0.70, Ks: 0.60, shininess: 48 },
  metal:   { Ka: 0.20, Kd: 0.35, Ks: 0.95, shininess: 128 },
  mirror:  { Ka: 0.10, Kd: 0.15, Ks: 1.00, shininess: 256 }
};
var MAZE_MATERIAL = { Ka: 0.35, Kd: 0.85, Ks: 0.45, shininess: 40 };   // floor + walls (glossy enough to show the light pool)
var PLAYER_MATERIAL = { Ka: 0.30, Kd: 0.80, Ks: 0.30, shininess: 24 };

function defaultMaterial() { return { Ka: 0.30, Kd: 0.80, Ks: 0.50, shininess: 32 }; }

// Material used to draw obstacle o.
function getMaterial(state, o) {
  var m = state.material;
  return (m.perObject && o && m.byId[o.id]) ? m.byId[o.id] : m.global;
}

// Material the sliders currently edit: the selected obstacle's own copy in per-object mode, else the global one.
function editTargetMaterial(state) {
  var m = state.material;
  if (!m.perObject) return m.global;
  var s = state.selected;
  if (!s || s.kind !== "obstacle") return null;
  if (!m.byId[s.id]) m.byId[s.id] = Object.assign({}, m.global);
  return m.byId[s.id];
}

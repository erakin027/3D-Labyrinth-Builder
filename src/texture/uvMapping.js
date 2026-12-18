/*
 * texture/uvMapping.js  [A3.1 Task 3 - Person 3]
 * JavaScript reference implementation of the two mappings (identical formulas to textureGlsl.js). Used for the
 * labels below and handy for unit-testing the shader. p = object-local position, mesh centred at the origin.
 */
function sphericalUV(p) {
  var r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) || 1e-5;
  return [Math.atan2(p[2], p[0]) / (2 * Math.PI) + 0.5, Math.acos(Math.max(-1, Math.min(1, p[1] / r))) / Math.PI];
}
function cylindricalUV(p) {
  return [Math.atan2(p[2], p[0]) / (2 * Math.PI) + 0.5, p[1] + 0.5];
}

// The five states T cycles through. mode: 0 none, 1 checker, 2 wood; uvMode: 1 spherical, 2 cylindrical.
var TEXTURE_STATES = [
  { label: "No texture", mode: 0, uvMode: 1 },
  { label: "Checker - spherical", mode: 1, uvMode: 1 },
  { label: "Checker - cylindrical", mode: 1, uvMode: 2 },
  { label: "Wood - cylindrical", mode: 2, uvMode: 2 },
  { label: "Wood - spherical", mode: 2, uvMode: 1 }
];
var CHECKER_DENSITIES = [4, 8, 16];

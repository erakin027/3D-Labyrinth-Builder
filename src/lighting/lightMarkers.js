/*
 * lighting/lightMarkers.js  [A3.1 Task 2 - Person 2]
 * Draws every light in the scene (assignment: "light sources must be drawn"): a small bright sphere in the light's
 * colour (dark grey when switched off) and, for spotlights, a cone gizmo pointing along the light direction.
 * Drawn with the unlit program. J shows/hides all markers.
 */
function _basisZ(zaxis) {   // column-major rotation matrix whose local +Z is zaxis
  var up = Math.abs(zaxis[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  var x = vec3.normalize(vec3.cross(up, zaxis)), y = vec3.cross(zaxis, x);
  var m = mat4.identity();
  m[0] = x[0]; m[1] = x[1]; m[2] = x[2]; m[4] = y[0]; m[5] = y[1]; m[6] = y[2]; m[8] = zaxis[0]; m[9] = zaxis[1]; m[10] = zaxis[2];
  return m;
}

function drawLightMarkers(state, vp) {
  if (!state.showLightMarkers) return;
  state.lights.forEach(function (l) {
    var col = l.on ? l.color : [0.25, 0.25, 0.25];
    if (l.type === 2) return;   // directional lights have no position
    var m = mat4.multiply(mat4.translation(l.pos[0], l.pos[1], l.pos[2]), mat4.scaling(0.24, 0.24, 0.24));
    drawMesh(getSphere(), m, vp, col, 0);
    if (l.type === 1) {   // cone gizmo: apex (local -Z) points along the light direction
      var z = vec3.scale(l.dir, -1), R = _basisZ(z);
      var g = mat4.multiply(mat4.translation(l.pos[0] + l.dir[0] * 0.4, l.pos[1] + l.dir[1] * 0.4, l.pos[2] + l.dir[2] * 0.4),
              mat4.multiply(R, mat4.scaling(0.3, 0.3, 0.6)));
      drawMesh(getCone(), g, vp, col, 0);
    }
  });
}

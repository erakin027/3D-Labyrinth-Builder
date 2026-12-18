/*
 * trackball.js  [Set 2]
 * Virtual trackball (Bell's sphere + hyperbola). The mouse position is mapped to a point p on
 * a virtual ball; two successive points give a rotation axis (cross product) and angle
 * (arccos of the dot product), which becomes a quaternion. The axis is computed in camera space
 * and converted to WORLD space with the transpose of the view matrix's rotation part, so the
 * returned delta quaternion can be applied directly to world-space orientations.
 */

var _TB = { w: 1, h: 1, p: [0, 0, 1], k: 1.5 };   // k = sensitivity

function _ballPoint(x, y) {
  var nx = (2 * x - _TB.w) / _TB.w, ny = (_TB.h - 2 * y) / _TB.h;   // pixel -> [-1,1], y up
  var d2 = nx * nx + ny * ny;
  var z = d2 <= 0.5 ? Math.sqrt(1 - d2) : 1 / (2 * Math.sqrt(d2));   // sphere inside, hyperbola outside
  return vec3.normalize([nx, ny, z]);
}

// Start a drag at pixel (x,y) in a canvas of size w x h.
function trackballBegin(x, y, w, h) {
  _TB.w = w; _TB.h = h;
  _TB.p = _ballPoint(x, y);
}

// Returns the incremental world-space rotation [x,y,z,w] since the previous call.
function trackballDrag(x, y, view) {
  var p0 = _TB.p, p1 = _ballPoint(x, y);
  _TB.p = p1;
  var axis = vec3.cross(p0, p1), len = vec3.length(axis);
  if (len < 1e-6) return [0, 0, 0, 1];
  var angle = _TB.k * Math.acos(Math.max(-1, Math.min(1, vec3.dot(p0, p1))));
  axis = [axis[0] / len, axis[1] / len, axis[2] / len];
  // camera space -> world space: R_view^T * axis (view is column-major)
  var aw = [view[0] * axis[0] + view[1] * axis[1] + view[2] * axis[2],
            view[4] * axis[0] + view[5] * axis[1] + view[6] * axis[2],
            view[8] * axis[0] + view[9] * axis[1] + view[10] * axis[2]];
  return quat.fromAxisAngle(aw, angle);
}

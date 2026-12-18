/*
 * anim/collision.js  [A3.2 Task 2 - Person 2 (animation + collisions)]
 * Collision tests used by the machine. Tests against a box are done in the box's LOCAL space: the node's world matrix is
 * inverted, so a rotated + scaled domino / plank / bucket becomes an axis-aligned box and the test is trivial.
 * A mesh node's local unit cube spans [-0.5, 0.5]^3 and its scale (node.localScale) gives the real box size.
 */
function sphereSphere(c1, r1, c2, r2) {
  var d = vec3.sub(c2, c1), l = vec3.length(d);
  return { hit: l < r1 + r2, dist: l, n: l > 1e-9 ? vec3.scale(d, 1 / l) : [1, 0, 0] };
}
// World point -> coordinates inside the node's own box (box size = node.localScale, centred at the origin).
function toBoxSpace(node, p) {
  var inv = mat4.invert(node.world), q = mat4.transformPoint(inv, p), s = node.localScale;
  return [q[0] * s[0], q[1] * s[1], q[2] * s[2]];
}
function pointInOBB(node, p, pad) {
  pad = pad || 0; var q = toBoxSpace(node, p), s = node.localScale;
  return Math.abs(q[0]) <= s[0] / 2 + pad && Math.abs(q[1]) <= s[1] / 2 + pad && Math.abs(q[2]) <= s[2] / 2 + pad;
}
function sphereOBB(node, c, r) {
  var q = toBoxSpace(node, c), s = node.localScale, cl = [0, 0, 0];
  for (var i = 0; i < 3; i++) cl[i] = Math.max(-s[i] / 2, Math.min(s[i] / 2, q[i]));
  var d = Math.hypot(q[0] - cl[0], q[1] - cl[1], q[2] - cl[2]);
  return { hit: d <= r, dist: d, local: q, closest: cl };
}

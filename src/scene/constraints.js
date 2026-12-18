/*
 * scene/constraints.js  [A3.2 Task 1 - Person 3]
 * Dependencies between nodes that are NOT parent/child relations. A constraint is a function fn(node, dt) stored in
 * node.constraints; updateSceneGraph runs all constraints (tree order) before it rebuilds the world matrices.
 */
// driven.rotation(about axis) = ratio * driver.rotation   (gear train: ratio = -rDriver/rDriven for meshing gears)
function gearConstraint(driven, driver, ratio, axis) {
  driven.constraints.push(function () {
    driven.localQuat = quat.fromAxisAngle(axis, ratio * driver.userData.angle);
    driven.userData.angle = ratio * driver.userData.angle;
  });
}
// node keeps pointing at targetFn() (a world position); it stores the aim direction in node.userData.aim (smoothed).
function lookAtConstraint(node, targetFn, smooth) {
  node.userData.aim = node.userData.aim || [0, -1, 0];
  node.constraints.push(function (n, dt) {
    var t = targetFn(); if (!t) return;
    var wp = n.worldPos(), want = vec3.normalize(vec3.sub(t, wp));
    var k = 1 - Math.exp(-(smooth || 6) * Math.max(dt, 1e-3));
    n.userData.aim = vec3.normalize(vec3.lerp(n.userData.aim, want, k));
  });
}
// node copies position / orientation from a function (used to mirror the A2 player and obstacles into the graph)
function followConstraint(node, fn) {
  node.constraints.push(function () { var s = fn(); if (s.pos) node.localPos = s.pos; if (s.quat) node.localQuat = s.quat; });
}
// rolling ball: spin node rotates by distance/radius about (up x direction)
function rollSpin(spinNode, disp, radius) {
  var l = Math.hypot(disp[0], disp[1], disp[2]); if (l < 1e-9) return;
  var dir = [disp[0] / l, disp[1] / l, disp[2] / l];
  var axis = vec3.cross([0, 1, 0], dir), al = vec3.length(axis);
  if (al < 1e-6) return;
  axis = [axis[0] / al, axis[1] / al, axis[2] / al];
  spinNode.localQuat = quat.normalize(quat.multiply(quat.fromAxisAngle(axis, l / radius * 1.0), spinNode.localQuat));
}

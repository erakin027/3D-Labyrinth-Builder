/*
 * anim/physics.js  [A3.2 Task 2 - Person 2]
 * Small deterministic physics helpers (analytic, fixed time step 1/120 s, no random numbers). Gravity RGM_G = 9.8.
 *  - rolling ball on an incline:   a = (5/7) g sin(theta)  (solid sphere rolling without slipping)
 *  - rolling friction on a floor:  v decreases by mu*dt
 *  - free fall with horizontal velocity: vy -= g dt, p += v dt   (a parabola)
 *  - domino as an inverted rod pivoting on its front-bottom edge: phi'' = (3 g / (2 h)) sin(phi)
 *  - sphere-sphere head-on impulse with restitution e
 */
var PHYS_DT = 1 / 120;
function rollAlong(node, disp) {      // moves a ball node and spins its Spin child (D1)
  node.localPos[0] += disp[0]; node.localPos[1] += disp[1]; node.localPos[2] += disp[2];
  rollSpin(node.userData.spin, disp, node.userData.r);
}
function applyFriction(v, mu, dt) { return v > 0 ? Math.max(0, v - mu * dt) : Math.min(0, v + mu * dt); }
function impulse1D(m1, v1, m2, v2, e) {   // head-on collision along the line of centres
  var vr = v1 - v2;
  return [v1 - (1 + e) * m2 / (m1 + m2) * vr, v2 + (1 + e) * m1 / (m1 + m2) * vr];
}
function setActive(state, node) { state.rgm.activeNode = node; }
function setBallCam(state, ball) { state.rgm.camBall = ball; }
function rgmLog(state, msg) { state.rgm.log.push((state.rgm.simT || 0).toFixed(2) + "  " + msg); if (state.rgm.log.length > 40) state.rgm.log.shift(); }

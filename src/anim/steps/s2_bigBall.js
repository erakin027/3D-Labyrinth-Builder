/*
 * anim/steps/s2_bigBall.js  [A3.2 - Person 2]   STEP 2: the big ball rolls along the floor and topples Domino_1.
 * animate : rolling with floor friction (0.35 m/s^2), spin follows distance.
 * detect  : sphere-OBB, BigBall vs Domino_1_Mesh (tested in the domino's local space).
 * react   : Domino_1 gets its starting angular velocity from the impact speed; the ball loses most of its speed.   -> S3
 */
function makeS2(c) {
  var big = c.nodes.BigBall_T, d1 = c.nodes.Domino_1_Mesh, h1 = c.nodes.Domino_1_Hinge;
  return makeStep("S2", "big ball rolls into the first domino", {
    begin: function (c) { setActive(c.state, big); setBallCam(c.state, big); },
    animate: function (c, dt) {
      var d = big.userData; d.vx = applyFriction(d.vx, 0.35, dt); rollAlong(big, [d.vx * dt, 0, 0]);
      if (Math.abs(d.vx) > 0.01) d.vel = [Math.sign(d.vx), 0, 0];
    },
    detect: function (c) { return sphereOBB(d1, big.worldPos(), C0().bigR).hit; },
    react: function (c) {
      var v = big.userData.vx;
      h1.userData.state = "falling"; h1.userData.phi = 0.03; h1.userData.omega = 0.45 * v;
      big.userData.vx = v * 0.2;
      startStep(c, 2);
    }
  });
}
function C0() { return RGM; }

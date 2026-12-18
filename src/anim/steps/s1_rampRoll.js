/*
 * anim/steps/s1_rampRoll.js  [A3.2 - Person 2]   STEP 1: silver marble rolls down the ramp and hits the big ball.
 * animate : translation constrained to the incline, v += (5/7) g sin(theta) dt, spin follows distance (D1); on the floor rolling friction.
 * detect  : sphere-sphere, Marble vs BigBall.
 * react   : 1-D impulse with restitution e = 0.5 (marble mass 1, big ball mass 3): marble bounces back slowly, big ball is sent along +x.  -> S2
 */
function makeS1(c) {
  var C = RGM, A = C.rampA, B = C.rampB, th = Math.atan2(A[1] - B[1], B[0] - A[0]), Lr = Math.hypot(B[0] - A[0], A[1] - B[1]);
  var dir = [Math.cos(th), -Math.sin(th), 0], n = [Math.sin(th), Math.cos(th), 0];
  var m = c.nodes.Marble_T, big = c.nodes.BigBall_T;
  return makeStep("S1", "marble rolls down the ramp", {
    begin: function (c) {
      var d = m.userData; d.s = 0.25; d.v = 0; d.onRamp = true;
      m.localPos = [A[0] + dir[0] * d.s + n[0] * C.marbleR, A[1] + dir[1] * d.s + n[1] * C.marbleR, A[2]];
      setActive(c.state, m); setBallCam(c.state, m);
    },
    animate: function (c, dt) {
      var d = m.userData;
      if (d.onRamp) {
        d.v += 5 / 7 * RGM_G * Math.sin(th) * dt;
        var ds = d.v * dt, before = m.localPos.slice();
        d.s += ds;
        if (d.s >= Lr) {      // leaves the ramp: continues on the floor with the same speed
          d.onRamp = false; m.localPos = [B[0] + dir[0] * 0.0 + 0.15, C.marbleR, A[2]]; d.vx = d.v * Math.cos(th); d.vel = [1, 0, 0];
        } else {
          m.localPos = [A[0] + dir[0] * d.s + n[0] * C.marbleR, A[1] + dir[1] * d.s + n[1] * C.marbleR, A[2]];
          rollSpin(d.spin, [m.localPos[0] - before[0], m.localPos[1] - before[1], 0], C.marbleR);
          d.vel = [dir[0], dir[1], 0];
        }
      } else {
        d.vx = applyFriction(d.vx, 0.3, dt); rollAlong(m, [d.vx * dt, 0, 0]); if (Math.abs(d.vx) > 0.01) d.vel = [Math.sign(d.vx), 0, 0];
      }
    },
    detect: function (c) { return !m.userData.onRamp && sphereSphere(m.worldPos(), C.marbleR, big.worldPos(), C.bigR).hit; },
    react: function (c) {
      var r = impulse1D(m.userData.mass, m.userData.vx, big.userData.mass, 0, 0.5);
      m.userData.vx = r[0]; big.userData.vx = r[1];
      rgmLog(c.state, "marble " + r[0].toFixed(2) + " m/s, big ball " + r[1].toFixed(2) + " m/s");
      startStep(c, 1);
    }
  });
}

/*
 * anim/steps/s4_freeFall.js  [A3.2 - Person 2]   STEP 4: the small ball rolls off the ledge and FALLS under gravity into the seesaw bucket.
 * animate : rolling on the pedestal, then free fall: vy -= g dt, p += v dt (a parabola, gravity-guided path).
 * detect  : sphere-OBB, SmallBall vs BucketBase (tested in the bucket's local space; the bucket tilts with the seesaw).
 * react   : the ball is RE-PARENTED to the bucket (SceneNode.attach keeps its world pose) so it rides with the seesaw; the seesaw gets an
 *           angular impulse proportional to the ball's momentum.   -> S5
 */
function makeS4(c) {
  var small = c.nodes.SmallBall_T, base = c.nodes.BucketBase, bucket = c.nodes.Bucket, pivot = c.nodes.SeesawPivot, floorT = 0;
  return makeStep("S4", "small ball: roll off, free fall, land in bucket", {
    begin: function (c) { setActive(c.state, small); setBallCam(c.state, small); small.userData.vyy = 0; },
    animate: function (c, dt) {
      var d = small.userData; floorT += dt;
      if (d.mode === "roll") {
        var dx = [d.vel[0] * d.speed * dt, 0, d.vel[2] * d.speed * dt];
        rollAlong(small, dx);
        if (small.localPos[2] >= c.state.rgm.ledgeEdgeZ) { d.mode = "fall"; d.v3 = [d.vel[0] * d.speed, 0, d.vel[2] * d.speed]; }
      } else if (d.mode === "fall") {
        d.v3[1] -= RGM_G * dt;
        var disp = [d.v3[0] * dt, d.v3[1] * dt, d.v3[2] * dt]; small.localPos[0] += disp[0]; small.localPos[1] += disp[1]; small.localPos[2] += disp[2];
        rollSpin(d.spin, [disp[0], 0, disp[2]], d.r);
        // safety net (never reached with the default numbers): after 2.5 s of falling the ball is put in the bucket
        if (small.localPos[1] < d.r) { d.missed = true; }
      }
    },
    detect: function (c) {
      var d = small.userData;
      if (d.mode !== "fall") return false;
      if (d.missed) return true;
      return sphereOBB(base, small.worldPos(), d.r).hit;
    },
    react: function (c) {
      var d = small.userData; d.mode = "bucket";
      if (d.missed) { rgmLog(c.state, "ball missed the bucket - assisted"); }
      small.attach(bucket); small.localPos = [0, 0.06 + d.r, 0];
      pivot.userData.omega = -0.25 * d.mass * Math.abs(d.v3[1] || 1); pivot.userData.state = "tilting";
      startStep(c, 4);
    }
  });
}

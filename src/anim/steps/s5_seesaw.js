/*
 * anim/steps/s5_seesaw.js  [A3.2 - Person 2]   STEP 5 (stretch): the weighted seesaw tips; its pusher rod hits the lever of Gear A.
 * animate : beta'' = -7 rad/s^2 (the loaded side is heavier) until the stop angle -12 degrees, with a small bounce (e = 0.25).
 *           Plank, bucket, rod (and the ball inside) are children of SeesawPivot and move together (D4).
 * detect  : tip of the PusherRod (world) inside the OBB of GearA_LeverBar (local-space point test).
 * react   : Gear A receives a push: S6 starts.
 */
function makeS5(c) {
  var pivot = c.nodes.SeesawPivot, lever = c.nodes.GearA_LeverBar, lim = -RGM.tilt;
  return makeStep("S5", "seesaw tips, rod pushes gear lever", {
    begin: function (c) { setActive(c.state, pivot); },
    animate: function (c, dt) {
      var u = pivot.userData; if (u.state !== "tilting") return;
      u.omega += -7 * dt; u.beta += u.omega * dt;
      if (u.beta <= lim) { u.beta = lim; u.omega = -u.omega * 0.25; if (Math.abs(u.omega) < 0.15) { u.state = "rest"; u.omega = 0; } }
      pivot.localQuat = qx(u.beta);
    },
    detect: function (c) {
      var tip = mat4.transformPoint(pivot.world, [-pivot.userData.rodLen, 0.06, RGM.arm - 0.1]);
      return pointInOBB(lever, tip, 0.05);
    },
    react: function (c) { startStep(c, 5); }
  });
}

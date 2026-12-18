/*
 * anim/steps/s7_finalRoll.js  [A3.2 - Person 2]   STEP 7: the final ball rolls down the chute, crosses the exit plate - the plate opens the
 *           exit door - and rolls out through the exit mouth where it slows down. state.rgm.done = true  -> player control returns.
 * animate : on the chute v += (5/7) g sin(tilt) dt (s = distance along the chute); then on the floor along the exit line, friction 0.2,
 *           straightened out in the corridor and braked (1.8 m/s^2) once it is past the door. The door swings outward (7 rad/s) after the plate trigger.
 * detect  : ball centre inside the OBB of ExitPlate (point-OBB, local space).
 * react   : ExitDoor_Hinge starts to open, the door solid is removed from the player's collision set.
 */
function makeS7(c) {
  var C = RGM, ball = c.nodes.FinalBall_T, plate = c.nodes.ExitPlate, hinge = c.nodes.ExitDoor_Hinge, u = C.chuteDir,
      nrm = [u[0] * Math.sin(C.chuteTilt), Math.cos(C.chuteTilt), u[2] * Math.sin(C.chuteTilt)];
  return makeStep("S7", "final ball exits, door opens", {
    begin: function (c) { var d = ball.userData; d.mode = "chute"; d.v = 0; setActive(c.state, ball); setBallCam(c.state, ball); },
    animate: function (c, dt) {
      var d = ball.userData, before = ball.localPos.slice();
      if (d.mode === "chute") {
        d.v += 5 / 7 * RGM_G * Math.sin(C.chuteTilt) * dt; d.s += d.v * Math.cos(C.chuteTilt) * dt;     // s = horizontal distance from the blade
        var p = chutePoint(d.s); ball.localPos = [p[0] + nrm[0] * d.r, p[1] + nrm[1] * d.r, p[2] + nrm[2] * d.r];
        if (d.s >= C.chuteBot) { d.mode = "floor"; d.dir = u.slice(); d.v *= 1.0; }
      } else if (d.mode === "floor") {
        d.v = applyFriction(d.v, d.past ? 1.8 : 0.2, dt);
        if (ball.localPos[0] < C.exitX + 0.8) { d.dir = vec3.normalize(vec3.lerp(d.dir, [-1, 0, 0], 1 - Math.exp(-6 * dt))); }
        ball.localPos = [ball.localPos[0] + d.dir[0] * d.v * dt, d.r, ball.localPos[2] + d.dir[2] * d.v * dt];
        if (ball.localPos[0] < C.exitX - 0.3) d.past = true;
        if (d.v <= 0.02 && d.past) { c.steps[6].finished = true; }
      }
      var disp = vec3.sub(ball.localPos, before); rollSpin(d.spin, disp, d.r);
      if (Math.hypot(disp[0], disp[2]) > 1e-6) d.vel = vec3.normalize([disp[0], 0, disp[2]]);
      var h = hinge.userData;
      if (h.state === "opening") { h.angle = Math.min(Math.PI / 2, h.angle + 7 * dt); hinge.localQuat = qy(-h.angle); if (h.angle >= Math.PI / 2) h.state = "open"; }   // negative yaw: swing out into the corridor
      if (c.steps[6].finished && h.state === "open") c.state.rgm.done = true;
    },
    detect: function (c) { var d = ball.userData; return d.mode === "floor" && pointInOBB(plate, [ball.worldPos()[0], 0.02, ball.worldPos()[2]], 0.0); },
    react: function (c) {
      hinge.userData.state = "opening";
      var os = c.state.openSpaces[0]; os.doorOpen = true; os.solids = os.solids.filter(function (s) { return !s.door; });
    }
  });
}

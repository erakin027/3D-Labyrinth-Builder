/*
 * anim/steps/s6_gears.js  [A3.2 - Person 2]   STEP 6 (stretch): Gear A is kicked by the lever, Gear C and Gear B follow through gear constraints
 *           (D5: B = (rA/rB) * A, with the idler C reversing twice); the GateArm (child of Gear B) swings away from the final ball.
 * animate : Gear A angle = 95 degrees * (1 - exp(-3 t)).  (GearC / GearB angles are set by their constraints, not here.)
 * detect  : GateArm angle (= Gear B angle) > 100 degrees, i.e. the blade has dropped below the ball.
 * react   : FinalBall is released.   -> S7
 */
function makeS6(c) {
  var gA = c.nodes.GearA_Pivot, gB = c.nodes.GearB_Pivot, END = 95 * Math.PI / 180;
  return makeStep("S6", "gear train opens the gate", {
    begin: function (c) { setActive(c.state, gA); },
    animate: function (c, dt) {
      var s = c.steps[5], a = END * (1 - Math.exp(-3 * s.t));
      gA.userData.angle = a; gA.localQuat = qz(a);
    },
    detect: function (c) { return gB.userData.angle > 100 * Math.PI / 180; },
    react: function (c) { startStep(c, 6); }
  });
}

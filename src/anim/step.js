/*
 * anim/step.js  [A3.2 Task 2 - Person 2]
 * Every step of the chain has the three-part structure the assignment asks for:
 *    animate(c, dt)  moves the step's object(s) one fixed time step      (e.g. the marble rolls down the ramp)
 *    detect(c)       returns true when the collision / trigger happened   (e.g. marble touches the big ball)
 *    react(c)        the effect: changes the objects involved and starts the NEXT step (momentum, hinge angle ...)
 * A step starts when the previous step's react() calls startStep(). Started steps keep animating until finished,
 * so e.g. the big ball keeps rolling while the dominoes already fall.
 */
function makeStep(id, name, impl) {
  var s = { id: id, name: name, started: false, reacted: false, finished: false, t: 0, data: {} };
  s.animate = impl.animate || function () {}; s.detect = impl.detect || function () { return false; };
  s.react = impl.react || function () {}; s.begin = impl.begin || function () {};
  return s;
}
function startStep(c, i) {
  var s = c.steps[i]; if (!s || s.started) return;
  s.started = true; s.t = 0; c.state.rgm.stepIndex = Math.max(c.state.rgm.stepIndex, i);
  rgmLog(c.state, "start " + s.id + " " + s.name); s.begin(c);
}
function stepAll(c, dt) {
  for (var i = 0; i < c.steps.length; i++) {
    var s = c.steps[i]; if (!s.started) continue;
    s.t += dt;
    if (!s.finished) s.animate(c, dt);
    if (!s.reacted && s.detect(c)) { s.reacted = true; rgmLog(c.state, "hit   " + s.id); s.react(c); }
  }
}

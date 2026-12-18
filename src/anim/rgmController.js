/*
 * anim/rgmController.js  [A3.2 Task 2 - Person 2]
 * Runs the Rube-Goldberg machine: fixed time step 1/120 s (deterministic), speed multiplier, pause, restart.
 * Per sub-step: stepAll (animate / detect / react of every started step), then the scene graph is updated so that the
 * next detect() works on current world matrices.
 */
function initRGMController(state) {
  var L = state.rgm, c = { state: state, nodes: state.rgm.nodes, steps: [] };
  c.steps = [makeS1(c), makeS2(c), makeS3(c), makeS4(c), makeS5(c), makeS6(c), makeS7(c)];
  L.steps = c.steps; L.ctx = c; L.acc = 0;
  state.rgm.nodes.FinalBall_T.userData.s = -0.36;
  var fb = state.rgm.nodes.FinalBall_T, fp = chutePoint(-0.36), nn = [RGM.chuteDir[0] * Math.sin(RGM.chuteTilt), Math.cos(RGM.chuteTilt), RGM.chuteDir[2] * Math.sin(RGM.chuteTilt)];
  fb.localPos = [fp[0] + nn[0] * RGM.finalR, fp[1] + nn[1] * RGM.finalR, fp[2] + nn[2] * RGM.finalR];
  state.graph.updateWorld(null);
  setBallCam(state, state.rgm.nodes.Marble_T);
  var m = state.rgm.nodes.Marble_T, A = RGM.rampA, th = Math.atan2(A[1] - RGM.rampB[1], RGM.rampB[0] - A[0]);
  m.localPos = [A[0] + Math.cos(th) * 0.25 + Math.sin(th) * RGM.marbleR, A[1] - Math.sin(th) * 0.25 + Math.cos(th) * RGM.marbleR, A[2]];
  state.graph.updateWorld(null);
}
function startRGM(state) {
  var L = state.rgm; if (!state.openSpaces.length) return;
  if (L.running || L.done) { restartRGM(state); }
  L.armed = true; L.running = true; L.paused = false; L.simT = 0; startStep(L.ctx, 0);
  if (state.mode === MODE_PLAY) setMode(state, MODE_RGM_SPECTATOR);
}
function restartRGM(state) {
  var sp = state.rgm.speed, c = state.rgm.showColliders;
  rebuildRGM(state); state.rgm.speed = sp; state.rgm.showColliders = c;
}
function updateRGM(state, dt) {
  var L = state.rgm; if (!state.openSpaces.length || !L.ctx) return;
  if (L.armed && !L.running && !L.done && state.time >= L.autoStartAt && L.autoStartAt > 0) { L.autoStartAt = 0; startRGM(state); }
  if (!L.running || L.paused) return;
  L.acc += Math.min(dt, 0.05) * L.speed;
  while (L.acc >= PHYS_DT) {
    L.acc -= PHYS_DT; L.simT = (L.simT || 0) + PHYS_DT; stepAll(L.ctx, PHYS_DT); state.graph.traverse(function (n) { for (var i = 0; i < n.constraints.length; i++) n.constraints[i](n, PHYS_DT); }); state.graph.updateWorld(null);
    if (L.done) break;
  }
  if (L.done && L.running) {
    L.running = false; L.doneAt = state.time;
    setMessage(state, "Machine finished - the exit door is open. Control is yours again!", 5);
    if (state.mode >= MODE_RGM_SPECTATOR) setMode(state, MODE_PLAY);
  }
}

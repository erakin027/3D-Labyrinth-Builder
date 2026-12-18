/*
 * main.js  [Set 3]
 * Boot + frame loop. `state` is a global (var) so input.js can reach it via window.state.
 */
var state = createDefaultState();
initA31State(state);
initA32State(state);   // [A3.2] scene graph / machine state
state.openSpaces = defaultOpenSpaces();   // [A3.1] shading / lights / material / texture state

// Called by setMode (input.js) after every mode change.
function onModeChanged(st, oldMode, newMode) {
  if (newMode === MODE_TOP || oldMode === MODE_TOP) { resetPlayer(st); }   // design edits re-place the player
}

function _resize(canvas) {
  var dpr = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}

function boot() {
  var canvas = document.getElementById("gl");
  initRenderer(canvas);
  loadAllModels(gl).then(function () {
    state.obstacles.forEach(restOnFloor);
    resetPlayer(state);
    initInput(canvas);
    initUI(state);
    initStorage(state);
    initShadingControls(state);       // [A3.1] G key + panel
    initLightControls(state);         // [A3.1] lights, sliders, J K 7 8 9 [ ] - = U
    initTextureControls(state);       // [A3.1] T I + panel
    rebuildRGM(state);                // [A3.2] scene graph + machine
    initRGMLights(state);             // [A3.2] 3 lights (point, fixed spot, tracking spot)
    resetCameras(state);
    setMessage(state, "Welcome! Press H for help. Add 3-5 obstacles, then press V to validate.", 5);
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      state.time += dt;
      _resize(canvas);
      updateInput(state, dt);
      if (state.mode === MODE_PLAY) updatePlayer(state, dt);
      if (state.liveEnabled) updateLiveObstacles(state, dt);
      checkOpenSpaceEntry(state); updateRGM(state, dt); updateSceneGraph(state, dt); updateLights(state); updateCameras(state, dt);   // [A3.2]
      renderFrame(state);
      drawHUD(state);
      updateUI(state);
      updateShadingControls(state); updateLightControls(state); updateTextureControls(state);   // [A3.1] panel sync
      drawA31HUD(state);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
window.addEventListener("load", boot);

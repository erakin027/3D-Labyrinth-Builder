/*
 * anim/animDebug.js  [A3.2 Task 2 - Person 2]
 * Q: draw collision volumes (wire boxes; spheres as their bounding cube); HUD: step list with status + event log.
 */
function drawColliders(state, vp) {
  var tests = ["BigBall_T", "Marble_T", "SmallBall_T", "FinalBall_T"];
  state.graph.traverse(function (n) {
    if (/^Domino_\d_Mesh$|^BucketBase$|^GearA_LeverBar$|^ExitPlate$|^ExitDoor_Mesh$/.test(n.name)) drawMesh(getWireCube(), n.world, vp, [1, 0.3, 0.3], 0);
    if (tests.indexOf(n.name) >= 0) { var r = n.userData.r * 2, p = n.worldPos(); drawMesh(getWireCube(), mat4.multiply(mat4.translation(p[0], p[1], p[2]), mat4.scaling(r, r, r)), vp, [0.3, 1, 0.4], 0); }
  });
  (state.openSpaces[0] ? state.openSpaces[0].solids : []).forEach(function (s) {
    var m = mat4.multiply(mat4.translation((s.x0 + s.x1) / 2, 0.6, (s.z0 + s.z1) / 2), mat4.scaling(s.x1 - s.x0, 1.2, s.z1 - s.z0));
    drawMesh(getWireCube(), m, vp, [0.3, 0.6, 1], 0);
  });
}
function drawRGMHud(state) {
  var L = state.rgm; if (!state.openSpaces.length) return;
  var ctx = _hud.ctx, w = _hud.canvas.clientWidth, x = w - 262, y = 96;
  ctx.font = "11px monospace"; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x - 6, y - 4, 260, (L.steps.length + 3) * 14 + 6);
  ctx.fillStyle = "#9cf"; ctx.fillText("RGM  R run  P pause  , . speed x" + L.speed + (L.paused ? "  PAUSED" : ""), x, y);
  L.steps.forEach(function (s, i) {
    ctx.fillStyle = s.finished || (s.reacted && i < L.stepIndex) ? "#7f7" : s.started ? "#ffd866" : "#778";
    ctx.fillText((s.reacted ? "[x] " : s.started ? "[>] " : "[ ] ") + s.id + " " + s.name, x, y + 14 * (i + 1));
  });
  ctx.fillStyle = L.done ? "#7f7" : "#bbb"; ctx.fillText(L.done ? "DONE - door open" : L.armed ? "armed / running" : "walk into the room to start", x, y + 14 * (L.steps.length + 1));
}

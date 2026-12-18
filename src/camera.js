/*
 * camera.js  [Set 2]
 * The three cameras. getViewProj(state, aspect) returns {view, proj, eye} for state.mode:
 *   Top    : orthographic, looking down -Y, screen-up = -Z (row 0 at the top, +X to the right)
 *   World  : perspective orbit camera, orientation = quaternion q, eye = target + q*(0,0,dist)
 *   Player : perspective, eye at the player, orientation = player quaternion
 */

function _mazeCenter(state) { return [state.grid.cols * CELL / 2, 0, state.grid.rows * CELL / 2]; }

function getViewProj(state, aspect) {
  if (state.mode >= MODE_RGM_SPECTATOR) return getViewProjRGM(state, aspect);   // [A3.2] spectator / ball / RGM-top cameras (camlight/cameras3.js)
  var g = state.grid, W = g.cols * CELL, H = g.rows * CELL;
  if (state.mode === MODE_TOP) {
    var c = state.cam.top.center;
    var hh = Math.max(H / 2 + 1, (W / 2 + 1) / aspect) / state.cam.top.zoom, hw = hh * aspect;
    var eye = [c[0], 50, c[2]];
    return { view: mat4.lookAt(eye, [c[0], 0, c[2]], [0, 0, -1]), proj: mat4.ortho(-hw, hw, -hh, hh, 1, 100), eye: eye };
  }
  if (state.mode === MODE_WORLD) {
    var w = state.cam.world, off = quat.rotateVec(w.quat, [0, 0, w.dist]), up = quat.rotateVec(w.quat, [0, 1, 0]);
    var e = [w.target[0] + off[0], w.target[1] + off[1], w.target[2] + off[2]];
    return { view: mat4.lookAt(e, w.target, up), proj: mat4.perspective(45 * Math.PI / 180, aspect, 0.1, 300), eye: e };
  }
  var p = state.player, f = quat.rotateVec(p.quat, [0, 0, -1]), u = quat.rotateVec(p.quat, [0, 1, 0]);
  return { view: mat4.lookAt(p.pos, [p.pos[0] + f[0], p.pos[1] + f[1], p.pos[2] + f[2]], u),
           proj: mat4.perspective(70 * Math.PI / 180, aspect, 0.05, 300), eye: p.pos };
}

function resetCameras(state) {
  var c = _mazeCenter(state);
  state.cam.world = { quat: [-0.574, 0, 0, 0.819], dist: Math.max(state.grid.rows, state.grid.cols) * CELL * 1.4, target: c.slice() };
  state.cam.top = { zoom: 1.0, center: c.slice() };
}

// dq: world-space trackball rotation of the scene -> the camera rotates by the inverse.
function orbitCamera(state, dq) {
  var w = state.cam.world;
  w.quat = quat.normalize(quat.multiply(quat.conjugate(dq), w.quat));
}

// factor > 1 zooms in, < 1 zooms out.
function zoomCamera(state, factor) {
  if (state.mode === MODE_TOP) state.cam.top.zoom = Math.max(0.5, Math.min(4, state.cam.top.zoom * factor));
  else state.cam.world.dist = Math.max(8, Math.min(90, state.cam.world.dist / factor));
}

function panTop(state, dx, dz) {
  var c = state.cam.top.center;
  c[0] += dx; c[2] += dz;
}

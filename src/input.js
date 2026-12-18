/*
 * input.js  [Set 2]
 * All mouse and keyboard handling (extends A1's interaction.js to 3D). See README for the
 * binding tables. The mouse performs every 3D transformation; the keyboard changes modes and
 * drives the player. Editing/game logic lives in Set 3 (editor.js, player.js).
 */

var Input = { canvas: null, keys: {}, drag: null };

function _pos(e) {
  var c = Input.canvas, r = c.getBoundingClientRect();
  return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height };
}

function _selObstacle(state) {
  var s = state.selected;
  if (!s || s.kind !== "obstacle") return null;
  return state.obstacles.filter(function (o) { return o.id === s.id; })[0] || null;
}

function _clampToMaze(state, o) {
  o.position[0] = Math.max(0.6, Math.min(state.grid.cols * CELL - 0.6, o.position[0]));
  o.position[2] = Math.max(0.6, Math.min(state.grid.rows * CELL - 0.6, o.position[2]));
}

// Switch view mode (keys 1/2/3, M, or side-panel buttons).
function setMode(state, m) {
  if (m === state.mode) return;
  var old = state.mode;
  state.mode = m;
  Input.drag = null;
  state.draggingId = null;
  if (m === MODE_PLAY) select(state, null);
  if (typeof onModeChanged === "function") onModeChanged(state, old, m);
}

function _viewOf(state) { return getViewProj(state, Input.canvas.width / Input.canvas.height).view; }

function _onMouseDown(e) {
  var state = window.state, c = Input.canvas, p = _pos(e);
  e.preventDefault();
  if (state.mode >= MODE_RGM_SPECTATOR) return;   // [A3.2] machine cameras are view-only
  Input.drag = null;

  // ---- Player view: left drag = look around (trackball) ----
  if (state.mode === MODE_PLAY) {
    if (e.button === 0) { trackballBegin(p.x, p.y, c.width, c.height); Input.drag = { type: "look" }; }
    return;
  }

  // ---- middle button: pan (Top view) ----
  if (e.button === 1) { if (state.mode === MODE_TOP) Input.drag = { type: "pan", x: p.x, y: p.y }; return; }

  // ---- right button: rotate the (picked or selected) obstacle ----
  if (e.button === 2) {
    var hit = state.mode === MODE_TOP ? pickMarker(state, p.x, p.y, c) : pickObstacle(state, p.x, p.y, c);
    if (hit && hit.kind === "obstacle") select(state, hit);
    else if (hit && hit.id !== undefined) select(state, { kind: "obstacle", id: hit.id });
    var o = _selObstacle(state);
    if (o) { trackballBegin(p.x, p.y, c.width, c.height); Input.drag = { type: "rotate", x: p.x }; }
    return;
  }
  if (e.button !== 0) return;

  // ---- left button, Top view: select/move player, end and obstacles, else paint walls ----
  if (state.mode === MODE_TOP) {
    var m = pickMarker(state, p.x, p.y, c);
    if (m) {
      select(state, m);
      var g = rayHitGround(screenToRay(p.x, p.y, c, state), 0), off = [0, 0];
      if (m.kind === "obstacle") { var ob = _selObstacle(state); off = [g[0] - ob.position[0], g[2] - ob.position[2]]; state.draggingId = ob.id; }
      Input.drag = { type: "moveMarker", kind: m.kind, off: off };
      return;
    }
    var cell = screenToCell(state, p.x, p.y, c);
    select(state, null);
    if (cell) {
      var val = isWall(state, cell.r, cell.c) ? 0 : 1;      // first cell decides: build or erase
      paintCell(state, cell.r, cell.c, val);
      Input.drag = { type: "paint", value: val, last: cell.r + "," + cell.c };
    }
    return;
  }

  // ---- left button, World view: pick + drag obstacle on the floor plane, else orbit ----
  var ob2 = pickObstacle(state, p.x, p.y, c);
  if (ob2) {
    select(state, { kind: "obstacle", id: ob2.id });
    var g2 = rayHitGround(screenToRay(p.x, p.y, c, state), ob2.position[1]);
    state.draggingId = ob2.id;
    Input.drag = { type: "moveObstacle", off: g2 ? [g2[0] - ob2.position[0], g2[2] - ob2.position[2]] : [0, 0] };
  } else {
    select(state, null);
    trackballBegin(p.x, p.y, c.width, c.height);
    Input.drag = { type: "orbit" };
  }
}

function _onMouseMove(e) {
  var d = Input.drag, state = window.state, c = Input.canvas;
  if (!d) return;
  var p = _pos(e), o;
  if (d.type === "paint") {
    var cell = screenToCell(state, p.x, p.y, c);
    if (cell && (cell.r + "," + cell.c) !== d.last) { d.last = cell.r + "," + cell.c; paintCell(state, cell.r, cell.c, d.value); }
  } else if (d.type === "moveMarker") {
    var g = rayHitGround(screenToRay(p.x, p.y, c, state), 0);
    if (!g) return;
    if (d.kind === "obstacle") {
      o = _selObstacle(state);
      if (o) { translateObstacle(o, g[0] - d.off[0] - o.position[0], g[2] - d.off[1] - o.position[2]); _clampToMaze(state, o); }
    } else {
      var cl = worldToCell(g[0], g[2]);
      if (d.kind === "start") placeStart(state, cl.r, cl.c); else placeEnd(state, cl.r, cl.c);   // snaps to cell centres
    }
  } else if (d.type === "moveObstacle") {
    o = _selObstacle(state);
    var g3 = o && rayHitGround(screenToRay(p.x, p.y, c, state), o.position[1]);
    if (g3) { translateObstacle(o, g3[0] - d.off[0] - o.position[0], g3[2] - d.off[1] - o.position[2]); _clampToMaze(state, o); }
  } else if (d.type === "rotate") {
    o = _selObstacle(state);
    if (!o) return;
    if (state.mode === MODE_TOP) {                       // seen from above: horizontal drag = spin about the vertical axis
      var dq = quat.fromAxisAngle([0, 1, 0], (p.x - d.x) * 0.02); d.x = p.x; rotateObstacle(o, dq);
    } else rotateObstacle(o, trackballDrag(p.x, p.y, _viewOf(state)));
  } else if (d.type === "orbit") {
    orbitCamera(state, trackballDrag(p.x, p.y, _viewOf(state)));
  } else if (d.type === "look") {
    applyLookDrag(state, trackballDrag(p.x, p.y, _viewOf(state)));
  } else if (d.type === "pan") {
    var half = Math.max(state.grid.rows * CELL / 2 + 1, (state.grid.cols * CELL / 2 + 1) / (c.width / c.height)) / state.cam.top.zoom;
    var k = 2 * half / c.height;
    panTop(state, -(p.x - d.x) * k, -(p.y - d.y) * k); d.x = p.x; d.y = p.y;
  }
}

// After an obstacle is dropped, a patrolling one gets a new beat around its new cell.
function _onMouseUp() {
  var state = window.state, id = state.draggingId;
  Input.drag = null; state.draggingId = null;
  var o = id && state.obstacles.filter(function (q) { return q.id === id; })[0];
  if (o && o.live && o.live.type === "patrol") setupLive(state, o);
}

function _onWheel(e) {
  var state = window.state;
  if (state.mode === MODE_PLAY || state.mode >= MODE_RGM_SPECTATOR) return;
  e.preventDefault();
  var up = e.deltaY < 0, o = _selObstacle(state);
  if (o) scaleObstacle(o, up ? 1.08 : 1 / 1.08);
  else if (state.mode === MODE_TOP && state.selected && state.selected.kind === "start") turnPlayer(state, (up ? 1 : -1) * 15 * Math.PI / 180);
  else zoomCamera(state, up ? 1.1 : 1 / 1.1);
}

function _onKeyDown(e) {
  var t = e.target && e.target.tagName;
  if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
  var state = window.state, k = e.key, o = _selObstacle(state);
  Input.keys[k] = true;

  // case-sensitive fine rotation of the selected obstacle: X/x, Y/y, Z/z = +5 / -5 degrees
  var axes = { X: [1, 0, 0, 1], x: [1, 0, 0, -1], Y: [0, 1, 0, 1], y: [0, 1, 0, -1], Z: [0, 0, 1, 1], z: [0, 0, 1, -1] };
  if (axes[k] && state.mode !== MODE_PLAY) {
    if (o) rotateObstacle(o, quat.fromAxisAngle(axes[k].slice(0, 3), axes[k][3] * 5 * Math.PI / 180));
    e.preventDefault(); return;
  }
  var low = k.length === 1 ? k.toLowerCase() : k;
  if (typeof rgmKey === "function" && rgmKey(state, e)) return;   // [A3.2] R P , . Q 4 5 6
  if (low === "1") setMode(state, MODE_TOP);
  else if (low === "2") setMode(state, MODE_WORLD);
  else if (low === "3") setMode(state, MODE_PLAY);
  else if (low === "m") setMode(state, state.mode >= 4 ? MODE_TOP : state.mode % 3 + 1);
  else if (low === "a") state.showAxes = !state.showAxes;
  else if (low === "h") state.showHelp = !state.showHelp;
  else if (low === "l") state.liveEnabled = !state.liveEnabled;
  else if (low === "v" && state.mode !== MODE_PLAY) validatePath(state);
  else if (low === "c" && state.mode !== MODE_PLAY) resetCameras(state);
  else if ((low === "Delete" || low === "Backspace") && state.mode !== MODE_PLAY) { deleteSelected(state); e.preventDefault(); }
  else if (state.mode === MODE_PLAY) {
    if (low === "ArrowUp") setSpeed(state, SPEED_STEP);
    else if (low === "ArrowDown") setSpeed(state, -SPEED_STEP);
    else if (low === " ") brake(state);
    else if (low === "b") turnBack(state);
    else return;
    e.preventDefault();
  }
}

function _onKeyUp(e) { Input.keys[e.key] = false; }

// Held keys (called every frame by main.js): Left/Right turn the player continuously.
function updateInput(state, dt) {
  if (state.mode !== MODE_PLAY) return;
  if (Input.keys.ArrowLeft) turnPlayer(state, TURN_RATE * dt);
  if (Input.keys.ArrowRight) turnPlayer(state, -TURN_RATE * dt);
}

function initInput(canvas) {
  Input.canvas = canvas;
  canvas.addEventListener("mousedown", _onMouseDown);
  window.addEventListener("mousemove", _onMouseMove);
  window.addEventListener("mouseup", _onMouseUp);
  canvas.addEventListener("wheel", _onWheel, { passive: false });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  window.addEventListener("keydown", function (e) {
    _onKeyDown(e);
    if (e.key.indexOf("Arrow") === 0 && window.state.mode === MODE_PLAY) e.preventDefault();
  });
  window.addEventListener("keyup", _onKeyUp);
  window.addEventListener("blur", function () { Input.keys = {}; });
}

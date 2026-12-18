/*
 * renderer.js  [Set 1]
 * renderFrame(state): draws one frame of the current view. Pure function of the state
 * (never modifies it). Uses getViewProj / getObstacleModelMatrix (Set 2) and
 * buildMazeVertices (Set 3).
 *   Top    : orthographic camera looking straight down: maze, the real obstacle and player meshes seen
 *            from above (so they rotate on screen exactly as they turn in the world), end star,
 *            selection box, path dots
 *   World  : maze, obstacle meshes, player figure, end star, selection box, axes
 *   Player : maze, obstacle meshes, end star, start/end/ahead-tile effects (player not drawn)
 */

var _R = { canvas: null, mazeMesh: null, mazeVersion: -1 };
var _WHITE = [1, 1, 1];

function initRenderer(canvas) {
  _R.canvas = canvas;
  initGL(canvas);
  initShaders(gl);      // unlit program (markers, axes, path ...)
  initPrograms(gl);     // [A3.1] Gouraud + Phong lit programs
  initTextures(gl);     // [A3.1] wood texture
}

// Forward vector (0,0,-1) rotated by quaternion q = [x,y,z,w].
function _forward(q) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  return [-2 * (x * z + w * y), -2 * (y * z - w * x), -(1 - 2 * (x * x + y * y))];
}

function _yawOf(q) {
  var f = _forward(q);
  return Math.atan2(-f[0], -f[2]);
}

function _yawMatrix(yaw) {
  return mat4.fromQuat([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]);
}

// T(x,y,z) * S(sx,sy,sz)
function _placeScaled(x, y, z, sx, sy, sz) {
  return mat4.multiply(mat4.translation(x, y, z), mat4.scaling(sx, sy, sz));
}

function _drawDisc(vp, x, y, z, radius, color) {
  drawMesh(getDisc(), _placeScaled(x, y, z, radius, 1, radius), vp, color, 0);
}

function _mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// Rebuild the maze mesh only when the grid/start/end changed.
function _updateMazeMesh(state) {
  if (_R.mazeMesh && _R.mazeVersion === state.mazeVersion) return;
  if (_R.mazeMesh) deleteMesh(gl, _R.mazeMesh);
  _R.mazeMesh = createMesh(gl, buildMazeVertices(state));
  _R.mazeVersion = state.mazeVersion;
}

function _drawObstacleMeshes(state, vp) {
  state.obstacles.forEach(function (o) {
    var mesh = Meshes[o.meshKey];
    if (!mesh) return;
    // OBJ models with an MTL keep their own colours; PLY models use the obstacle's tint colour.
    drawLitMesh(mesh, getObstacleModelMatrix(o), vp, mesh.useMTL ? _WHITE : o.color, getMaterial(state, o), getTex(state, o));   // [A3.1] lit + textured
  });
}

// Model matrix of the player figure: T(pos on the floor) * R_y(heading) * S(size).
function _playerModelMatrix(state) {
  // A standing figure is only a few tenths wide seen from above, so Top view draws it larger to stay readable.
  var pl = state.player, b = meshBounds(PLAYER_MODEL_KEY), s = PLAYER_MODEL_SIZE * (state.mode === MODE_TOP ? PLAYER_TOP_SCALE : 1);
  return mat4.multiply(mat4.translation(pl.pos[0], -b.min[1] * s, pl.pos[2]),
         mat4.multiply(_yawMatrix(_yawOf(pl.quat)), mat4.scaling(s, s, s)));
}

// The player figure (player.obj); a cone marker is used only if the model is not available.
function _drawPlayerFigure(state, vp) {
  var mesh = Meshes[PLAYER_MODEL_KEY], pl = state.player;
  if (mesh) { drawLitMesh(mesh, _playerModelMatrix(state), vp, mesh.useMTL ? _WHITE : COL.player, PLAYER_MATERIAL, null); return; }
  var marker = mat4.multiply(mat4.translation(pl.pos[0], 0.7, pl.pos[2]),
               mat4.multiply(_yawMatrix(_yawOf(pl.quat)), mat4.scaling(0.7, 0.7, 1.1)));
  drawMesh(getCone(), marker, vp, COL.player, 1);
}

// Gold star standing on the end tile; it turns slowly.
function _drawEndStar(state, vp) {
  var e = cellCenter(state.end.r, state.end.c);
  var m = mat4.multiply(mat4.translation(e[0], 0.02, e[2]),
          mat4.multiply(mat4.fromQuat([0, Math.sin(state.time * 0.4), 0, Math.cos(state.time * 0.4)]),
                        mat4.scaling(0.7, 0.3, 0.7)));
  drawMesh(getStar(), m, vp, COL.endGold, 1);
}

// Yellow wire box (flat square seen from above) around a marker.
function _drawSelectionSquare(vp, x, z, yaw, half) {
  var m = mat4.multiply(mat4.translation(x, 0.1, z), mat4.multiply(_yawMatrix(yaw), mat4.scaling(half * 2, 0.05, half * 2)));
  drawMesh(getWireCube(), m, vp, COL.select, 0);
}

// Wire box around the selected obstacle, built from its local bounds (follows its rotation and scale).
function _drawObstacleSelection(state, vp) {
  var s = state.selected;
  if (!s || s.kind !== "obstacle") return;
  var o = state.obstacles.filter(function (q) { return q.id === s.id; })[0];
  if (!o) return;
  var b = meshBounds(o.meshKey), pad = 1.06;
  var local = _placeScaled((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2,
    (b.max[0] - b.min[0]) * pad, (b.max[1] - b.min[1]) * pad, (b.max[2] - b.min[2]) * pad);
  drawMesh(getWireCube(), mat4.multiply(getObstacleModelMatrix(o), local), vp, COL.select, 0);
}

// Dotted trail along state.pathCells (after the V key validated a path).
function _drawPath(state, vp, y) {
  var p = state.pathCells;
  if (!p || p.length === 0) return;
  for (var i = 0; i < p.length; i++) {
    var a = cellCenter(p[i].r, p[i].c);
    _drawDisc(vp, a[0], y, a[2], 0.22, COL.path);
    if (i + 1 < p.length) {
      var b = cellCenter(p[i + 1].r, p[i + 1].c);
      for (var k = 1; k <= 3; k++) {
        var t = k / 4;
        _drawDisc(vp, a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t, 0.12, COL.path);
      }
    }
  }
}

function _isSelected(state, kind, id) {
  var s = state.selected;
  return !!s && s.kind === kind && (kind !== "obstacle" || s.id === id);
}

function _renderTop(state, vp) {
  // The top camera looks straight down, so drawing the real meshes gives a true top view.
  _drawObstacleMeshes(state, vp);
  _drawEndStar(state, vp);
  _drawPlayerFigure(state, vp);
  _drawPath(state, vp, 0.08);
  _drawObstacleSelection(state, vp);
  if (_isSelected(state, "start")) _drawSelectionSquare(vp, state.player.pos[0], state.player.pos[2], _yawOf(state.player.quat), 0.8);
  if (_isSelected(state, "end")) { var e = cellCenter(state.end.r, state.end.c); _drawSelectionSquare(vp, e[0], e[2], 0, 0.8); }
}

function _renderWorld(state, vp) {
  _drawObstacleMeshes(state, vp);
  _drawEndStar(state, vp);
  _drawPlayerFigure(state, vp);
  _drawPath(state, vp, 0.08);
  _drawObstacleSelection(state, vp);
}

function _renderPlayer(state, vp) {
  _drawObstacleMeshes(state, vp);
  _drawEndStar(state, vp);
  var fx = state.effects, pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
  var tile = null;   // {cell, color}
  if (fx.reachedEnd) tile = { cell: state.end, color: _mix(COL.end, COL.endGold, pulse) };
  else if (fx.aheadCell) {
    if (fx.aheadKind === "end") tile = { cell: fx.aheadCell, color: _mix(COL.end, COL.endGold, pulse) };
    else if (fx.aheadKind === "obstacle") tile = { cell: fx.aheadCell, color: _mix(COL.warn, [1, 0.6, 0.2], pulse) };
    else if (fx.aheadKind === "start") tile = { cell: fx.aheadCell, color: COL.start };
  }
  if (tile) {
    var c = cellCenter(tile.cell.r, tile.cell.c);
    drawMesh(getQuad(), _placeScaled(c[0], 0.03, c[2], CELL * 0.96, 1, CELL * 0.96), vp, tile.color, 0);
  }
}

// Principal axes at the reference point: selected obstacle's frame, else the world origin.
function _drawAxes(state, vp) {
  var model, s = state.selected, o = null;
  if (s && s.kind === "obstacle") o = state.obstacles.filter(function (q) { return q.id === s.id; })[0];
  if (o) model = mat4.multiply(mat4.multiply(mat4.translation(o.position[0], o.position[1], o.position[2]), mat4.fromQuat(o.quat)),
                               mat4.scaling(1.6, 1.6, 1.6));
  else model = mat4.scaling(3, 3, 3);
  gl.disable(gl.DEPTH_TEST);     // gizmo stays visible through walls
  drawMesh(getAxes(), model, vp, _WHITE, 0);
  gl.enable(gl.DEPTH_TEST);
}

// Draw one frame for state.mode.
function renderFrame(state) {
  var canvas = _R.canvas;
  if (canvas.width !== (canvas.clientWidth || canvas.width) || canvas.height !== (canvas.clientHeight || canvas.height)) resizeCanvas(canvas, gl);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(COL.bg[0], COL.bg[1], COL.bg[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  var cam = getViewProj(state, canvas.width / canvas.height);
  var vp = mat4.multiply(cam.proj, cam.view);
  beginLit(state, cam);   // [A3.1] pick Gouraud/Phong program, upload lights + eye

  _updateMazeMesh(state);
  drawLitMesh(_R.mazeMesh, mat4.identity(), vp, _WHITE, MAZE_MATERIAL, null);   // [A3.1] floor + walls are lit too

  if (state.mode === MODE_TOP) _renderTop(state, vp);
  else if (state.mode === MODE_WORLD) _renderWorld(state, vp);
  else if (state.mode === MODE_PLAY) _renderPlayer(state, vp);
  else { _drawObstacleMeshes(state, vp); _drawEndStar(state, vp); if (state.mode === MODE_RGM_TOP) _drawPlayerFigure(state, vp); }   // [A3.2] RGM cameras
  renderSceneGraph(state, vp);   // [A3.2] the machine: every mesh node of the scene graph, drawn with its world matrix

  drawLightMarkers(state, vp);   // [A3.1] the light sources are drawn in the scene
  if (state.showAxes) _drawAxes(state, vp);
}

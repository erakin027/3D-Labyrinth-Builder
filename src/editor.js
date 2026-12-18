/*
 * editor.js  [Set 3]
 * Maze editing: paint/erase walls, add/delete obstacles, place start/end, select, messages.
 * Every change to grid/start/end goes through setCell/markMazeChanged so the maze mesh is rebuilt.
 */

// Show a message in the HUD for `seconds` (Infinity = until replaced).
function setMessage(state, text, seconds) {
  state.effects.message = text;
  state.effects.messageUntil = state.time + (seconds === undefined ? 3 : seconds);
}

function select(state, sel) { state.selected = sel || null; }

function _isBorder(state, r, c) { return r === 0 || c === 0 || r === state.grid.rows - 1 || c === state.grid.cols - 1; }

// Build (value 1) or erase (value 0) a wall. Outer ring, start and end cells are protected.
function paintCell(state, r, c, value) {
  if (!inGrid(state, r, c) || _isBorder(state, r, c)) return false;
  if ((r === state.start.r && c === state.start.c) || (r === state.end.r && c === state.end.c)) return false;
  if (state.grid.cells[r * state.grid.cols + c] === value) return false;
  setCell(state, r, c, value);
  return true;
}

// Add an obstacle of the given type on the free floor cell nearest the maze centre.
function addObstacle(state, typeKey) {
  if (state.obstacles.length >= MAX_OBSTACLES) { setMessage(state, "Maximum " + MAX_OBSTACLES + " obstacles. Delete one first.", 3); return null; }
  var cx = state.grid.cols / 2, cz = state.grid.rows / 2, best = null, bestD = Infinity;
  for (var r = 1; r < state.grid.rows - 1; r++) for (var c = 1; c < state.grid.cols - 1; c++) {
    if (isWall(state, r, c) || (r === state.start.r && c === state.start.c) || (r === state.end.r && c === state.end.c)) continue;
    var p = cellCenter(r, c);
    if (state.obstacles.some(function (o) { return Math.hypot(p[0] - o.position[0], p[2] - o.position[2]) < 1.6; })) continue;
    var d = Math.hypot(c + 0.5 - cx, r + 0.5 - cz);
    if (d < bestD) { bestD = d; best = { r: r, c: c }; }
  }
  if (!best) { setMessage(state, "No free floor cell for a new obstacle.", 3); return null; }
  var o = createObstacle(typeKey, best.r, best.c);
  restOnFloor(o);
  state.obstacles.push(o);
  select(state, { kind: "obstacle", id: o.id });
  setMessage(state, "Added " + o.name + ". Drag it into place (" + state.obstacles.length + "/" + MAX_OBSTACLES + ").", 3);
  return o;
}

function deleteSelected(state) {
  var s = state.selected;
  if (!s || s.kind !== "obstacle") return false;
  state.obstacles = state.obstacles.filter(function (o) { return o.id !== s.id; });
  select(state, null);
  state.pathCells = null; state.pathValid = null;
  setMessage(state, "Obstacle deleted (" + state.obstacles.length + "/" + MAX_OBSTACLES + ")" +
    (state.obstacles.length < MIN_OBSTACLES ? " - at least " + MIN_OBSTACLES + " needed" : ""), 3);
  return true;
}

function placeStart(state, r, c) {
  if (!inGrid(state, r, c) || isWall(state, r, c) || (r === state.end.r && c === state.end.c)) return false;
  if (r === state.start.r && c === state.start.c) return false;
  state.start = { r: r, c: c };
  markMazeChanged(state);
  resetPlayer(state);
  return true;
}

function placeEnd(state, r, c) {
  if (!inGrid(state, r, c) || isWall(state, r, c) || (r === state.start.r && c === state.start.c)) return false;
  if (r === state.end.r && c === state.end.c) return false;
  state.end = { r: r, c: c };
  markMazeChanged(state);
  return true;
}

// Remove every inner wall (outer ring stays). Obstacles are kept.
function clearMaze(state) {
  for (var r = 1; r < state.grid.rows - 1; r++) for (var c = 1; c < state.grid.cols - 1; c++) state.grid.cells[r * state.grid.cols + c] = 0;
  markMazeChanged(state);
  setMessage(state, "Maze cleared. Click/drag in Top view to build walls.", 3);
}

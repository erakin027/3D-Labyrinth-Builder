/*
 * storage.js  [Set 3]
 * Save / load mazes (grid, start, end, obstacles) in localStorage under "labyrinth_mazes_a32".
 * Every localStorage access is wrapped in try/catch (it can be unavailable).
 */
var STORE_KEY = "labyrinth_mazes_a32";

function _readAll() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } }
function _writeAll(o) { try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }

function listMazes() { return Object.keys(_readAll()); }

function saveMaze(state, name) {
  name = (name || "").trim();
  if (!name) return false;
  var all = _readAll();
  all[name] = {
    rows: state.grid.rows, cols: state.grid.cols, cells: Array.prototype.slice.call(state.grid.cells),
    start: state.start, end: state.end,
    obstacles: JSON.parse(JSON.stringify(state.obstacles)),
    openSpaces: JSON.parse(JSON.stringify(state.openSpaces || []))   // [A3.2]
  };
  var ok = _writeAll(all);
  setMessage(state, ok ? 'Saved "' + name + '"' : "Could not save (storage unavailable)", 2.5);
  return ok;
}

// Replace the contents of the global state in place.
function loadMaze(state, name) {
  var d = _readAll()[name];
  if (!d) { setMessage(state, 'No saved maze "' + name + '"', 2.5); return false; }
  state.grid = { rows: d.rows, cols: d.cols, cells: Uint8Array.from(d.cells) };
  state.start = d.start; state.end = d.end;
  state.obstacles = d.obstacles.filter(function (o) { return OBSTACLE_TYPES.some(function (t) { return t.key === o.meshKey; }); });
  state.obstacles.forEach(function (o) { restOnFloor(o); if (!o.live) setupLive(state, o); });
  state.openSpaces = d.openSpaces || [];   // [A3.2] rebuild the machine for the loaded maze
  rebuildOpenSpaces(state);
  state.selected = null;
  markMazeChanged(state);
  resetPlayer(state);
  setMessage(state, 'Loaded "' + name + '"', 2.5);
  return true;
}

function deleteMaze(name) { var a = _readAll(); delete a[name]; return _writeAll(a); }

// Seed one saved example so the Load list is never empty on first run.
function initStorage(state) {
  if (listMazes().indexOf("Default maze") < 0) saveMaze(state, "Default maze");
}

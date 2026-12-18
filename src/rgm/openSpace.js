/*
 * rgm/openSpace.js  [A3.2 Task 3 - Person 3]
 * The open space ("room"): a block of maze cells without inner walls, in which the Rube-Goldberg machine stands.
 * An open space is plain data {id, r0, c0, rows, cols, entry, exit}; its world position follows from the cell size.
 * The graph node OpenSpace1 sits at the room CENTRE, so all machine coordinates are room-local (x east, z south, y up).
 * The room is the only connection between start and end of the default maze: the player enters from the south door,
 * must wait for the machine, and leaves through the west door once the machine has opened it.
 */
function makeOpenSpace(id, r0, c0, rows, cols, entry, exit) {
  var os = { id: id, r0: r0, c0: c0, rows: rows, cols: cols, entry: entry, exit: exit, solids: [], doorOpen: false };
  os.origin = [(c0 + cols / 2) * CELL, 0, (r0 + rows / 2) * CELL];   // room centre in the world
  return os;
}
function defaultOpenSpaces() {
  return [makeOpenSpace("OpenSpace1", 3, 6, 7, 7, { r: 10, c: 11, dir: "N" }, { r: 8, c: 5, dir: "W" })];
}
function rebuildOpenSpaces(state) {
  state.openSpaces = (state.openSpaces || []).map(function (o) { return makeOpenSpace(o.id, o.r0, o.c0, o.rows, o.cols, o.entry, o.exit); });
  if (typeof rebuildRGM === "function") rebuildRGM(state);
}
function inOpenSpace(state, r, c) {
  var l = state.openSpaces || [];
  for (var i = 0; i < l.length; i++) if (r >= l[i].r0 && r < l[i].r0 + l[i].rows && c >= l[i].c0 && c < l[i].c0 + l[i].cols) return true;
  return false;
}
function openSpaceAt(state, x, z) {
  var l = state.openSpaces || [];
  for (var i = 0; i < l.length; i++) {
    var o = l[i];
    if (x >= o.c0 * CELL && x <= (o.c0 + o.cols) * CELL && z >= o.r0 * CELL && z <= (o.r0 + o.rows) * CELL) return o;
  }
  return null;
}
// Room-entry trigger: the player has stepped through the south door (z beyond the last wall row) -> the machine arms and the spectator camera takes over.
function checkOpenSpaceEntry(state) {
  var R = state.rgm; if (!state.openSpaces.length || R.armed || state.mode !== MODE_PLAY) return;
  var os = state.openSpaces[0], p = state.player.pos;
  var inside = p[0] > os.c0 * CELL + 0.5 && p[0] < (os.c0 + os.cols) * CELL - 0.5 && p[2] > os.r0 * CELL + 0.5 && p[2] < (os.r0 + os.rows) * CELL - 0.5;
  if (inside && !R.done) {
    R.armed = true; R.autoStartAt = state.time + 1.5; state.player.speed = 0;
    setMessage(state, "You entered the room - the machine starts in a moment (R = run now)", 3);
    setMode(state, MODE_RGM_SPECTATOR);
  }
}

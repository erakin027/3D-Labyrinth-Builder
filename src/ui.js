/*
 * ui.js  [Set 3]
 * Side panel (HTML): mode buttons, obstacle palette, actions, save/load.
 */
function _btn(parent, text, fn, cls) {
  var b = document.createElement("button"); b.textContent = text; if (cls) b.className = cls;
  b.addEventListener("click", function () { fn(); b.blur(); });
  parent.appendChild(b); return b;
}
function _section(parent, title) {
  var d = document.createElement("div"); d.className = "sec";
  var h = document.createElement("h3"); h.textContent = title; d.appendChild(h); parent.appendChild(d); return d;
}

var _ui = { modeBtns: [], axes: null, live: null, loadSel: null, nameIn: null, lastSaved: "" };

function initUI(state) {
  var p = document.getElementById("panel");
  var h = document.createElement("h2"); h.textContent = "Labyrinth Builder"; p.appendChild(h);

  var s1 = _section(p, "View");
  [["1 Top", MODE_TOP], ["2 World", MODE_WORLD], ["3 Player", MODE_PLAY]].forEach(function (m) {
    _ui.modeBtns.push({ m: m[1], b: _btn(s1, m[0], function () { setMode(state, m[1]); }) });
  });

  var s2 = _section(p, "Add obstacle (3-5)");
  OBSTACLE_TYPES.forEach(function (t) { _btn(s2, t.label, function () { addObstacle(state, t.key); }); });
  _btn(s2, "Delete selected (Del)", function () { deleteSelected(state); }, "warn");

  var s3 = _section(p, "Maze");
  _btn(s3, "Validate path (V)", function () { validatePath(state); });
  _btn(s3, "Clear walls", function () { clearMaze(state); });
  _btn(s3, "Reset cameras (C)", function () { resetCameras(state); });
  _ui.axes = _btn(s3, "Axes (A)", function () { state.showAxes = !state.showAxes; });
  _ui.live = _btn(s3, "Live obstacles (L)", function () { state.liveEnabled = !state.liveEnabled; });
  _btn(s3, "Help (H)", function () { state.showHelp = !state.showHelp; });

  var s4 = _section(p, "Save / load");
  _ui.nameIn = document.createElement("input"); _ui.nameIn.type = "text"; _ui.nameIn.placeholder = "maze name"; _ui.nameIn.value = "My maze";
  _ui.nameIn.addEventListener("keydown", function (e) { e.stopPropagation(); });   // typing must not trigger shortcuts
  s4.appendChild(_ui.nameIn);
  _btn(s4, "Save", function () { saveMaze(state, _ui.nameIn.value); _refreshList(); });
  _ui.loadSel = document.createElement("select"); s4.appendChild(_ui.loadSel);
  _btn(s4, "Load", function () { if (_ui.loadSel.value) loadMaze(state, _ui.loadSel.value); });
  _btn(s4, "Delete saved", function () { if (_ui.loadSel.value) { deleteMaze(_ui.loadSel.value); _refreshList(); } }, "warn");
  _refreshList();
}

function _refreshList() {
  var sel = _ui.loadSel; sel.innerHTML = "";
  listMazes().forEach(function (n) { var o = document.createElement("option"); o.textContent = n; sel.appendChild(o); });
}

function updateUI(state) {
  _ui.modeBtns.forEach(function (x) { x.b.classList.toggle("on", x.m === state.mode); });
  _ui.axes.classList.toggle("on", state.showAxes);
  _ui.live.classList.toggle("on", state.liveEnabled);
}

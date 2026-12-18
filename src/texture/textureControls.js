/*
 * texture/textureControls.js  [A3.1 Task 3 - Person 3]
 * T cycles: none > checker spherical > checker cylindrical > wood cylindrical > wood spherical.
 * I cycles the checker density (4 / 8 / 16 cells). Panel buttons do the same. Follows the U (per-object / all) switch.
 */
var _tc = { btns: [], dens: null, hint: null };

function _texStateIndex(t) {
  for (var i = 0; i < TEXTURE_STATES.length; i++) if (TEXTURE_STATES[i].mode === t.mode && (t.mode === 0 || TEXTURE_STATES[i].uvMode === t.uvMode)) return i;
  return 0;
}
function _setTexState(state, idx) {
  var t = editTargetTex(state);
  if (!t) { setMessage(state, "Per-object mode: select an obstacle first (or press U)", 2); return; }
  t.mode = TEXTURE_STATES[idx].mode; t.uvMode = TEXTURE_STATES[idx].uvMode;
  setMessage(state, "Texture: " + TEXTURE_STATES[idx].label, 1.5);
}
function _cycleDensity(state) {
  var t = editTargetTex(state); if (!t) return;
  t.cells = CHECKER_DENSITIES[(CHECKER_DENSITIES.indexOf(t.cells) + 1) % CHECKER_DENSITIES.length];
  setMessage(state, "Checker density: " + t.cells, 1.5);
}

function initTextureControls(state) {
  var p = document.getElementById("panel");
  var d = document.createElement("div"); d.className = "sec";
  var h = document.createElement("h3"); h.textContent = "Texture (T I)"; d.appendChild(h); p.appendChild(d);
  TEXTURE_STATES.forEach(function (s, i) {
    var b = document.createElement("button"); b.textContent = s.label;
    b.addEventListener("click", function () { _setTexState(state, i); b.blur(); });
    d.appendChild(b); _tc.btns.push(b);
  });
  _tc.dens = document.createElement("button"); _tc.dens.addEventListener("click", function () { _cycleDensity(state); _tc.dens.blur(); });
  d.appendChild(_tc.dens);
  window.addEventListener("keydown", function (e) {
    var t = e.target && e.target.tagName;
    if ((t === "INPUT" && e.target.type !== "range") || t === "TEXTAREA" || t === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "t") {
      var cur = editTargetTex(state);
      if (!cur) { setMessage(state, "Per-object mode: select an obstacle first (or press U)", 2); return; }
      _setTexState(state, (_texStateIndex(cur) + 1) % TEXTURE_STATES.length);
    } else if (k === "i") _cycleDensity(state);
  });
}

function updateTextureControls(state) {
  var t = editTargetTex(state), idx = t ? _texStateIndex(t) : -1;
  _tc.btns.forEach(function (b, i) { b.classList.toggle("on", i === idx); });
  _tc.dens.textContent = "Checker density: " + (t ? t.cells : "-") + " (I)";
}

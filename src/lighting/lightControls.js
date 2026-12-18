/*
 * lighting/lightControls.js  [A3.1 Task 2 - Person 2]
 * Keys: J markers, K one light / three lights, 7 8 9 toggle light 1/2/3, [ ] choose material parameter,
 *       - = decrease / increase it, U per-object <-> all-objects editing.
 * Side panel: light set, per-light toggles, marker toggle, and the SLIDER widgets for Ka, Kd, Ks and shininess
 * (the assignment's "scale widget" interaction), material presets.
 */
var _lc = { sliders: {}, readouts: {}, lightBtns: [], setBtns: {}, modeBtn: null, markerBtn: null, hint: null, presetBtns: [] };

function _lcSection(p, title) {
  var d = document.createElement("div"); d.className = "sec";
  var h = document.createElement("h3"); h.textContent = title; d.appendChild(h); p.appendChild(d); return d;
}
function _lcBtn(parent, text, fn, cls) {
  var b = document.createElement("button"); b.textContent = text; if (cls) b.className = cls;
  b.addEventListener("click", function () { fn(); b.blur(); }); parent.appendChild(b); return b;
}

function initLightControls(state) {
  setLightSet(state, "single");
  var p = document.getElementById("panel");

  var s1 = _lcSection(p, "Lights (J K 7 8 9)");
  _lc.setBtns.single = _lcBtn(s1, "1 light (K)", function () { setLightSet(state, "single"); });
  _lc.setBtns.multi = _lcBtn(s1, "3 lights (K)", function () { setLightSet(state, "multi"); });
  for (var i = 0; i < 3; i++) (function (i) { _lc.lightBtns.push(_lcBtn(s1, "", function () { toggleLight(state, i); })); })(i);
  _lc.markerBtn = _lcBtn(s1, "Show light markers (J)", function () { state.showLightMarkers = !state.showLightMarkers; });

  var s2 = _lcSection(p, "Optical properties");
  _lc.modeBtn = _lcBtn(s2, "", function () { state.material.perObject = !state.material.perObject; });
  _lc.hint = document.createElement("div"); _lc.hint.style.cssText = "font-size:11px;color:#f9a;min-height:14px"; s2.appendChild(_lc.hint);
  MATERIAL_PARAMS.forEach(function (pm, idx) {
    var row = document.createElement("div"); row.style.cssText = "display:flex;justify-content:space-between;font-size:11px;color:#9ab;margin-top:4px";
    var lab = document.createElement("span"); lab.textContent = pm.label; var ro = document.createElement("span"); row.appendChild(lab); row.appendChild(ro);
    var sl = document.createElement("input"); sl.type = "range"; sl.min = pm.min; sl.max = pm.max; sl.step = pm.step;
    sl.addEventListener("input", function () {
      var m = editTargetMaterial(state); if (m) m[pm.key] = parseFloat(sl.value);
    });
    sl.addEventListener("change", function () { sl.blur(); });
    sl.addEventListener("focus", function () { state.a31.paramIndex = idx; });
    s2.appendChild(row); s2.appendChild(sl);
    _lc.sliders[pm.key] = sl; _lc.readouts[pm.key] = ro; _lc.labels = _lc.labels || {}; _lc.labels[pm.key] = lab;
  });
  var pr = document.createElement("div"); pr.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:3px"; s2.appendChild(pr);
  Object.keys(MATERIAL_PRESETS).forEach(function (k) {
    _lcBtn(pr, k, function () { var m = editTargetMaterial(state); if (m) Object.assign(m, MATERIAL_PRESETS[k]); });
  });

  window.addEventListener("keydown", function (e) {
    var t = e.target && e.target.tagName;
    if (t === "INPUT" && e.target.type !== "range") return;
    if (t === "TEXTAREA" || t === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "j") state.showLightMarkers = !state.showLightMarkers;
    else if (k === "k") setLightSet(state, state.lightSet === "single" ? "multi" : "single");
    else if (k === "7" || k === "8" || k === "9") toggleLight(state, parseInt(k, 10) - 7);
    else if (k === "u") state.material.perObject = !state.material.perObject;
    else if (k === "[" || k === "]") {
      state.a31.paramIndex = (state.a31.paramIndex + (k === "]" ? 1 : MATERIAL_PARAMS.length - 1)) % MATERIAL_PARAMS.length;
      setMessage(state, "Selected: " + MATERIAL_PARAMS[state.a31.paramIndex].label + "  (- / = to change)", 2);
    } else if (k === "-" || k === "=" || k === "+") {
      var pm = MATERIAL_PARAMS[state.a31.paramIndex], m = editTargetMaterial(state);
      if (!m) { setMessage(state, "Per-object mode: select an obstacle first (or press U)", 2); return; }
      var d = (pm.key === "shininess" ? 8 : 0.05) * (k === "-" ? -1 : 1);
      m[pm.key] = Math.max(pm.min, Math.min(pm.max, Math.round((m[pm.key] + d) * 100) / 100));
    } else return;
    if (e.target && e.target.blur && t === "INPUT") e.target.blur();
  });
}

// Called every frame: keeps buttons / sliders in sync with the state.
function updateLightControls(state) {
  _lc.setBtns.single.classList.toggle("on", state.lightSet === "single");
  _lc.setBtns.multi.classList.toggle("on", state.lightSet === "multi");
  _lc.lightBtns.forEach(function (b, i) {
    var l = state.lights[i]; b.style.display = l ? "block" : "none";
    if (l) { b.textContent = (7 + i) + ": " + l.name + (l.on ? " ON" : " off"); b.classList.toggle("on", l.on); b.style.borderLeft = "6px solid rgb(" + l.color.map(function (c) { return Math.round(c * 255); }).join(",") + ")"; }
  });
  _lc.markerBtn.classList.toggle("on", state.showLightMarkers);
  _lc.modeBtn.textContent = state.material.perObject ? "Editing: selected object (U)" : "Editing: all objects (U)";
  var m = editTargetMaterial(state);
  _lc.hint.textContent = m ? "" : "Select an obstacle (click it)";
  MATERIAL_PARAMS.forEach(function (pm, idx) {
    var sl = _lc.sliders[pm.key];
    if (m && document.activeElement !== sl) sl.value = m[pm.key];
    sl.disabled = !m;
    _lc.readouts[pm.key].textContent = m ? (pm.key === "shininess" ? Math.round(m[pm.key]) : m[pm.key].toFixed(2)) : "-";
    _lc.labels[pm.key].style.color = idx === state.a31.paramIndex ? "#ffd866" : "";
  });
}

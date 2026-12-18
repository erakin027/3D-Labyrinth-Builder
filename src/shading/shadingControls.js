/*
 * shading/shadingControls.js  [A3.1 Task 1 - Person 1]
 * G toggles Gouraud <-> Phong (Gouraud is the default). Panel radio buttons + HUD line show the current model.
 */
var _sc = { gBtn: null, pBtn: null };

function setShading(state, mode) { state.shading = mode; }

function initShadingControls(state) {
  var p = document.getElementById("panel");
  var d = document.createElement("div"); d.className = "sec";
  var h = document.createElement("h3"); h.textContent = "Shading (G)"; d.appendChild(h); p.appendChild(d);
  _sc.gBtn = document.createElement("button"); _sc.gBtn.textContent = "Gouraud (per vertex)";
  _sc.pBtn = document.createElement("button"); _sc.pBtn.textContent = "Phong (per fragment)";
  _sc.gBtn.addEventListener("click", function () { setShading(state, "gouraud"); _sc.gBtn.blur(); });
  _sc.pBtn.addEventListener("click", function () { setShading(state, "phong"); _sc.pBtn.blur(); });
  d.appendChild(_sc.gBtn); d.appendChild(_sc.pBtn);
  window.addEventListener("keydown", function (e) {
    var t = e.target && e.target.tagName;
    if ((t === "INPUT" && e.target.type !== "range") || t === "TEXTAREA" || t === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "g") setShading(state, state.shading === "gouraud" ? "phong" : "gouraud");
    else if (k === "n") frameDemoObstacles(state);
  });
}

function updateShadingControls(state) {
  _sc.gBtn.classList.toggle("on", state.shading === "gouraud");
  _sc.pBtn.classList.toggle("on", state.shading === "phong");
}

// A3.1 status lines (top-right of the HUD canvas, drawn after drawHUD).
function drawA31HUD(state) {
  var ctx = _hud.ctx; if (!ctx) return;
  var w = _hud.canvas.clientWidth;
  var tex = state.tex.global, lines = [
    "Shading: " + state.shading.toUpperCase() + "  (G)",
    "Lights: " + (state.lightSet === "single" ? "point light only" : "point + fixed spot + tracking spot") + (state.showLightMarkers ? "" : "  (markers hidden)"),
    "Texture: " + (state.material.perObject ? "per object (T)" : TEXTURE_STATES[_texStateIndex(tex)].label + "  (T)")
  ];
  ctx.font = "12px sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "top";
  lines.forEach(function (l, i) {
    var tw = ctx.measureText(l).width + 12;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(w - 10 - tw, 30 + i * 19, tw, 18);
    ctx.fillStyle = "#fff"; ctx.fillText(l, w - 16, 33 + i * 19);
  });
  ctx.textAlign = "left";
}

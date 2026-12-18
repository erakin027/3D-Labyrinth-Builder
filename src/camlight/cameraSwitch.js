/*
 * camlight/cameraSwitch.js  [A3.2 Task 3 - Person 1]
 * Keys 4 / 5 / 6 = spectator / ball / room-top camera; R run (restart), P pause, , . slower / faster, Q colliders.
 * Adds a "Machine" section to the side panel with the same actions as buttons.
 */
var _cs = { btns: [], run: null, pause: null, speed: null, coll: null };
function initCameraSwitch(state) {
  var p = document.getElementById("panel");
  var sec = document.createElement("div"); sec.className = "sec"; var h = document.createElement("h3"); h.textContent = "Machine (R P , . Q)"; sec.appendChild(h); p.appendChild(sec);
  function btn(t, fn) { var b = document.createElement("button"); b.textContent = t; b.addEventListener("click", function () { fn(); b.blur(); }); sec.appendChild(b); return b; }
  [["4 Spectator", MODE_RGM_SPECTATOR], ["5 Ball cam", MODE_RGM_BALL], ["6 Room top", MODE_RGM_TOP]].forEach(function (m) { _cs.btns.push({ m: m[1], b: btn(m[0], function () { setMode(state, m[1]); }) }); });
  _cs.run = btn("Run / restart (R)", function () { startRGM(state); });
  _cs.pause = btn("Pause (P)", function () { state.rgm.paused = !state.rgm.paused; });
  _cs.speed = btn("Speed x1 (, .)", function () { changeRGMSpeed(state, 1); });
  _cs.coll = btn("Colliders (Q)", function () { state.rgm.showColliders = !state.rgm.showColliders; });
  window.addEventListener("keydown", function (e) {
    var t = e.target && e.target.tagName; if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "4") setMode(state, MODE_RGM_SPECTATOR); else if (k === "5") setMode(state, MODE_RGM_BALL); else if (k === "6") setMode(state, MODE_RGM_TOP);
    else if (k === "r") startRGM(state); else if (k === "p") state.rgm.paused = !state.rgm.paused;
    else if (k === ",") changeRGMSpeed(state, -1); else if (k === ".") changeRGMSpeed(state, 1);
    else if (k === "q") state.rgm.showColliders = !state.rgm.showColliders;
  });
}
var RGM_SPEEDS = [0.25, 0.5, 1, 2, 4];
function changeRGMSpeed(state, d) { var i = Math.max(0, Math.min(RGM_SPEEDS.length - 1, RGM_SPEEDS.indexOf(state.rgm.speed) + d)); state.rgm.speed = RGM_SPEEDS[i]; }
function updateCameraSwitch(state) {
  _cs.btns.forEach(function (x) { x.b.classList.toggle("on", x.m === state.mode); });
  _cs.pause.classList.toggle("on", state.rgm.paused); _cs.speed.textContent = "Speed x" + state.rgm.speed + "  (, .)";
  _cs.coll.classList.toggle("on", state.rgm.showColliders);
}

// hooks called by main.js / hud.js / input.js
function initRGMLights(state) { setLightSet(state, "multi"); initCameraSwitch(state); }
function updateCameras(state, dt) { updateCameraSwitch(state); }
function drawRGMStatus(state) { drawRGMHud(state); }
function rgmKey(state, e) { return false; }   // keys are handled by the listener in initCameraSwitch

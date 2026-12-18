/*
 * hud.js  [Set 3]
 * 2D overlay on the #hud canvas: mode label, speed bar (Player), messages, red flash, hints, help.
 */
var _hud = { ctx: null, canvas: null };

function _hudInit() {
  _hud.canvas = document.getElementById("hud");
  _hud.ctx = _hud.canvas.getContext("2d");
}

function _wrap(ctx, text, x, y, maxW, lh) {
  var words = text.split(" "), line = "";
  words.forEach(function (w) {
    var t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t;
  });
  ctx.fillText(line, x, y);
  return y + lh;
}

var HELP_LINES = {
  all: ["1/2/3 or M: Top / World / Player view     A: axes     V: validate path     H: close help     C: reset cameras     L: live obstacles"],
  1: ["TOP (true top-down view): left-click/drag = build wall, click wall = erase, drag player / obstacle / gold star (end) = move",
      "Right-drag on selected obstacle = spin    Wheel = scale selected obstacle (or zoom)    Middle-drag = pan    Delete = remove selected"],
  2: ["WORLD: left-drag = orbit    click+drag obstacle = move it on the floor    Right-drag = trackball rotate (selected obstacle or camera)",
      "Wheel = scale selected obstacle (or zoom)    X/x Y/y Z/z = rotate selected by 5 deg"],
  4: ["MACHINE: R run/restart  P pause  , . speed  4 5 6 cameras (spectator, ball, top)  7 8 9 lights  Q colliders"],
  5: ["MACHINE: R run/restart  P pause  , . speed  4 5 6 cameras (spectator, ball, top)  7 8 9 lights  Q colliders"],
  6: ["MACHINE: R run/restart  P pause  , . speed  4 5 6 cameras (spectator, ball, top)  7 8 9 lights  Q colliders"],
  3: ["PLAYER: Up/Down = faster/slower (negative = reverse)    Left/Right = turn    Space = brake    B = turn back    left-drag = look around"]
};

function drawHUD(state) {
  var cv = _hud.canvas || (_hudInit(), _hud.canvas), ctx = _hud.ctx;
  var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  var fx = state.effects, t = state.time;

  if (state.mode === MODE_PLAY && fx.blockedUntil > t) {   // red flash when blocked by an obstacle
    ctx.fillStyle = "rgba(255,0,0," + (0.35 * Math.min(1, (fx.blockedUntil - t) / 1.5)).toFixed(3) + ")";
    ctx.fillRect(0, 0, w, h);
  }
  if (state.mode === MODE_PLAY && fx.reachedEnd) {          // golden tint at the end
    ctx.fillStyle = "rgba(255,210,40,0.18)"; ctx.fillRect(0, 0, w, h);
  }

  ctx.font = "bold 15px sans-serif"; ctx.textBaseline = "top";
  var label = ["", "TOP VIEW (design)", "WORLD VIEW (3D)", "PLAYER VIEW", "SPECTATOR CAMERA (4)", "BALL CAMERA (5)", "MACHINE TOP VIEW (6)"][state.mode];
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(10, 10, ctx.measureText(label).width + 16, 26);
  ctx.fillStyle = "#fff"; ctx.fillText(label, 18, 15);

  var y = 44;
  ctx.font = "13px sans-serif";
  var n = state.obstacles.length;
  var info = "Obstacles " + n + "/" + MAX_OBSTACLES + (n < MIN_OBSTACLES ? "  (need at least " + MIN_OBSTACLES + ")" : "");
  ctx.fillStyle = n < MIN_OBSTACLES ? "#ff8a70" : "#cfe";
  ctx.fillText(info, 12, y); y += 18;
  if (state.pathValid !== null) {
    ctx.fillStyle = state.pathValid ? "#7f7" : "#f77";
    ctx.fillText(state.pathValid ? "Path: valid" : "Path: BLOCKED", 12, y); y += 18;
  }

  if (state.mode === MODE_PLAY) {   // speed bar
    var bx = 12, by = h - 34, bw = 200, bh = 14, sp = state.player.speed;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(bx - 6, by - 22, bw + 12, bh + 32);
    ctx.fillStyle = "#fff"; ctx.fillText("Speed " + sp.toFixed(1), bx, by - 18);
    ctx.strokeStyle = "#999"; ctx.strokeRect(bx, by, bw, bh);
    var zero = bx + bw * (-SPEED_MIN) / (SPEED_MAX - SPEED_MIN), x = bx + bw * (sp - SPEED_MIN) / (SPEED_MAX - SPEED_MIN);
    ctx.fillStyle = sp >= 0 ? "#4c8" : "#e84"; ctx.fillRect(Math.min(zero, x), by + 1, Math.abs(x - zero), bh - 2);
    ctx.fillStyle = "#fff"; ctx.fillRect(zero - 1, by - 2, 2, bh + 4);
  }

  if (fx.message && fx.messageUntil > t) {   // message banner
    ctx.font = "bold 16px sans-serif";
    var mw = Math.min(w - 40, ctx.measureText(fx.message).width + 30);
    ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect((w - mw) / 2, h - 80, mw, 36);
    ctx.fillStyle = /Obstacle|NO valid|blocking/.test(fx.message) ? "#ff9a80" : "#fff";
    ctx.textAlign = "center"; ctx.fillText(fx.message, w / 2, h - 71, mw - 20); ctx.textAlign = "left";
  }
  if (!state.showHelp) { ctx.font = "12px sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.textAlign = "right"; ctx.fillText("H = help", w - 12, 12); ctx.textAlign = "left"; }

  drawRGMStatus(state);   // [A3.2]
  if (state.showHelp) {
    ctx.fillStyle = "rgba(0,0,0,0.78)"; ctx.fillRect(40, 70, w - 80, 190);
    ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif";
    var yy = 82;
    HELP_LINES.all.concat(HELP_LINES[state.mode]).forEach(function (l) { yy = _wrap(ctx, l, 56, yy, w - 112, 18) + 6; });
  }
}

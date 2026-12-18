/*
 * player.js  [Set 3]
 * The player: speed-based movement (translation amount per frame = speed*dt), turning, mouse look,
 * collision with walls and obstacles, and the start/end effects state read by the renderer.
 */

var _MOVE_STEP = 0.2;   // max distance per sub-step (prevents tunnelling)

// Put the player on the start cell, facing the first open direction, speed 0.
function resetPlayer(state) {
  var p = state.player, c = cellCenter(state.start.r, state.start.c);
  p.pos = [c[0], EYE_H, c[2]];
  var dirs = [[0, 1, -Math.PI / 2], [1, 0, Math.PI], [0, -1, Math.PI / 2], [-1, 0, 0]], yaw = -Math.PI / 2;   // E, S, W, N
  for (var i = 0; i < 4; i++) if (!isWall(state, state.start.r + dirs[i][0], state.start.c + dirs[i][1])) { yaw = dirs[i][2]; break; }
  p.quat = quat.fromYawPitch(yaw, 0);
  p.speed = 0;
  var fx = state.effects;
  fx.aheadCell = null; fx.aheadKind = "free"; fx.blockedUntil = 0; fx.reachedEnd = false; fx.message = ""; fx.messageUntil = 0;
}

function setSpeed(state, delta) { state.player.speed = Math.max(SPEED_MIN, Math.min(SPEED_MAX, state.player.speed + delta)); }
function brake(state) { state.player.speed = 0; }

// Turn about the vertical axis (positive = left).
function turnPlayer(state, yawDelta) {
  state.player.quat = quat.normalize(quat.multiply(quat.fromAxisAngle([0, 1, 0], yawDelta), state.player.quat));
}
function turnBack(state) { turnPlayer(state, Math.PI); }

// dq: world-space trackball rotation. Drag right = look right, drag up = look up; then remove roll.
function applyLookDrag(state, dq) {
  var q = quat.normalize(quat.multiply(quat.conjugate(dq), state.player.quat));
  var yp = quat.toYawPitch(q), lim = 80 * Math.PI / 180;
  state.player.quat = quat.fromYawPitch(yp.yaw, Math.max(-lim, Math.min(lim, yp.pitch)));
}

// Push the circle (pos, radius R) out of every wall box around it.
function _collideWalls(state, pos, R) {
  var c0 = Math.floor(pos[0] / CELL), r0 = Math.floor(pos[2] / CELL);
  for (var pass = 0; pass < 2; pass++) for (var r = r0 - 1; r <= r0 + 1; r++) for (var c = c0 - 1; c <= c0 + 1; c++) {
    if (!isWall(state, r, c)) continue;
    var minx = c * CELL, maxx = minx + CELL, minz = r * CELL, maxz = minz + CELL;
    var qx = Math.max(minx, Math.min(pos[0], maxx)), qz = Math.max(minz, Math.min(pos[2], maxz));
    var dx = pos[0] - qx, dz = pos[2] - qz, d = Math.hypot(dx, dz);
    if (d >= R) continue;
    if (d > 1e-9) { pos[0] = qx + dx / d * R; pos[2] = qz + dz / d * R; }
    else {   // centre inside the box: leave through the nearest face
      var m = [pos[0] - minx, maxx - pos[0], pos[2] - minz, maxz - pos[2]], i = m.indexOf(Math.min.apply(null, m));
      if (i === 0) pos[0] = minx - R; else if (i === 1) pos[0] = maxx + R; else if (i === 2) pos[2] = minz - R; else pos[2] = maxz + R;
    }
  }
}

// [A3.2] Solid parts of the machine (world-space boxes, state.openSpaces[i].solids) push the player out like walls.
function _collideSolids(state, pos, R) {
  state.openSpaces.forEach(function (os) {
    (os.solids || []).forEach(function (s) {
      var qx = Math.max(s.x0, Math.min(pos[0], s.x1)), qz = Math.max(s.z0, Math.min(pos[2], s.z1));
      var dx = pos[0] - qx, dz = pos[2] - qz, d = Math.hypot(dx, dz);
      if (d >= R) return;
      if (d > 1e-9) { pos[0] = qx + dx / d * R; pos[2] = qz + dz / d * R; }
      else { var m = [pos[0] - s.x0, s.x1 - pos[0], pos[2] - s.z0, s.z1 - pos[2]], k = m.indexOf(Math.min.apply(null, m));
        if (k === 0) pos[0] = s.x0 - R; else if (k === 1) pos[0] = s.x1 + R; else if (k === 2) pos[2] = s.z0 - R; else pos[2] = s.z1 + R; }
    });
  });
}

// Obstacles are solid circles; touching one stops the player and shows the "turn back" message.
function _collideObstacles(state, pos) {
  var hit = false;
  state.obstacles.forEach(function (o) {
    var dx = pos[0] - o.position[0], dz = pos[2] - o.position[2], d = Math.hypot(dx, dz), R = obstacleRadius(o) + PLAYER_RADIUS;
    if (d < R) {
      if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
      pos[0] = o.position[0] + dx / d * R; pos[2] = o.position[2] + dz / d * R; hit = true;
    }
  });
  return hit;
}

function _classifyCell(state, r, c) {
  if (r === state.end.r && c === state.end.c) return "end";
  if (r === state.start.r && c === state.start.c) return "start";
  if (isWall(state, r, c)) return "wall";
  var p = cellCenter(r, c);
  var blocked = state.obstacles.some(function (o) { return Math.hypot(p[0] - o.position[0], p[2] - o.position[2]) < obstacleRadius(o) + 0.5 * CELL; });
  return blocked ? "obstacle" : "free";
}

// One frame of player movement: translation per iteration = speed * dt.
function updatePlayer(state, dt) {
  var p = state.player, fx = state.effects;
  var f = quat.rotateVec(p.quat, [0, 0, -1]), fl = Math.hypot(f[0], f[2]) || 1, fdx = f[0] / fl, fdz = f[2] / fl;

  if (!fx.reachedEnd && p.speed !== 0) {
    var step = p.speed * dt, n = Math.max(1, Math.ceil(Math.abs(step) / _MOVE_STEP)), sub = step / n, hitObstacle = false;
    for (var i = 0; i < n; i++) {
      p.pos[0] += fdx * sub; p.pos[2] += fdz * sub;
      _collideWalls(state, p.pos, PLAYER_RADIUS); _collideSolids(state, p.pos, PLAYER_RADIUS);
      if (_collideObstacles(state, p.pos)) { hitObstacle = true; _collideWalls(state, p.pos, PLAYER_RADIUS); }
    }
    if (hitObstacle) {
      p.speed = 0;
      fx.blockedUntil = state.time + 1.5;
      setMessage(state, "Obstacle! Turn back (B) and retrace your steps.", 3);
    }
  } else if (_collideObstacles(state, p.pos)) {      // a moving obstacle pushed into a standing player
    _collideWalls(state, p.pos, PLAYER_RADIUS);
    fx.blockedUntil = state.time + 1.5;
    setMessage(state, "An obstacle is blocking you! Turn back (B).", 3);
  }
  p.pos[1] = EYE_H;

  // tile directly ahead (read by the renderer)
  var a = worldToCell(p.pos[0] + fdx * CELL, p.pos[2] + fdz * CELL);
  fx.aheadCell = inGrid(state, a.r, a.c) ? a : null;
  fx.aheadKind = fx.aheadCell ? _classifyCell(state, a.r, a.c) : "wall";

  // reached the end cell?
  var e = cellCenter(state.end.r, state.end.c);
  if (!fx.reachedEnd && Math.hypot(p.pos[0] - e[0], p.pos[2] - e[2]) < 0.8) {
    fx.reachedEnd = true; p.speed = 0;
    setMessage(state, "You reached the end of the labyrinth!  (press 1 to design again)", Infinity);
  }
}

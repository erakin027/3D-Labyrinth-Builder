/*
 * transform.js  [Set 2]
 * Obstacle transformations (translate / rotate / scale) and their model matrix, plus the
 * "live" behaviours (spinning, patrolling). Same API idea as A1 (translateObject, rotateObject,
 * scaleObject), now in 3D.
 */

var PATROL_REACH = 2;          // a patrolling obstacle walks at most this many cells either side of its start cell
var PATROL_TURN_RATE = 3.0;    // rad/s: how fast a patrolling obstacle turns round at the end of its beat
var SPIN_RATE = 90;            // deg/s for spinning obstacles

// Model matrix M = T(position) * R(quat) * S(base * scale).
// Scale first (about the mesh centre, which is the local origin), then rotate in place, then place.
function getObstacleModelMatrix(o) {
  var s = obstacleBaseSize(o) * o.scale;
  return mat4.multiply(mat4.translation(o.position[0], o.position[1], o.position[2]),
         mat4.multiply(mat4.fromQuat(o.quat), mat4.scaling(s, s, s)));
}

// Put the obstacle's lowest local point on the floor for its current scale.
function restOnFloor(o) {
  o.position[1] = -meshBounds(o.meshKey).min[1] * obstacleBaseSize(o) * o.scale;
}

function translateObstacle(o, dx, dz) { o.position[0] += dx; o.position[2] += dz; }

// dq: world-space delta rotation; pre-multiply so the object turns relative to the screen.
function rotateObstacle(o, dq) { o.quat = quat.normalize(quat.multiply(dq, o.quat)); }

function scaleObstacle(o, factor) {
  o.scale = Math.max(SCALE_MIN, Math.min(SCALE_MAX, o.scale * factor));
  restOnFloor(o);
}

// ---- live obstacles ------------------------------------------------------------------------
// Give the obstacle its default behaviour (from OBSTACLE_TYPES): 'spin' or 'patrol'.
// Call again after the obstacle has been moved so the patrol beat follows it.
function setupLive(state, o) {
  var kind = obstacleType(o.meshKey).live;
  if (kind === 'spin') { o.live = { type: 'spin', axis: [0, 1, 0], rate: SPIN_RATE }; return; }
  if (kind !== 'patrol') { o.live = null; return; }

  // Patrol along the longer free straight line (row or column) through the obstacle's cell.
  var c = worldToCell(o.position[0], o.position[2]), best = null;
  [[0, 1], [1, 0]].forEach(function (d) {
    var lo = 0, hi = 0;
    while (lo < PATROL_REACH && !isWall(state, c.r - d[0] * (lo + 1), c.c - d[1] * (lo + 1))) lo++;
    while (hi < PATROL_REACH && !isWall(state, c.r + d[0] * (hi + 1), c.c + d[1] * (hi + 1))) hi++;
    if (!best || lo + hi > best.len) best = { len: lo + hi, a: cellCenter(c.r - d[0] * lo, c.c - d[1] * lo), b: cellCenter(c.r + d[0] * hi, c.c + d[1] * hi) };
  });
  var a = [best.a[0], best.a[2]], b = [best.b[0], best.b[2]];
  var dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz, t = 0;
  if (len2 > 1e-9) t = Math.max(0, Math.min(1, ((o.position[0] - a[0]) * dx + (o.position[2] - a[1]) * dz) / len2));
  var f = quat.rotateVec(o.quat, [0, 0, -1]);      // current heading, so a rotated obstacle keeps facing the same way
  o.live = { type: 'patrol', a: a, b: b, speed: 0.8, t: t, dir: 1, yaw: Math.atan2(-f[0], -f[2]) };
  o.position[0] = a[0] + dx * t; o.position[2] = a[1] + dz * t;
}

function _wrapPi(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

// Spin in place, or patrol between two points: walk to one end, turn round, walk back.
// Translation and rotation are applied per frame (speed * dt, rate * dt).
function updateLiveObstacles(state, dt) {
  state.obstacles.forEach(function (o) {
    if (!o.live || state.draggingId === o.id) return;
    var L = o.live;
    if (L.type === "spin") {
      rotateObstacle(o, quat.fromAxisAngle(L.axis, L.rate * Math.PI / 180 * dt));
    } else if (L.type === "patrol") {
      var dx = L.b[0] - L.a[0], dz = L.b[1] - L.a[1], len = Math.hypot(dx, dz);
      if (len < 1e-6) return;
      if (L.dir === undefined) L.dir = 1;
      if (L.t === undefined) L.t = 0;
      if (L.yaw === undefined) L.yaw = 0;
      // heading (same convention as the player: yaw 0 looks down -Z) towards the end it is walking to
      var want = Math.atan2(-L.dir * dx, -L.dir * dz), diff = _wrapPi(want - L.yaw);
      if (Math.abs(diff) > 0.02) {                       // still turning round: stand and rotate in place
        var step = Math.max(-PATROL_TURN_RATE * dt, Math.min(PATROL_TURN_RATE * dt, diff));
        L.yaw += step;
        rotateObstacle(o, quat.fromAxisAngle([0, 1, 0], step));
        return;
      }
      L.t += L.dir * L.speed * dt / len;
      if (L.t >= 1) { L.t = 1; L.dir = -1; } else if (L.t <= 0) { L.t = 0; L.dir = 1; }
      o.position[0] = L.a[0] + dx * L.t;
      o.position[2] = L.a[1] + dz * L.t;
    }
  });
}

/*
 * maze.js  [Set 3]
 * Maze queries and path validation (breadth-first search from start to end).
 */

// 4-connected neighbours of (r,c) that are inside the grid and not walls.
function neighbours(state, r, c) {
  var out = [], d = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (var i = 0; i < 4; i++) {
    var nr = r + d[i][0], nc = c + d[i][1];
    if (!isWall(state, nr, nc)) out.push({ r: nr, c: nc });
  }
  return out;
}

// Distance from point (px,pz) to the segment a-b (both [x,z]).
function _distToSegment(px, pz, a, b) {
  var dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  var t = l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}

// A cell is blocked if it is a wall or an obstacle covers its centre (obstacle radius + player radius).
// A patrolling obstacle covers its whole beat, so a path that avoids it is safe whenever it walks.
function cellBlocked(state, r, c) {
  if (isWall(state, r, c)) return true;
  var p = cellCenter(r, c);
  return state.obstacles.some(function (o) {
    var L = o.live, reach = obstacleRadius(o) + PLAYER_RADIUS;
    if (L && L.type === "patrol") return _distToSegment(p[0], p[2], L.a, L.b) < reach;
    return Math.hypot(p[0] - o.position[0], p[2] - o.position[2]) < reach;
  });
}

// BFS start -> end over unblocked cells. Sets state.pathCells / pathValid and returns {valid, path}.
function validatePath(state) {
  var s = state.start, e = state.end, cols = state.grid.cols;
  var parent = {}, key = function (r, c) { return r * cols + c; };
  var queue = [{ r: s.r, c: s.c }], found = false;
  parent[key(s.r, s.c)] = -1;
  while (queue.length && !found) {
    var cur = queue.shift();
    if (cur.r === e.r && cur.c === e.c) { found = true; break; }
    neighbours(state, cur.r, cur.c).forEach(function (n) {
      if (parent[key(n.r, n.c)] === undefined && !cellBlocked(state, n.r, n.c)) {
        parent[key(n.r, n.c)] = key(cur.r, cur.c);
        queue.push(n);
      }
    });
  }
  var path = null;
  if (found && !cellBlocked(state, s.r, s.c)) {
    path = [];
    for (var k = key(e.r, e.c); k !== -1; k = parent[k]) path.unshift({ r: Math.floor(k / cols), c: k % cols });
  }
  state.pathCells = path;
  state.pathValid = !!path;
  setMessage(state, path ? "Path found: " + path.length + " cells (no obstacle blocks it)"
                         : "NO valid path from start to end! Open a route or move an obstacle.", 4);
  return { valid: !!path, path: path };
}

function obstacleCountOk(state) {
  return state.obstacles.length >= MIN_OBSTACLES && state.obstacles.length <= MAX_OBSTACLES;
}

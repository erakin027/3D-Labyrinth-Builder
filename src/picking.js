/*
 * picking.js  [Set 2]
 * Object picking. Generalises A1's inverse-matrix picking from a 2D point to a 3D ray:
 * the mouse pixel becomes a world ray, which is carried into each obstacle's local space with
 * the inverse model matrix and tested against the local bounding box (slab test).
 */

function _aspect(canvas) { return canvas.width / canvas.height; }

// Pixel (x,y) (canvas coordinates) -> world ray {origin, dir}; dir is NOT normalised.
function screenToRay(x, y, canvas, state) {
  var cam = getViewProj(state, _aspect(canvas));
  var inv = mat4.invert(mat4.multiply(cam.proj, cam.view));
  var nx = 2 * x / canvas.width - 1, ny = 1 - 2 * y / canvas.height;
  var a = mat4.transformPoint(inv, [nx, ny, -1]), b = mat4.transformPoint(inv, [nx, ny, 1]);
  return { origin: a, dir: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] };
}

// Intersection of the ray with the horizontal plane y = yPlane (null if parallel).
function rayHitGround(ray, yPlane) {
  var y0 = yPlane === undefined ? 0 : yPlane;
  if (Math.abs(ray.dir[1]) < 1e-9) return null;
  var t = (y0 - ray.origin[1]) / ray.dir[1];
  return [ray.origin[0] + ray.dir[0] * t, y0, ray.origin[2] + ray.dir[2] * t];
}

// Ray vs obstacle meshes (World view). Returns the nearest hit obstacle or null.
function pickObstacle(state, x, y, canvas) {
  var ray = screenToRay(x, y, canvas, state), best = null, bestT = Infinity;
  state.obstacles.forEach(function (o) {
    var inv = mat4.invert(getObstacleModelMatrix(o));
    if (!inv) return;
    var ol = mat4.transformPoint(inv, ray.origin), dl = mat4.transformDir(inv, ray.dir);
    var b = meshBounds(o.meshKey), tmin = -Infinity, tmax = Infinity, hit = true;
    for (var i = 0; i < 3; i++) {
      if (Math.abs(dl[i]) < 1e-12) { if (ol[i] < b.min[i] || ol[i] > b.max[i]) hit = false; continue; }
      var t1 = (b.min[i] - ol[i]) / dl[i], t2 = (b.max[i] - ol[i]) / dl[i];
      tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
    }
    if (hit && tmax >= Math.max(tmin, 0) && tmin < bestT) { bestT = tmin; best = o; }
  });
  return best;
}

// Top view: pick what is under the pointer -> {kind:'obstacle',id} | {kind:'start'} | {kind:'end'} | null.
// Obstacles are tested with the same ray / inverse-model-matrix test as in World view (the top camera's rays
// are vertical); the player figure and the end star are small discs on the floor.
function pickMarker(state, x, y, canvas) {
  var g = rayHitGround(screenToRay(x, y, canvas, state), 0);
  if (!g) return null;
  var ob = pickObstacle(state, x, y, canvas);
  if (ob) return { kind: "obstacle", id: ob.id };
  var p = state.player;
  if (Math.hypot(g[0] - p.pos[0], g[2] - p.pos[2]) <= 0.75) return { kind: "start" };
  var e = cellCenter(state.end.r, state.end.c);
  if (Math.hypot(g[0] - e[0], g[2] - e[2]) <= 0.8) return { kind: "end" };
  return null;
}

// Pixel -> grid cell {r,c} (floor plane), or null if outside the maze.
function screenToCell(state, x, y, canvas) {
  var g = rayHitGround(screenToRay(x, y, canvas, state), 0);
  if (!g) return null;
  var c = worldToCell(g[0], g[2]);
  return inGrid(state, c.r, c.c) ? c : null;
}

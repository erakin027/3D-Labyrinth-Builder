/*
 * shading/demoScene.js  [A3.1 Model and UI - Person 1]
 * The assignment asks for TWO obstacles "large enough to show lighting effects". We use the Stanford Bunny and the
 * Stanford Armadillo: they are put side by side in a small open demo room cut into the default maze (rows 4-6), enlarged, and the World
 * camera is framed on them (key N). The lights of lights.js are laid out around their centre.
 */
function setupDemoScene(state) {
  var picks = ["bunny", "armadillo"], cells = [[5, 3], [5, 5]];
  state.a31.demoIds = [];
  // open a small demo room (rows 4-6, columns 2-6) in the default maze so the camera can see the objects and the lights
  // reach the floor; this only removes walls, so every path that existed before still exists
  for (var r = 4; r <= 6; r++) for (var c = 2; c <= 6; c++) setCell(state, r, c, 0);
  picks.forEach(function (key, i) {
    var o = state.obstacles.filter(function (q) { return q.meshKey === key; })[0];
    if (!o) { o = createObstacle(key, cells[i][0], cells[i][1]); state.obstacles.push(o); }
    var c = cellCenter(cells[i][0], cells[i][1]);
    o.position[0] = c[0]; o.position[2] = c[2]; o.scale = 1.5; o.live = null;
    restOnFloor(o);
    state.a31.demoIds.push(o.id);
  });
  state.mode = MODE_WORLD;
  frameDemoObstacles(state);
}

function frameDemoObstacles(state) {
  var objs = state.obstacles.filter(function (o) { return state.a31.demoIds.indexOf(o.id) >= 0; });
  if (!objs.length) return;
  var cx = 0, cz = 0; objs.forEach(function (o) { cx += o.position[0] / objs.length; cz += o.position[2] / objs.length; });
  state.cam.world = { quat: quat.fromAxisAngle([1, 0, 0], -66 * Math.PI / 180), dist: 9.5, target: [cx, 0.8, cz + 0.2] };
  if (state.mode === MODE_TOP) state.cam.top = { zoom: 2.2, center: [cx, 0, cz] };
}

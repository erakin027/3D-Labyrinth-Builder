/*
 * scene/sceneGraph.js  [A3.2 Task 1 - Person 3]
 * Builds the complete graph (World > MazeRoot / PlayerRoot / OpenSpace1 > ... see rgm/rgmBuild.js), registers every node
 * by name in state.rgm.nodes, and updates it once per frame: constraints first, then all world matrices.
 */
function buildSceneGraph(state) {
  var world = new SceneNode("World");
  var maze = world.add(new SceneNode("MazeRoot"));
  var obsRoot = maze.add(new SceneNode("ObstacleRoot"));
  state.obstacles.forEach(function (o) {            // the A2 obstacles are mirrored into the graph (their pose is read from the A2 object)
    var n = obsRoot.add(new SceneNode("Obstacle_" + o.id));
    n.userData.ref = o;
    followConstraint(n, function () { return { pos: o.position, quat: o.quat }; });
  });
  var playerRoot = world.add(new SceneNode("PlayerRoot"));
  var body = playerRoot.add(new SceneNode("PlayerBody"));
  followConstraint(body, function () { return { pos: [state.player.pos[0], 0, state.player.pos[2]], quat: quat.fromYawPitch(quat.toYawPitch(state.player.quat).yaw, 0) }; });
  var eye = body.add(new SceneNode("PlayerEye", { pos: [0, EYE_H, 0] }));
  state.openSpaces.forEach(function (os) { buildOpenSpaceNodes(state, world, os); });
  state.graph = world;
  state.rgm.nodes = {};
  world.traverse(function (n) { state.rgm.nodes[n.name] = n; });
  world.updateWorld(null);
  return world;
}

function updateSceneGraph(state, dt) {
  var g = state.graph; if (!g) return;
  g.traverse(function (n) { for (var i = 0; i < n.constraints.length; i++) n.constraints[i](n, dt); });
  g.updateWorld(null);
}

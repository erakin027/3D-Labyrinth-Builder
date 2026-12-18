/*
 * camlight/rgmLights.js  [A3.2 Task 2 - Person 1]
 * Three coloured, toggleable lights, each owned by a graph node (LightRig children), so their world positions come from the graph:
 *   1  warm POINT light over the machine         (PointLightNode)       key 7
 *   2  cool FIXED spotlight from the entrance side aimed at the seesaw  (FixedSpotNode)   key 8
 *   3  green TRACKING spotlight that follows state.rgm.activeNode (lookAtConstraint on TrackSpotNode)   key 9
 * Overrides setLightSet from A3.1 (K: all three / only the point light).
 */
function setLightSet(state, name) {
  state.lights = [
    makePoint(0, "Warm point", [19, 3.4, 12], [1.0, 0.62, 0.3], 0.02),
    makeSpot(1, "Blue fixed spot", [23.5, 4.2, 18.2], [21.9, 0.5, 14.3], [0.35, 0.6, 1.0], 12, 22, 0.012),
    makeSpot(2, "Green tracking spot", [16, 4.6, 16], [17, 0.5, 14], [0.4, 1.0, 0.5], 9, 16, 0.012)
  ];
  if (name === "single") { state.lights[1].on = false; state.lights[2].on = false; }
  state.lightSet = name;
  if (state.graph) _bindLightNodes(state);
}
function _bindLightNodes(state) {
  var n = state.rgm.nodes, track = n.TrackSpotNode;
  if (track && !track.userData.bound) {
    track.userData.bound = true;
    lookAtConstraint(track, function () { var a = state.rgm.activeNode; return a ? a.worldPos() : [state.openSpaces[0].origin[0], 0.4, state.openSpaces[0].origin[2]]; }, 5);
  }
}
function updateLights(state) {
  if (!state.graph || !state.lights.length) return;
  var n = state.rgm.nodes, map = [["PointLightNode", 0], ["FixedSpotNode", 1], ["TrackSpotNode", 2]];
  _bindLightNodes(state);
  map.forEach(function (m) {
    var node = n[m[0]], l = state.lights[m[1]]; if (!node || !l) return;
    l.pos = node.worldPos();
    if (m[1] === 1) { var t = n.SeesawPivot ? n.SeesawPivot.worldPos() : [0, 0.5, 0]; l.dir = vec3.normalize(vec3.sub([t[0], 0.6, t[2]], l.pos)); }
    if (m[1] === 2) l.dir = node.userData.aim.slice();
  });
}

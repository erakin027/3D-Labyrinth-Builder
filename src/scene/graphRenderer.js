/*
 * scene/graphRenderer.js  [A3.2 Task 1 - Person 3]
 * Draws every visible mesh node of the scene graph with its world matrix through the A3.1 lit pipeline
 * (Gouraud/Phong, Blinn-Phong lights, materials and textures all apply to the machine parts).
 */
function renderSceneGraph(state, vp) {
  var g = state.graph; if (!g) return;
  g.traverse(function (n) {
    if (!n.mesh || !n.visible) return;
    drawLitMesh(n.mesh, n.world, vp, n.tint, n.material || MAZE_MATERIAL, n.tex);
  });
  if (state.rgm.showColliders) drawColliders(state, vp);
}

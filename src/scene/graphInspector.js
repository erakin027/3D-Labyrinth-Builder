/*
 * scene/graphInspector.js  [A3.2 Task 1 - Person 3]
 * Key O: overlay with the live scene-graph tree (indentation = depth), the node the RGM is currently working on
 * highlighted. Small repeated parts (teeth, rails, legs, lips) are folded into a counter to keep the list short.
 */
function drawGraphInspector(state) {
  if (!state.rgm.showGraph || !state.graph) return;
  var ctx = _hud.ctx, h = _hud.canvas.clientHeight, lines = [], hidden = 0, maxDepth = 0, count = 0;
  var skip = /Tooth|Lip|Rail|Leg|Post|Axle|Bucket(Base)/;
  state.graph.traverse(function (n, d) {
    count++; maxDepth = Math.max(maxDepth, d);
    if (skip.test(n.name)) { hidden++; return; }
    if (/^Domino_(?!1_|11_)/.test(n.name) && n.name !== "Domino_2_Hinge") { hidden++; return; }
    lines.push({ t: new Array(d + 1).join("  ") + (d ? "|- " : "") + n.name, active: n === state.rgm.activeNode || (state.rgm.activeNode && state.rgm.activeNode.parent === n && false) });
  });
  ctx.font = "11px monospace"; ctx.textAlign = "left"; ctx.textBaseline = "top";
  var lh = 13, maxLines = Math.floor((h - 80) / lh), shown = lines.slice(0, maxLines);
  ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(8, 74, 330, shown.length * lh + 34);
  ctx.fillStyle = "#9cf"; ctx.fillText("SCENE GRAPH  (" + count + " nodes, depth " + (maxDepth + 1) + ", " + hidden + " small parts folded)", 14, 80);
  shown.forEach(function (l, i) { ctx.fillStyle = l.active ? "#ffd866" : "#dfe6f0"; ctx.fillText(l.t + (l.active ? "   <== active" : ""), 14, 96 + i * lh); });
}

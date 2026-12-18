/*
 * mazeMesh.js  [Set 3]
 * buildMazeVertices(state): the whole maze (floor tiles + wall blocks) as ONE vertex array in the
 * shared format [pos3, normal3, colour3], gl.TRIANGLES. Faces hidden between two walls are skipped.
 * Set 1's renderer uploads it and rebuilds it only when state.mazeVersion changes.
 */

function _pushQuad(out, a, b, c, d, n, col) {   // quad a,b,c,d (counter-clockwise from outside) -> 2 triangles
  [a, b, c, a, c, d].forEach(function (p) { out.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]); });
}

function buildMazeVertices(state) {
  var g = state.grid, out = [];
  for (var r = 0; r < g.rows; r++) for (var c = 0; c < g.cols; c++) {
    var x0 = c * CELL, x1 = x0 + CELL, z0 = r * CELL, z1 = z0 + CELL;
    if (g.cells[r * g.cols + c] === 0) {                       // floor tile (top face at y = 0)
      var col = (r + c) % 2 ? COL.floorA : COL.floorB;
      if (typeof inOpenSpace === 'function' && inOpenSpace(state, r, c)) col = (r + c) % 2 ? COL.roomA : COL.roomB;   // [A3.2] open-space floor
      if (r === state.start.r && c === state.start.c) col = COL.start;
      if (r === state.end.r && c === state.end.c) col = COL.end;
      _pushQuad(out, [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [0, 1, 0], col);
    } else {                                                   // wall block
      var H = WALL_H;
      _pushQuad(out, [x0, H, z1], [x1, H, z1], [x1, H, z0], [x0, H, z0], [0, 1, 0], COL.wallTop);
      if (!isWall(state, r + 1, c)) _pushQuad(out, [x0, 0, z1], [x1, 0, z1], [x1, H, z1], [x0, H, z1], [0, 0, 1], COL.wall);    // +Z
      if (!isWall(state, r - 1, c)) _pushQuad(out, [x1, 0, z0], [x0, 0, z0], [x0, H, z0], [x1, H, z0], [0, 0, -1], COL.wall);   // -Z
      if (!isWall(state, r, c + 1)) _pushQuad(out, [x1, 0, z1], [x1, 0, z0], [x1, H, z0], [x1, H, z1], [1, 0, 0], COL.wall);    // +X
      if (!isWall(state, r, c - 1)) _pushQuad(out, [x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0], [-1, 0, 0], COL.wall);   // -X
    }
  }
  return new Float32Array(out);
}

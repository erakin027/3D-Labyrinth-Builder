/*
 * shading/smoothNormals.js  [A3.1 Task 1 - Person 1]
 * A2 stores meshes as a de-indexed triangle soup with FLAT face normals, which makes Gouraud and Phong look the same
 * (every vertex of a triangle has the face normal). computeSmoothNormals() welds vertices that share a position
 * (quantised to 1e-5 of the unit box), accumulates the area-weighted face normals (the un-normalised cross product
 * has length = 2 * area) and writes the normalised average back to every vertex of the soup.
 * data: Float32Array, 9 floats per vertex [pos3, normal3, colour3], 3 vertices per triangle, in place.
 */
function computeSmoothNormals(data) {
  var nv = data.length / 9, ids = new Int32Array(nv), map = new Map(), next = 0, S = 100000;
  for (var i = 0; i < nv; i++) {
    var o = i * 9;
    var key = (Math.round((data[o] + 1) * S) * 200003 + Math.round((data[o + 1] + 1) * S)) * 200003 + Math.round((data[o + 2] + 1) * S);
    var id = map.get(key);
    if (id === undefined) { id = next++; map.set(key, id); }
    ids[i] = id;
  }
  var acc = new Float32Array(next * 3);
  for (var t = 0; t + 2 < nv; t += 3) {
    var a = t * 9, b = (t + 1) * 9, c = (t + 2) * 9;
    var ux = data[b] - data[a], uy = data[b + 1] - data[a + 1], uz = data[b + 2] - data[a + 2];
    var vx = data[c] - data[a], vy = data[c + 1] - data[a + 1], vz = data[c + 2] - data[a + 2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (var k = 0; k < 3; k++) { var w = ids[t + k] * 3; acc[w] += nx; acc[w + 1] += ny; acc[w + 2] += nz; }
  }
  for (var j = 0; j < nv; j++) {
    var q = ids[j] * 3, x = acc[q], y = acc[q + 1], z = acc[q + 2], l = Math.sqrt(x * x + y * y + z * z);
    if (l > 1e-12) { var p = j * 9; data[p + 3] = x / l; data[p + 4] = y / l; data[p + 5] = z / l; }
  }
  return data;
}

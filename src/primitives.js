/*
 * primitives.js  [Set 1]
 * Mesh helpers: createMesh (VBO upload), flat shading, normalisation, cached unit
 * meshes (cube, quad, disc, cone, star, axes, wire cube). The obstacle and player
 * models come from loader.js.
 * Vertex format of generators/loaders: [px,py,pz, nx,ny,nz, r,g,b] (9 floats), GL_TRIANGLES unless noted.
 * [A3.1] createMesh pads every mesh to the GPU layout [pos3, normal3, colour3, uv2] (11 floats, stride 44 bytes);
 *        meshes without UVs get (0,0). Generators with UVs (getSphere) pass an 11-float array directly.
 */
var VERTEX_STRIDE_FLOATS = 11, VERTEX_STRIDE_BYTES = 44;

// ---- mesh creation ---------------------------------------------------------
function computeBounds(data, stride) {
  var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  stride = stride || 9;
  for (var i = 0; i < data.length; i += stride) {
    for (var k = 0; k < 3; k++) {
      if (data[i + k] < min[k]) min[k] = data[i + k];
      if (data[i + k] > max[k]) max[k] = data[i + k];
    }
  }
  return { min: min, max: max };
}

// Upload interleaved vertex data to a VBO. mode defaults to gl.TRIANGLES.
// data is 9 floats/vertex (padded here with uv = 0,0) or 11 floats/vertex (already has uv). [A3.1]
function createMesh(gl, data, mode, floatsPerVertex) {
  var fpv = floatsPerVertex || 9, n = data.length / fpv;
  var bounds = computeBounds(data, fpv);
  var gpu = data;
  if (fpv === 9) {
    gpu = new Float32Array(n * VERTEX_STRIDE_FLOATS);
    for (var i = 0, s = 0, d = 0; i < n; i++, s += 9, d += 11) {
      gpu[d] = data[s]; gpu[d + 1] = data[s + 1]; gpu[d + 2] = data[s + 2];
      gpu[d + 3] = data[s + 3]; gpu[d + 4] = data[s + 4]; gpu[d + 5] = data[s + 5];
      gpu[d + 6] = data[s + 6]; gpu[d + 7] = data[s + 7]; gpu[d + 8] = data[s + 8];
    }
  }
  var vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, gpu, gl.STATIC_DRAW);
  var m = mode === undefined ? gl.TRIANGLES : mode;
  return { vbo: vbo, count: n, mode: m, bounds: bounds,
           tris: m === gl.TRIANGLES ? Math.floor(n / 3) : 0, source: "unit" };
}

function deleteMesh(gl, mesh) {
  if (mesh && mesh.vbo) gl.deleteBuffer(mesh.vbo);
}

// Triangle list ([[a,b,c],...], each vertex [x,y,z]) -> Float32Array with flat normals.
function flatShade(tris, color) {
  var c = color || [1, 1, 1];
  var out = new Float32Array(tris.length * 27);
  var o = 0;
  for (var t = 0; t < tris.length; t++) {
    var a = tris[t][0], b = tris[t][1], d = tris[t][2];
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    var vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len; ny /= len; nz /= len;
    var vs = [a, b, d];
    for (var k = 0; k < 3; k++) {
      out[o++] = vs[k][0]; out[o++] = vs[k][1]; out[o++] = vs[k][2];
      out[o++] = nx; out[o++] = ny; out[o++] = nz;
      out[o++] = c[0]; out[o++] = c[1]; out[o++] = c[2];
    }
  }
  return out;
}

// Centre the bounding box at the origin and scale so the longest side is 1 (in place).
function normalizeMeshData(data) {
  var b = computeBounds(data);
  var cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2, cz = (b.min[2] + b.max[2]) / 2;
  var size = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) || 1;
  for (var i = 0; i < data.length; i += 9) {
    data[i] = (data[i] - cx) / size;
    data[i + 1] = (data[i + 1] - cy) / size;
    data[i + 2] = (data[i + 2] - cz) / size;
  }
  return data;
}

// ---- triangle generators ---------------------------------------------------
var _CUBE_FACES = [   // counter-clockwise seen from outside
  [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]],      // +Z
  [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]],  // -Z
  [[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5]],      // +X
  [[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5]],  // -X
  [[-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5]],      // +Y
  [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]]   // -Y
];

// 12 triangles of an axis-aligned box from min to max.
function boxTris(min, max) {
  var tris = [];
  _CUBE_FACES.forEach(function (f) {
    var p = f.map(function (v) {
      return [min[0] + (v[0] + .5) * (max[0] - min[0]),
              min[1] + (v[1] + .5) * (max[1] - min[1]),
              min[2] + (v[2] + .5) * (max[2] - min[2])];
    });
    tris.push([p[0], p[1], p[2]], [p[0], p[2], p[3]]);
  });
  return tris;
}

function discTris(segs) {   // unit disc on XZ, normal +Y
  var tris = [], c = [0, 0, 0];
  for (var i = 0; i < segs; i++) {
    var a1 = i / segs * 2 * Math.PI, a2 = (i + 1) / segs * 2 * Math.PI;
    tris.push([c, [Math.cos(a1), 0, -Math.sin(a1)], [Math.cos(a2), 0, -Math.sin(a2)]]);
  }
  return tris;
}

function coneTris(segs) {   // apex at z=-0.5 (points to -Z), base circle at z=+0.5, radius 0.5
  var tris = [], apex = [0, 0, -.5], bc = [0, 0, .5];
  for (var i = 0; i < segs; i++) {
    var a1 = i / segs * 2 * Math.PI, a2 = (i + 1) / segs * 2 * Math.PI;
    var p1 = [.5 * Math.cos(a1), .5 * Math.sin(a1), .5], p2 = [.5 * Math.cos(a2), .5 * Math.sin(a2), .5];
    tris.push([apex, p2, p1], [bc, p1, p2]);
  }
  return tris;
}


// Five-pointed star prism (the end-of-maze marker): outer radius 1, inner 0.42, y from 0 to 1.
function starTris() {
  var pts = [], n = 10;
  for (var i = 0; i < n; i++) {
    var a = Math.PI / 2 + i / n * 2 * Math.PI, r = i % 2 ? 0.42 : 1;   // tip pointing to -Z (up on screen in Top view)
    pts.push([r * Math.cos(a), -r * Math.sin(a)]);
  }
  var tris = [];
  for (var k = 0; k < n; k++) {
    var p = pts[k], q = pts[(k + 1) % n];
    tris.push([[0, 1, 0], [p[0], 1, p[1]], [q[0], 1, q[1]]]);                       // top face (normal +Y)
    tris.push([[p[0], 0, p[1]], [q[0], 0, q[1]], [p[0], 1, p[1]]],                   // side wall (normal outwards)
               [[q[0], 0, q[1]], [q[0], 1, q[1]], [p[0], 1, p[1]]]);
  }
  return tris;
}

// ---- cached unit meshes ----------------------------------------------------
var _unit = {};

function getCube() {   // unit box centred at origin
  return _unit.cube || (_unit.cube = createMesh(gl, flatShade(boxTris([-.5, -.5, -.5], [.5, .5, .5]))));
}
function getQuad() {   // unit square on XZ, normal +Y
  return _unit.quad || (_unit.quad = createMesh(gl, flatShade([
    [[-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5]], [[-.5, 0, .5], [.5, 0, -.5], [-.5, 0, -.5]]])));
}
function getDisc() {   // unit disc on XZ
  return _unit.disc || (_unit.disc = createMesh(gl, flatShade(discTris(48))));
}
function getCone() {   // player marker, points to -Z
  return _unit.cone || (_unit.cone = createMesh(gl, flatShade(coneTris(24))));
}
function getStar() {   // end marker, see starTris()
  return _unit.star || (_unit.star = createMesh(gl, flatShade(starTris())));
}
function getAxes() {   // positive X (red), Y (green), Z (blue) bars of length 1
  if (_unit.axes) return _unit.axes;
  var t = 0.03, parts = [
    [[0, -t, -t], [1, t, t], COL.axisX], [[-t, 0, -t], [t, 1, t], COL.axisY], [[-t, -t, 0], [t, t, 1], COL.axisZ]];
  var arrs = parts.map(function (p) { return flatShade(boxTris(p[0], p[1]), p[2]); });
  var data = new Float32Array(arrs[0].length * 3);
  arrs.forEach(function (a, i) { data.set(a, i * a.length); });
  return (_unit.axes = createMesh(gl, data));
}
function getWireCube() {   // 12 edges of the unit box (GL_LINES)
  if (_unit.wire) return _unit.wire;
  var c = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, .5, -.5], [-.5, .5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]];
  var e = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  var d = [];
  e.forEach(function (ed) { ed.forEach(function (i) { d.push(c[i][0], c[i][1], c[i][2], 0, 1, 0, 1, 1, 1); }); });
  return (_unit.wire = createMesh(gl, new Float32Array(d), gl.LINES));
}

// [A3.1] UV sphere (radius 0.5, smooth normals, spherical UVs) -- used for light markers.
function getSphere() {
  if (_unit.sphere) return _unit.sphere;
  var seg = 24, rings = 16, out = [];
  function v(i, j) {
    var th = i / seg * 2 * Math.PI, ph = j / rings * Math.PI;
    var x = Math.sin(ph) * Math.cos(th), y = Math.cos(ph), z = Math.sin(ph) * Math.sin(th);
    return [x * .5, y * .5, z * .5, x, y, z, 1, 1, 1, i / seg, j / rings];
  }
  for (var j = 0; j < rings; j++) for (var i = 0; i < seg; i++) {
    var a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
    [a, d, c, a, c, b].forEach(function (p) { out.push.apply(out, p); });
  }
  return (_unit.sphere = createMesh(gl, new Float32Array(out), undefined, 11));
}

// [A3.2] Unit cylinder (radius 0.5, height 1, axis Y, smooth side normals, flat caps) for gears, legs, posts.
function getCylinder() {
  if (_unit.cylinder) return _unit.cylinder;
  var seg = 24, out = [];
  function V(x, y, z, nx, ny, nz) { out.push(x, y, z, nx, ny, nz, 1, 1, 1); }
  for (var i = 0; i < seg; i++) {
    var a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    V(c0 * .5, -.5, s0 * .5, c0, 0, s0); V(c1 * .5, .5, s1 * .5, c1, 0, s1); V(c1 * .5, -.5, s1 * .5, c1, 0, s1);
    V(c0 * .5, -.5, s0 * .5, c0, 0, s0); V(c0 * .5, .5, s0 * .5, c0, 0, s0); V(c1 * .5, .5, s1 * .5, c1, 0, s1);
    V(0, .5, 0, 0, 1, 0); V(c1 * .5, .5, s1 * .5, 0, 1, 0); V(c0 * .5, .5, s0 * .5, 0, 1, 0);
    V(0, -.5, 0, 0, -1, 0); V(c0 * .5, -.5, s0 * .5, 0, -1, 0); V(c1 * .5, -.5, s1 * .5, 0, -1, 0);
  }
  return (_unit.cylinder = createMesh(gl, new Float32Array(out)));
}

/*
 * loader.js  [Set 1]
 * Parses PLY (ASCII + binary) and OBJ meshes, builds flat normals, normalises each
 * model to a unit box centred at the origin, and fills Meshes[key].
 * Model files are embedded as base64 in assets/models_data.js (window.MODEL_DATA)
 * so index.html works from file:// without a server.
 */

// Optional per-model fix rotation in degrees, applied to the vertices at load time, e.g. { armadillo: { rotX: -90 } }.
// Convention for models that walk or face somewhere (patrolling obstacle, player figure): at identity rotation
// the model must look down -Z, like the player camera. The headless man and the player figure were modelled looking down +Z (toes at +Z).
var MODEL_FIX = {
  blender1: { rotY: 180 },   // headless man: modelled facing +Z
  player: { rotY: 180 }      // player figure: modelled facing +Z
};

function base64ToBytes(b64) {
  var bin = atob(b64), u = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}

// ---- PLY ---------------------------------------------------------------------
var _PLY_SIZE = { char: 1, int8: 1, uchar: 1, uint8: 1, short: 2, int16: 2, ushort: 2, uint16: 2,
                  int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };

function _binaryReader(buffer, offset, little) {
  var dv = new DataView(buffer), pos = offset;
  return { read: function (t) {
    var v;
    switch (t) {
      case "char": case "int8": v = dv.getInt8(pos); break;
      case "uchar": case "uint8": v = dv.getUint8(pos); break;
      case "short": case "int16": v = dv.getInt16(pos, little); break;
      case "ushort": case "uint16": v = dv.getUint16(pos, little); break;
      case "int": case "int32": v = dv.getInt32(pos, little); break;
      case "uint": case "uint32": v = dv.getUint32(pos, little); break;
      case "float": case "float32": v = dv.getFloat32(pos, little); break;
      case "double": case "float64": v = dv.getFloat64(pos, little); break;
      default: throw new Error("PLY: unknown type " + t);
    }
    pos += _PLY_SIZE[t];
    return v;
  } };
}

function _asciiReader(bytes) {
  var tokens = new TextDecoder().decode(bytes).match(/\S+/g) || [], pos = 0;
  return { read: function () { return parseFloat(tokens[pos++]); } };
}

// ArrayBuffer -> { positions: number[] (x,y,z...), indices: number[] (triangles) }
function parsePLY(buffer) {
  var bytes = new Uint8Array(buffer), head = "", limit = Math.min(bytes.length, 65536);
  for (var i = 0; i < limit; i++) head += String.fromCharCode(bytes[i]);
  var m = head.match(/end_header\r?\n/);
  if (!m) throw new Error("PLY: end_header not found");
  var bodyStart = m.index + m[0].length;
  var format = "ascii", elements = [], cur = null;
  head.substring(0, m.index).split(/\r?\n/).forEach(function (line) {
    var t = line.trim().split(/\s+/);
    if (t[0] === "format") format = t[1];
    else if (t[0] === "element") { cur = { name: t[1], count: parseInt(t[2], 10), props: [] }; elements.push(cur); }
    else if (t[0] === "property" && cur) {
      if (t[1] === "list") cur.props.push({ list: true, countType: t[2], itemType: t[3], name: t[4] });
      else cur.props.push({ list: false, type: t[1], name: t[2] });
    }
  });
  var reader = format === "ascii" ? _asciiReader(bytes.subarray(bodyStart))
                                  : _binaryReader(buffer, bodyStart, format !== "binary_big_endian");
  var positions = [], indices = [];
  elements.forEach(function (el) {
    for (var n = 0; n < el.count; n++) {
      var vals = {};
      el.props.forEach(function (p) {
        if (p.list) {
          var c = reader.read(p.countType), arr = new Array(c);
          for (var k = 0; k < c; k++) arr[k] = reader.read(p.itemType);
          vals[p.name] = arr;
        } else vals[p.name] = reader.read(p.type);
      });
      // if (el.name === "vertex") positions.push(vals.x, vals.y, vals.z);
      // else if (el.name === "face") {
      //   var f = vals.vertex_indices || vals.vertex_index || [];
      //   for (var q = 1; q < f.length - 1; q++) indices.push(f[0], f[q], f[q + 1]);   // fan triangulation
      // }

      if (el.name === "vertex") {
          positions.push(vals.x, vals.y, vals.z);
      }
      else if (el.name === "face") {
          var f = vals.vertex_indices || vals.vertex_index || [];

          // Triangulate polygon faces using a triangle fan.
          for (var q = 1; q < f.length - 1; q++) {
              indices.push(f[0], f[q], f[q + 1]);
          }
      }
      else if (el.name === "tristrips") {
          var strip = vals.vertex_indices || vals.vertex_index || [];
          var run = [];

          // Each run of indices defines a triangle strip.
          // A negative index separates consecutive strips.
          function flushStrip() {
              for (var q = 2; q < run.length; q++) {
                  var a = run[q - 2];
                  var b = run[q - 1];
                  var c = run[q];

                  // Skip degenerate triangles.
                  if (a === b || b === c || a === c) continue;

                  // Alternate winding to keep triangle orientation consistent.
                  if (q % 2 === 0) {
                      indices.push(a, b, c);
                  } else {
                      indices.push(b, a, c);
                  }
              }
              run = [];
          }

          for (var q = 0; q < strip.length; q++) {
              if (strip[q] < 0) {
                  flushStrip();
              } else {
                  run.push(strip[q]);
              }
          }

          flushStrip();
      }

    }
  });
  return { positions: positions, indices: indices };
}

function parseMTL(text) {
  var materials = {};
  var current = null;

  text.split(/\r?\n/).forEach(function (line) {
    line = line.trim();

    // Ignore comments and empty lines.
    if (!line || line.startsWith("#")) return;

    var t = line.split(/\s+/);

    if (t[0] === "newmtl") {
      current = t.slice(1).join(" ");
      materials[current] = {
        Kd: [1, 1, 1]
      };
    } else if (t[0] === "Kd" && current) {
      materials[current].Kd = [
        parseFloat(t[1]),
        parseFloat(t[2]),
        parseFloat(t[3])
      ];
    }
  });

  return materials;
}

// ---- OBJ ---------------------------------------------------------------------
function parseOBJ(text, materials) {
  var positions = [];
  var indices = [];
  var triangleColors = [];

  materials = materials || {};

  var currentColor = [1, 1, 1];

  text.split(/\r?\n/).forEach(function (line) {
    line = line.trim();

    if (!line || line.startsWith("#")) return;

    var t = line.split(/\s+/);

    if (t[0] === "v") {
      positions.push(
        parseFloat(t[1]),
        parseFloat(t[2]),
        parseFloat(t[3])
      );
    } else if (t[0] === "usemtl") {
      var name = t.slice(1).join(" ");
      currentColor =
        materials[name] && materials[name].Kd
          ? materials[name].Kd
          : [1, 1, 1];
    } else if (t[0] === "f") {
      var f = t.slice(1).map(function (s) {
        var i = parseInt(s.split("/")[0], 10);
        return i < 0 ? positions.length / 3 + i : i - 1;
      });

      // Triangulate polygon faces using a fan.
      for (var q = 1; q < f.length - 1; q++) {
        indices.push(f[0], f[q], f[q + 1]);

        // One color per triangle.
        triangleColors.push(currentColor.slice());
      }
    }
  });

  return {
    positions: positions,
    indices: indices,
    triangleColors: triangleColors
  };
}

// ---- common ------------------------------------------------------------------
function _applyFix(pos, fix) {
  if (!fix) return;
  function rot(a, b, deg) {   // rotate coordinate pair (a,b) of every vertex by deg
    var c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    for (var i = 0; i < pos.length; i += 3) {
      var u = pos[i + a], v = pos[i + b];
      pos[i + a] = u * c - v * s; pos[i + b] = u * s + v * c;
    }
  }
  if (fix.rotX) rot(1, 2, fix.rotX);
  if (fix.rotY) rot(2, 0, fix.rotY);
  if (fix.rotZ) rot(0, 1, fix.rotZ);
}

// Indexed mesh -> de-indexed Float32Array [pos, flat normal, white], normalised to a unit box.
function indexedToVertices(pos, idx, triangleColors) {
  var out = new Float32Array(idx.length * 9);
  var o = 0;

  for (var t = 0; t < idx.length; t += 3) {
    var a = idx[t] * 3;
    var b = idx[t + 1] * 3;
    var c = idx[t + 2] * 3;

    var ux = pos[b] - pos[a];
    var uy = pos[b + 1] - pos[a + 1];
    var uz = pos[b + 2] - pos[a + 2];

    var vx = pos[c] - pos[a];
    var vy = pos[c + 1] - pos[a + 1];
    var vz = pos[c + 2] - pos[a + 2];

    var nx = uy * vz - uz * vy;
    var ny = uz * vx - ux * vz;
    var nz = ux * vy - uy * vx;

    var len = Math.sqrt(nx * nx + ny * ny + nz * nz);

    if (len < 1e-12) {
      nx = 0;
      ny = 1;
      nz = 0;
    } else {
      nx /= len;
      ny /= len;
      nz /= len;
    }

    var vs = [a, b, c];
    var color = triangleColors
      ? triangleColors[t / 3]
      : [1, 1, 1];

    for (var k = 0; k < 3; k++) {
      out[o++] = pos[vs[k]];
      out[o++] = pos[vs[k] + 1];
      out[o++] = pos[vs[k] + 2];

      out[o++] = nx;
      out[o++] = ny;
      out[o++] = nz;

      out[o++] = color[0];
      out[o++] = color[1];
      out[o++] = color[2];
    }
  }

  return out;
}

// Parse one embedded model and store it in Meshes[key].
function loadModel(g, key, entry) {
  var bytes = base64ToBytes(entry.data);
  var parsed;
  var hasMTL = false;

  if (entry.format === "ply") {
    parsed = parsePLY(bytes.buffer);
  } else if (entry.format === "obj") {
    var objText = new TextDecoder().decode(bytes);
    var materials = {};

    if (entry.mtl) {
      var mtlBytes = base64ToBytes(entry.mtl);
      var mtlText = new TextDecoder().decode(mtlBytes);
      materials = parseMTL(mtlText);
      hasMTL = true;
    }

    parsed = parseOBJ(objText, materials);
  } else {
    throw new Error("unknown format " + entry.format);
  }

  if (!parsed.indices.length) {
    throw new Error("no faces found");
  }

  _applyFix(parsed.positions, MODEL_FIX[key]);

  var data = normalizeMeshData(
    indexedToVertices(
      parsed.positions,
      parsed.indices,
      parsed.triangleColors
    )
  );
  // [A3.1] scanned (PLY) meshes get smooth vertex normals so Gouraud/Phong shading is meaningful; the Blender OBJ models keep
  // their flat normals (their spikes / hard edges stay crisp).
  if (entry.format === "ply") computeSmoothNormals(data);

  if (Meshes[key]) deleteMesh(g, Meshes[key]);

  Meshes[key] = createMesh(g, data);
  Meshes[key].source = entry.format;
  Meshes[key].useMTL = hasMTL;

  console.log(
    "[loader] " + key + ": " +
    Meshes[key].tris + " triangles (" + entry.format +
    (hasMTL ? " + MTL" : "") + ")"
  );
}

// Load every embedded model (the obstacle types and the player figure); returns a Promise (main.js awaits it).
// A model that is missing or fails to parse is reported in the console and simply not drawn.
function loadAllModels(g) {
  g = g || gl;
  var data = window.MODEL_DATA || {};
  var keys = OBSTACLE_TYPES.map(function (t) { return t.key; }).concat([PLAYER_MODEL_KEY]);
  keys.forEach(function (key) {
    if (!data[key]) { console.warn("[loader] no model data for '" + key + "' (run tools/embed_models.py)"); return; }
    try { loadModel(g, key, data[key]); }
    catch (e) { console.warn("[loader] failed to load " + key + ": " + e.message); }
  });
  return Promise.resolve();
}

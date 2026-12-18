/*
 * shaders.js  [Set 1, A3.1: now the UNLIT program only]
 * Unlit program used for markers, axes, path dots, selection boxes, light markers. Lit objects use the
 * Gouraud / Phong programs from shading/programs.js.
 * Vertex format: [pos3, normal3, color3, uv2] (stride 44 bytes). Attribute locations are fixed by
 * bindAttribLocation (0 position, 1 normal, 2 colour, 3 uv) so every program shares the same enabled arrays.
 * u_mvp = Projection * View * Model (computed on the CPU per object).
 * u_shade: 0 = flat colour, 1 = cheap fixed-direction shading (not required by the assignment).
 */

var VS_SOURCE = [
  "attribute vec3 a_position;",
  "attribute vec3 a_normal;",
  "attribute vec3 a_color;",
  "uniform mat4 u_mvp;",
  "uniform mat4 u_model;",
  "uniform vec3 u_tint;",
  "uniform float u_shade;",
  "varying vec3 v_color;",
  "void main() {",
  "  gl_Position = u_mvp * vec4(a_position, 1.0);",
  "  vec3 n = normalize((u_model * vec4(a_normal, 0.0)).xyz);",
  "  float l = 0.40 + 0.60 * max(dot(n, normalize(vec3(0.4, 1.0, 0.3))), 0.0);",
  "  v_color = a_color * u_tint * mix(1.0, l, u_shade);",
  "}"
].join("\n");

var FS_SOURCE = [
  "precision mediump float;",
  "varying vec3 v_color;",
  "void main() {",
  "  gl_FragColor = vec4(v_color, 1.0);",
  "}"
].join("\n");

var Shader = null;   // { program, a: {...}, u: {...} }
var ATTR_LOC = { position: 0, normal: 1, color: 2, uv: 3 };

// Compile + link with the shared attribute locations (A3.1).
function buildProgram(gl, vsSource, fsSource, name) {
  var vs, fs;
  try { vs = compileShader(gl, vsSource, gl.VERTEX_SHADER); fs = compileShader(gl, fsSource, gl.FRAGMENT_SHADER); }
  catch (e) { console.error("[shader " + name + "] " + e); throw e; }
  var p = gl.createProgram();
  gl.attachShader(p, vs); gl.attachShader(p, fs);
  gl.bindAttribLocation(p, ATTR_LOC.position, "a_position");
  gl.bindAttribLocation(p, ATTR_LOC.normal, "a_normal");
  gl.bindAttribLocation(p, ATTR_LOC.color, "a_color");
  gl.bindAttribLocation(p, ATTR_LOC.uv, "a_uv");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error("[program " + name + "] " + gl.getProgramInfoLog(p)); throw "program failed to link: " + gl.getProgramInfoLog(p); }
  return p;
}

var _curProgram = null;
function useProgramCached(p) { if (_curProgram !== p) { gl.useProgram(p); _curProgram = p; } }

// Build the unlit program and cache locations.
function initShaders(gl) {
  var program = buildProgram(gl, VS_SOURCE, FS_SOURCE, "unlit");
  Shader = {
    program: program,
    u: {
      mvp: gl.getUniformLocation(program, "u_mvp"),
      model: gl.getUniformLocation(program, "u_model"),
      tint: gl.getUniformLocation(program, "u_tint"),
      shade: gl.getUniformLocation(program, "u_shade")
    }
  };
  for (var k in ATTR_LOC) gl.enableVertexAttribArray(ATTR_LOC[k]);
  return Shader;
}

// Point the four attribute arrays at a mesh (shared by unlit and lit drawing).
function setVertexPointers(mesh) {
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
  gl.vertexAttribPointer(ATTR_LOC.position, 3, gl.FLOAT, false, VERTEX_STRIDE_BYTES, 0);
  gl.vertexAttribPointer(ATTR_LOC.normal, 3, gl.FLOAT, false, VERTEX_STRIDE_BYTES, 12);
  gl.vertexAttribPointer(ATTR_LOC.color, 3, gl.FLOAT, false, VERTEX_STRIDE_BYTES, 24);
  gl.vertexAttribPointer(ATTR_LOC.uv, 2, gl.FLOAT, false, VERTEX_STRIDE_BYTES, 36);
}

// Draw a mesh {vbo,count,mode} UNLIT with the given model matrix and view-projection matrix.
function drawMesh(mesh, model, viewProj, tint, shade) {
  useProgramCached(Shader.program);
  var mvp = mat4.multiply(viewProj, model);
  gl.uniformMatrix4fv(Shader.u.mvp, false, mvp);
  gl.uniformMatrix4fv(Shader.u.model, false, model);
  gl.uniform3f(Shader.u.tint, tint[0], tint[1], tint[2]);
  gl.uniform1f(Shader.u.shade, shade);
  setVertexPointers(mesh);
  gl.drawArrays(mesh.mode, 0, mesh.count);
}

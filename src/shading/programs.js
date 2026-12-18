/*
 * shading/programs.js  [A3.1 Task 1 - Person 1]
 * Builds the two lit programs (Gouraud = default, Phong), activates the one selected by state.shading, uploads the
 * per-frame uniforms (lights, eye, wood texture) and draws lit meshes (per-draw matrices + material + texture).
 */
var Programs = { gouraud: null, phong: null, current: null };

function _litLocs(p) {
  p._draw = { mvp: gl.getUniformLocation(p, "u_mvp"), model: gl.getUniformLocation(p, "u_model"), nrm: gl.getUniformLocation(p, "u_normalMat"),
              eye: gl.getUniformLocation(p, "u_eye"), tint: gl.getUniformLocation(p, "u_baseTint") };
  return p;
}

function initPrograms(gl) {
  Programs.gouraud = _litLocs(buildProgram(gl, GOURAUD_VS, GOURAUD_FS, "gouraud"));
  Programs.phong = _litLocs(buildProgram(gl, PHONG_VS, PHONG_FS, "phong"));
}

// Select the program for state.shading and upload everything that is constant during the frame.
function beginLit(state, cam) {
  var p = state.shading === "phong" ? Programs.phong : Programs.gouraud;
  Programs.current = p;
  useProgramCached(p);
  gl.uniform3fv(p._draw.eye, cam.eye);
  uploadLights(p, state);
  bindTextures(p);
}

// Inverse-transpose of the upper-left 3x3 of the model matrix (column-major mat3 for uniformMatrix3fv).
function _normalMatrix(model) {
  var inv = mat4.invert(model), out = new Float32Array(9);
  if (!inv) { out[0] = out[4] = out[8] = 1; return out; }
  for (var c = 0; c < 3; c++) for (var r = 0; r < 3; r++) out[c * 3 + r] = inv[r * 4 + c];
  return out;
}

// Draw a mesh lit with the current program. tint multiplies the vertex colour; tex = {mode,uvMode,cells} or null.
function drawLitMesh(mesh, model, viewProj, tint, material, tex) {
  var p = Programs.current, d = p._draw;
  useProgramCached(p);
  gl.uniformMatrix4fv(d.mvp, false, mat4.multiply(viewProj, model));
  gl.uniformMatrix4fv(d.model, false, model);
  gl.uniformMatrix3fv(d.nrm, false, _normalMatrix(model));
  gl.uniform3f(d.tint, tint[0], tint[1], tint[2]);
  uploadMaterial(p, material);
  uploadTexture(p, tex);
  setVertexPointers(mesh);
  gl.drawArrays(mesh.mode, 0, mesh.count);
}

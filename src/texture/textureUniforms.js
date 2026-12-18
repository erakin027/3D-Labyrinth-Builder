/*
 * texture/textureUniforms.js  [A3.1 Task 3 - Person 3]
 * Uploads the texture uniforms of a lit program. tex = {mode, uvMode, cells}; null/undefined = no texture.
 */
function _texLocs(p) {
  return p._tex || (p._tex = { mode: gl.getUniformLocation(p, "u_texMode"), uv: gl.getUniformLocation(p, "u_uvMode"),
                               cells: gl.getUniformLocation(p, "u_checkerCells"), wood: gl.getUniformLocation(p, "u_wood") });
}
function uploadTexture(p, tex) {
  var L = _texLocs(p);
  gl.uniform1i(L.mode, tex ? tex.mode : 0);
  gl.uniform1i(L.uv, tex ? tex.uvMode : 1);
  gl.uniform1f(L.cells, tex ? tex.cells : 8);
}
// Bind the wood texture to unit 0 (once per frame).
function bindTextures(p) {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, Tex.wood);
  gl.uniform1i(_texLocs(p).wood, 0);
}

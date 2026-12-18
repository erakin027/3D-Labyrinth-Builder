/*
 * texture/textures.js  [A3.1 Task 3 - Person 3]
 * The wood-grain texture object (512x512, power of two for WebGL 1 REPEAT). It is decoded from the base64 data-URI in
 * assets/textures_data.js so the page also works from file://. A 1x1 brown texel is used until the image has decoded.
 * The checkerboard is analytic (computed in the fragment shader), so it needs no texture object.
 */
var Tex = { wood: null };

function initTextures(gl) {
  Tex.wood = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, Tex.wood);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 100, 55, 255]));
  var src = (window.TEXTURE_DATA || {}).wood_grain || "assets/textures/wood_grain.jpg";
  var img = new Image();
  img.onload = function () {
    gl.bindTexture(gl.TEXTURE_2D, Tex.wood);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    // no mip-maps: u is computed per fragment with atan(), whose derivative jumps at the seam and would pick a wrong mip level there
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    Tex.ready = true;
  };
  img.src = src;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}

// Texture settings for obstacle o (per-object copy if per-object mode and it has one, else the global setting).
function getTex(state, o) {
  var t = state.tex;
  return (state.material.perObject && o && t.byId[o.id]) ? t.byId[o.id] : t.global;
}
function editTargetTex(state) {
  if (!state.material.perObject) return state.tex.global;
  var s = state.selected;
  if (!s || s.kind !== "obstacle") return null;
  if (!state.tex.byId[s.id]) state.tex.byId[s.id] = Object.assign({}, state.tex.global);
  return state.tex.byId[s.id];
}

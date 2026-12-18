/*
 * lighting/lightUniforms.js  [A3.1 Task 2 - Person 2]
 * Uploads lights + material to a lit program. Uniform locations are cached per program.
 */
var AMBIENT_COLOR = [0.72, 0.75, 0.85];   // global ambient light colour (scaled by Ka); Top (design) view gets extra so the maze stays readable

function _lightLocs(p) {
  if (p._light) return p._light;
  var L = { count: gl.getUniformLocation(p, "u_lightCount"), ambient: gl.getUniformLocation(p, "u_ambient"), lights: [],
            Ka: gl.getUniformLocation(p, "u_Ka"), Kd: gl.getUniformLocation(p, "u_Kd"), Ks: gl.getUniformLocation(p, "u_Ks"),
            shin: gl.getUniformLocation(p, "u_shininess") };
  for (var i = 0; i < MAX_LIGHTS; i++) {
    var b = "u_lights[" + i + "].";
    L.lights.push({ pos: gl.getUniformLocation(p, b + "pos"), dir: gl.getUniformLocation(p, b + "dir"), color: gl.getUniformLocation(p, b + "color"),
      type: gl.getUniformLocation(p, b + "type"), ci: gl.getUniformLocation(p, b + "cosInner"), co: gl.getUniformLocation(p, b + "cosOuter"),
      atten: gl.getUniformLocation(p, b + "atten"), on: gl.getUniformLocation(p, b + "on") });
  }
  return (p._light = L);
}

function uploadLights(p, state) {
  var L = _lightLocs(p), n = Math.min(MAX_LIGHTS, state.lights.length);
  gl.uniform1i(L.count, n);
  var k = state.mode === MODE_TOP ? 1.9 : 1;
  gl.uniform3f(L.ambient, AMBIENT_COLOR[0] * k, AMBIENT_COLOR[1] * k, AMBIENT_COLOR[2] * k);
  for (var i = 0; i < n; i++) {
    var l = state.lights[i], u = L.lights[i];
    gl.uniform3fv(u.pos, l.pos); gl.uniform3fv(u.dir, l.dir); gl.uniform3fv(u.color, l.color);
    gl.uniform1f(u.type, l.type); gl.uniform1f(u.ci, l.cosInner); gl.uniform1f(u.co, l.cosOuter);
    gl.uniform1f(u.atten, l.atten); gl.uniform1f(u.on, l.on ? 1 : 0);
  }
}

function uploadMaterial(p, m) {
  var L = _lightLocs(p);
  gl.uniform1f(L.Ka, m.Ka); gl.uniform1f(L.Kd, m.Kd); gl.uniform1f(L.Ks, m.Ks); gl.uniform1f(L.shin, m.shininess);
}

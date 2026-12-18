/*
 * shading/shadingShaders.js  [A3.1 Task 1 - Person 1]
 * GLSL templates for the two shading models. Both programs use the SAME Blinn-Phong function (LIGHTING_GLSL, Person 2)
 * and the SAME texture lookup (TEXTURE_FS_GLSL, Person 3); the only difference is WHERE the lighting is evaluated:
 *   Gouraud : per VERTEX (vertex shader). The lit colour (ambient+diffuse and specular) is interpolated across the
 *             triangle; the fragment shader only multiplies the texture/albedo and adds the interpolated specular.
 *   Phong   : the vertex shader only passes world position + normal; the interpolated normal is re-normalised and
 *             the lighting is evaluated per FRAGMENT (fragment shader).
 */
var _FS_PRECISION = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
var _VS_COMMON = [
  "precision highp float;",
  "attribute vec3 a_position;", "attribute vec3 a_normal;", "attribute vec3 a_color;", "attribute vec2 a_uv;",
  "uniform mat4 u_mvp;", "uniform mat4 u_model;", "uniform mat3 u_normalMat;", "uniform vec3 u_eye;", "uniform vec3 u_baseTint;"
].join("\n");

var GOURAUD_VS = _VS_COMMON + "\n" + LIGHTING_GLSL + "\n" + [
  "varying vec3 v_ambDiff;", "varying vec3 v_spec;", "varying vec3 v_col;", "varying vec3 v_local;",
  "void main() {",
  "  vec4 pw = u_model * vec4(a_position, 1.0);",
  "  vec3 N = normalize(u_normalMat * a_normal);",
  "  vec3 V = normalize(u_eye - pw.xyz);",
  "  Lit L = computeLighting(pw.xyz, N, V);          // lighting evaluated PER VERTEX",
  "  v_ambDiff = L.ambDiff; v_spec = L.spec;",
  "  v_col = a_color * u_baseTint; v_local = a_position;",
  "  gl_Position = u_mvp * vec4(a_position, 1.0);",
  "}"
].join("\n");

var GOURAUD_FS = _FS_PRECISION + [
  "varying vec3 v_ambDiff;", "varying vec3 v_spec;", "varying vec3 v_col;", "varying vec3 v_local;"
].join("\n") + "\n" + TEXTURE_FS_GLSL + "\n" + [
  "void main() {",
  "  vec3 albedo = texAlbedo(v_local, v_col);",
  "  gl_FragColor = vec4(albedo * v_ambDiff + v_spec, 1.0);",
  "}"
].join("\n");

var PHONG_VS = _VS_COMMON + "\n" + [
  "varying vec3 v_posW;", "varying vec3 v_nrmW;", "varying vec3 v_col;", "varying vec3 v_local;",
  "void main() {",
  "  vec4 pw = u_model * vec4(a_position, 1.0);",
  "  v_posW = pw.xyz; v_nrmW = u_normalMat * a_normal;",
  "  v_col = a_color * u_baseTint; v_local = a_position;",
  "  gl_Position = u_mvp * vec4(a_position, 1.0);",
  "}"
].join("\n");

var PHONG_FS = _FS_PRECISION + [
  "uniform vec3 u_eye;", "varying vec3 v_posW;", "varying vec3 v_nrmW;", "varying vec3 v_col;", "varying vec3 v_local;"
].join("\n") + "\n" + LIGHTING_GLSL + "\n" + TEXTURE_FS_GLSL + "\n" + [
  "void main() {",
  "  vec3 N = normalize(v_nrmW);                      // re-normalise the interpolated normal",
  "  vec3 V = normalize(u_eye - v_posW);",
  "  Lit L = computeLighting(v_posW, N, V);          // lighting evaluated PER FRAGMENT",
  "  vec3 albedo = texAlbedo(v_local, v_col);",
  "  gl_FragColor = vec4(albedo * L.ambDiff + L.spec, 1.0);",
  "}"
].join("\n");

/*
 * texture/textureGlsl.js  [A3.1 Task 3 - Person 3]
 * TEXTURE_FS_GLSL: per-fragment texture lookup.
 * UV coordinates are generated from the interpolated OBJECT-LOCAL position (obstacle meshes are normalised to a unit
 * box centred at the origin), so spherical / cylindrical mapping works for any mesh without stored UVs, and -- because
 * the angle is computed per fragment, not per vertex -- there is no seam artefact where u wraps from 1 to 0.
 *   spherical   (u_uvMode 1): u = atan2(z, x)/(2*pi) + 0.5 ,  v = acos(y / |p|) / pi
 *   cylindrical (u_uvMode 2): u = atan2(z, x)/(2*pi) + 0.5 ,  v = y + 0.5          (axis = local Y)
 * u_texMode: 0 none (keeps the base colour), 1 checkerboard (analytic, 2*N x N cells), 2 wood-grain image (u_wood).
 */
var TEXTURE_FS_GLSL = [
  "uniform int u_texMode;",
  "uniform int u_uvMode;",
  "uniform float u_checkerCells;",
  "uniform sampler2D u_wood;",
  "vec2 computeUV(vec3 p) {",
  "  float u = atan(p.z, p.x) / 6.2831853 + 0.5;",
  "  float v;",
  "  if (u_uvMode == 3) return vec2(p.x + 0.5, p.z + p.y + 0.5);   // [A3.2] planar (boxes: planks, dominoes)",
  "  if (u_uvMode == 1) v = acos(clamp(p.y / max(length(p), 1e-5), -1.0, 1.0)) / 3.1415927;",
  "  else v = p.y + 0.5;",
  "  return vec2(u, v);",
  "}",
  "vec3 texAlbedo(vec3 p, vec3 base) {",
  "  if (u_texMode == 0) return base;",
  "  vec2 uv = computeUV(p);",
  "  if (u_texMode == 1) {",
  "    vec2 c = floor(vec2(uv.x * 2.0 * u_checkerCells, uv.y * u_checkerCells));",
  "    return mix(vec3(0.10), vec3(0.95), mod(c.x + c.y, 2.0));",
  "  }",
  "  return texture2D(u_wood, vec2(uv.x * 2.0, uv.y * 1.2)).rgb;",
  "}"
].join("\n");

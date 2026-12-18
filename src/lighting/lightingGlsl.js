/*
 * lighting/lightingGlsl.js  [A3.1 Task 2 - Person 2]
 * LIGHTING_GLSL: Blinn-Phong local illumination over up to 8 lights (point, spot, directional).
 *   ambient   = Ka * u_ambient
 *   diffuse   = Kd * max(N.L, 0) * lightColour * attenuation * spotFactor
 *   specular  = Ks * max(N.H, 0)^shininess * lightColour * attenuation * spotFactor      (H = normalize(L + V))
 * Returns the ambient+diffuse term (multiplied by the albedo / texture by the caller) and the specular term
 * (added afterwards, so the highlight keeps the light's colour).
 * The normal is flipped towards the viewer so meshes with inconsistent winding (OBJ models) are lit on both sides.
 */
var LIGHTING_GLSL = [
  "struct Light { vec3 pos; vec3 dir; vec3 color; float type; float cosInner; float cosOuter; float atten; float on; };",
  "uniform Light u_lights[8];",
  "uniform int u_lightCount;",
  "uniform vec3 u_ambient;",
  "uniform float u_Ka;",
  "uniform float u_Kd;",
  "uniform float u_Ks;",
  "uniform float u_shininess;",
  "struct Lit { vec3 ambDiff; vec3 spec; };",
  "Lit computeLighting(vec3 P, vec3 N, vec3 V) {",
  "  Lit r; r.ambDiff = u_Ka * u_ambient; r.spec = vec3(0.0);",
  "  if (dot(N, V) < 0.0) N = -N;",
  "  for (int i = 0; i < 8; i++) {",
  "    if (i >= u_lightCount) break;",
  "    if (u_lights[i].on < 0.5) continue;",
  "    vec3 L; float att = 1.0;",
  "    if (u_lights[i].type > 1.5) { L = normalize(-u_lights[i].dir); }",
  "    else {",
  "      vec3 d = u_lights[i].pos - P; float dist2 = dot(d, d); L = d * inversesqrt(max(dist2, 1e-6));",
  "      att = 1.0 / (1.0 + u_lights[i].atten * dist2);",
  "      if (u_lights[i].type > 0.5) {",
  "        float c = dot(-L, normalize(u_lights[i].dir));",
  "        att *= smoothstep(u_lights[i].cosOuter, u_lights[i].cosInner, c);",
  "      }",
  "    }",
  "    float ndl = dot(N, L);",
  "    if (ndl > 0.0) {",
  "      vec3 H = normalize(L + V);",
  "      r.ambDiff += u_Kd * ndl * u_lights[i].color * att;",
  "      r.spec += u_Ks * pow(max(dot(N, H), 0.0), u_shininess) * u_lights[i].color * att;",
  "    }",
  "  }",
  "  return r;",
  "}"
].join("\n");

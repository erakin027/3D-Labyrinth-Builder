/* ==========================================================================
 * common3.js  --  A3.1 SHARED CONTRACT (agreed on day 0, then frozen).   Plain <script>, globals only.
 *
 *  Vertex layout (GPU):  [pos3, normal3, colour3, uv2]  = 11 floats, stride 44 bytes; attribute locations
 *                        0 position, 1 normal, 2 colour, 3 uv (bound before linking, see shaders.js).
 *
 *  GLSL chunks (global strings), assembled in shading/shadingShaders.js:
 *    LIGHTING_GLSL    [lighting/lightingGlsl.js]  struct Lit{vec3 ambDiff; vec3 spec;}  Lit computeLighting(P,N,V)
 *    TEXTURE_FS_GLSL  [texture/textureGlsl.js]    vec3 texAlbedo(vec3 localPos, vec3 baseColour)   (UVs are derived per FRAGMENT from the
 *                                                  interpolated object-local position, so spherical/cylindrical mapping
 *                                                  has no seam artefact on triangles that straddle u = 0/1)
 *    Gouraud / Phong main() templates  [shading/shadingShaders.js]
 *
 *  Uniforms:  per draw  u_mvp u_model u_normalMat u_eye u_baseTint        (P1  drawLitMesh)
 *             material  u_Ka u_Kd u_Ks u_shininess                         (P2  uploadMaterial)
 *             lights    u_lightCount u_ambient u_lights[8].{pos,dir,color,type,cosInner,cosOuter,atten,on}  (P2 uploadLights)
 *             texture   u_texMode u_uvMode u_checkerCells u_wood           (P3  uploadTexture)
 *
 *  State additions (state.*):
 *    shading   'gouraud' | 'phong'                                   P1
 *    lights    [{id,name,type,pos,dir,color,cosInner,cosOuter,atten,on}]     P2
 *    lightSet  'single' | 'multi'            showLightMarkers                P2
 *    material  { perObject, global:{Ka,Kd,Ks,shininess}, byId:{} }           P2
 *    tex       { global:{mode,uvMode,cells}, byId:{} }                       P3
 *    a31       { demoIds:[bunnyId, armadilloId] }                            P1
 *
 *  Key bindings added in A3.1 (A2 keys are untouched):
 *    P1  G shading toggle, N frame the two demo obstacles
 *    P2  J light markers, K 1 light / 3 lights, 7 8 9 toggle light 1/2/3, [ ] pick material parameter, - = change it, U per-object/all
 *    P3  T cycle texture (none > checker spherical > checker cylindrical > wood cylindrical > wood spherical), I checker density 4/8/16
 * ========================================================================== */
var MAX_LIGHTS = 8;

/* ==========================================================================
 *  A3.2 CONTRACT additions
 *  Modes:       MODE_RGM_SPECTATOR 4 (player stands at the entrance), MODE_RGM_BALL 5 (ball camera), MODE_RGM_TOP 6 (top of the room)
 *  Scene graph: scene/sceneNode.js (SceneNode), scene/sceneGraph.js (buildSceneGraph / updateSceneGraph), scene/constraints.js
 *  RGM:         rgm/rgmBuild.js builds the node tree below OpenSpace1 (names are the contract, see CONTRIBUTIONS.txt);
 *               anim/rgmController.js runs the 7 steps; each step = animate(dt) + detect() + react()
 *  state.openSpaces = [{id,r0,c0,rows,cols,origin:[x,0,z],entry:{r,c,dir},exit:{r,c,dir},solids:[{x0,x1,z0,z1}]}]
 *  state.rgm = {armed,running,paused,done,speed,stepIndex,steps,activeNode,camBall,nodes,log,showColliders}
 *  Frame order: updateInput > updatePlayer > updateLiveObstacles > checkOpenSpaceEntry > updateRGM > updateSceneGraph
 *               > updateLights > updateCameras > renderFrame
 *  Keys (A3.2): R run/restart, P pause, , . slower/faster, Q show colliders;
 *               4 5 6 cameras (spectator, ball, top), 7 8 9 toggle point / fixed spot / tracking spot
 * ========================================================================== */
var MODE_RGM_SPECTATOR = 4, MODE_RGM_BALL = 5, MODE_RGM_TOP = 6;
var RGM_G = 9.8;

function initA31State(state) {
  state.shading = "gouraud";                         // default shader = Gouraud (assignment)
  state.a31 = { demoIds: [], paramIndex: 0 };
  state.showLightMarkers = true;
  state.lightSet = "single";
  state.lights = [];
  state.material = { perObject: false, global: defaultMaterial(), byId: {} };
  state.tex = { global: { mode: 0, uvMode: 1, cells: 8 }, byId: {} };
}

function initA32State(state) {
  state.openSpaces = [];
  state.graph = null;
  state.rgm = { armed: false, running: false, paused: false, done: false, speed: 1, stepIndex: -1, steps: [], activeNode: null, camBall: null,
                nodes: {}, log: [], showColliders: false, autoStartAt: 0, doneAt: 0 };
}

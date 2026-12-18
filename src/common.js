/* ==========================================================================
 * common.js  --  SHARED CONTRACT (written together in the kickoff, then FROZEN)
 * CSE606 A2 - Labyrinth Builder.   Plain <script>, no modules, globals only.
 * Conventions:  right-handed, Y is UP, maze lies on the XZ plane, floor at y=0.
 *               matrices: column-major Float32Array(16)  (WebGL order)
 *               quaternions: plain arrays [x, y, z, w]  (w last), unit length
 *               angles: radians inside code, degrees only in UI text
 * ========================================================================== */

// ---- modes (keyboard 1/2/3 or M to cycle) ---------------------------------
const MODE_TOP = 1, MODE_WORLD = 2, MODE_PLAY = 3;

// ---- world units ------------------------------------------------------------
const CELL = 2.0;            // side of one grid cell (world units)
const WALL_H = 2.2;          // wall block height
const FLOOR_T = 0.1;         // floor tile thickness (top face at y = 0)
const EYE_H = 1.0;           // player camera height above floor
const PLAYER_RADIUS = 0.45;  // collision circle of the player
const OBSTACLE_BASE_SIZE = 1.4;     // longest side of a normalised mesh at scale 1 (times the type's size factor)
const OBSTACLE_BASE_RADIUS = 0.7;   // collision radius at scale 1
const PLAYER_MODEL_KEY = 'player';  // assets/models/player.obj (+ player.mtl): the player figure in Top / World view
const PLAYER_MODEL_SIZE = 1.3;      // height of the player figure
const PLAYER_TOP_SCALE = 2.0;       // the figure is drawn this much larger in Top view so it stays visible
const SCALE_MIN = 0.5, SCALE_MAX = 2.0;
const MAX_OBSTACLES = 5, MIN_OBSTACLES = 3;
const SPEED_MIN = -3.0, SPEED_MAX = 6.0, SPEED_STEP = 0.5;   // units / second
const TURN_RATE = 1.8;       // rad / second for left/right arrows

// ---- colours (RGB 0..1) ----------------------------------------------------
const COL = {
  floorA: [0.30, 0.33, 0.38], floorB: [0.25, 0.28, 0.33],
  wall: [0.35, 0.40, 0.55],   wallTop: [0.45, 0.50, 0.68],
  roomA: [0.46, 0.40, 0.32], roomB: [0.38, 0.33, 0.27],   // [A3.2] open-space floor
  start: [0.20, 0.80, 0.30],  end: [0.80, 0.18, 0.18],  endGold: [1.0, 0.80, 0.10],
  player: [0.20, 0.45, 0.95], warn: [1.0, 0.25, 0.10],  path: [1.0, 0.9, 0.2],
  select: [1.0, 1.0, 0.2],    bg: [0.08, 0.09, 0.12],
  axisX: [1, 0.2, 0.2], axisY: [0.2, 1, 0.2], axisZ: [0.3, 0.5, 1]
};

// ---- obstacle catalogue (meshKey is a key into Meshes / models_data.js) ---
// color : tint for models without an MTL (PLY files). OBJ models with an MTL keep their own colours.
// size  : factor on OBSTACLE_BASE_SIZE (1 = the longest side of the model is OBSTACLE_BASE_SIZE).   live : default behaviour ('patrol' | 'spin' | null).
const OBSTACLE_TYPES = [
  { key: 'bunny',     label: 'Stanford Bunny',        color: [1.00, 1.00, 1.00], size: 1.0, live: null },
  { key: 'armadillo', label: 'Stanford Armadillo',    color: [0.25, 0.75, 0.30], size: 1.0, live: null },
  { key: 'lion',      label: 'Stanford Lion',         color: [0.95, 0.55, 0.10], size: 1.1, live: null },
  { key: 'blender1',  label: 'Blender: Headless Man', color: [0.90, 0.25, 0.25], size: 1.2, live: 'patrol' },
  { key: 'blender2',  label: 'Blender: Spiked Ball',  color: [0.70, 0.72, 0.78], size: 0.9, live: 'spin' }
];
function obstacleType(key) { return OBSTACLE_TYPES.find(function (t) { return t.key === key; }) || OBSTACLE_TYPES[0]; }
function obstacleBaseSize(o) { return OBSTACLE_BASE_SIZE * obstacleType(o.meshKey).size; }

// Mesh registry. P1 fills it:  Meshes[key] = { vbo, count, bounds:{min:[x,y,z],max:[x,y,z]} }
// (bounds are of the NORMALISED mesh: centred at origin, longest side = 1)
const Meshes = {};
function meshBounds(key) {
  return (Meshes[key] && Meshes[key].bounds) || { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] };
}

// ---- grid helpers (pure, no GL) -------------------------------------------
function cellCenter(r, c) { return [(c + 0.5) * CELL, 0, (r + 0.5) * CELL]; }   // -> [x,0,z]
function worldToCell(x, z) { return { r: Math.floor(z / CELL), c: Math.floor(x / CELL) }; }
function inGrid(state, r, c) { return r >= 0 && c >= 0 && r < state.grid.rows && c < state.grid.cols; }
function isWall(state, r, c) { return !inGrid(state, r, c) || state.grid.cells[r * state.grid.cols + c] === 1; }
function setCell(state, r, c, v) { if (inGrid(state, r, c)) { state.grid.cells[r * state.grid.cols + c] = v; markMazeChanged(state); } }
function markMazeChanged(state) { state.mazeVersion++; state.pathCells = null; state.pathValid = null; }

// ---- obstacle factory (obstacle object format, see plan section 4.2) ----------
let _nextObstacleId = 1;
function createObstacle(typeKey, r, c) {
  const t = obstacleType(typeKey);
  const p = cellCenter(r, c);
  const o = {
    id: _nextObstacleId++, name: t.label, meshKey: t.key, color: t.color.slice(),
    position: [p[0], 0, p[2]],      // y is set by restOnFloor() so the mesh sits on the floor
    quat: [0, 0, 0, 1],             // orientation (unit quaternion)
    scale: 1.0,                     // uniform instance scale, SCALE_MIN..SCALE_MAX
    live: null                      // null | {type:'spin',axis:[0,1,0],rate:deg/s} | {type:'patrol',a:[x,z],b:[x,z],speed,t}
  };
  const b = meshBounds(t.key);
  o.position[1] = -b.min[1] * obstacleBaseSize(o) * o.scale;
  return o;
}
function obstacleRadius(o) { return OBSTACLE_BASE_RADIUS * o.scale; }

// ---- the ONE shared state object -------------------------------------------
const DEFAULT_MAZE = [   // [A3.2] 16x16 maze with a 7x7 open space (rows 3-9, cols 6-12): entry from the south (10,11), exit to the west (8,5)
  "1111111111111111",
  "1000000111111111",
  "1011111111111111",
  "1010110000000111",
  "1010110000000111",
  "1010110000000111",
  "1010110000000111",
  "1010110000000111",
  "1000000000000111",
  "1010110000000111",
  "1010111111101111",
  "1010111101100001",
  "1010111101101101",
  "1011111101101101",
  "1111111100000001",
  "1111111111111111"
];

function createDefaultState() {
  const rows = DEFAULT_MAZE.length, cols = DEFAULT_MAZE[0].length;
  const cells = new Uint8Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells[r * cols + c] = DEFAULT_MAZE[r][c] === '1' ? 1 : 0;
  const s = {
    mode: MODE_TOP,
    showAxes: true,
    grid: { rows, cols, cells },
    mazeVersion: 1,                       // bump (markMazeChanged) whenever grid/start/end change
    start: { r: 14, c: 14 },   // [A3.2] start bottom-right, the only way to the end is through the open space
    end: { r: 1, c: 6 },
    obstacles: [],
    player: { pos: [0, EYE_H, 0], quat: [0, 0, 0, 1], speed: 0 },   // pos/quat set by resetPlayer()
    cam: {                                 // camera parameters (owned by P2)
      world: { quat: [-0.574, 0.0, 0.0, 0.819], dist: 44, target: [16, 0, 16] },   // orbit camera
      top: { zoom: 1.0, center: [16, 0, 16] }
    },
    selected: null,                        // null | {kind:'obstacle', id} | {kind:'start'} (= the player figure) | {kind:'end'}
    pathCells: null,                       // [{r,c},...] after validatePath(), else null
    pathValid: null,                       // null (unknown) | true | false
    effects: { aheadCell: null, aheadKind: 'free', blockedUntil: 0, reachedEnd: false, message: '', messageUntil: 0 },
    liveEnabled: true,
    showHelp: false,
    time: 0                                // seconds since start (main.js adds dt every frame)
  };
  [['bunny', 11, 13], ['armadillo', 4, 3], ['lion', 10, 3], ['blender1', 12, 8], ['blender2', 12, 1]].forEach(function (d) {
    s.obstacles.push(createObstacle(d[0], d[1], d[2]));
  });
  // player placed on start cell, facing +X (east): forward = (-sin(yaw),0,-cos(yaw)) -> yaw = -90deg
  s.obstacles.forEach(function (o) { restOnFloor(o); setupLive(s, o); });   // transform.js
  const sc = cellCenter(s.start.r, s.start.c);
  const yaw = -Math.PI / 2;
  s.player.pos = [sc[0], EYE_H, sc[2]];
  s.player.quat = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  return s;
}

/* ==========================================================================
 *  FUNCTION CONTRACT (who provides what). Signatures are frozen; bodies are
 *  owned by the person named. Calling code may rely on exactly these names.
 *
 *  P2 math.js      vec3.*  mat4.*  quat.*                      (see plan, sec 5.2)
 *  P2 trackball.js trackballBegin(x,y,w,h) ; trackballDrag(x,y) -> dq [x,y,z,w]
 *  P2 transform.js getObstacleModelMatrix(o) -> mat4 ; restOnFloor(o)
 *                  translateObstacle(o,dx,dz) ; rotateObstacle(o,dq) ; scaleObstacle(o,factor)
 *                  updateLiveObstacles(state,dt)
 *  P2 camera.js    getViewProj(state,aspect) -> {view,proj,eye} ; resetCameras(state)
 *                  orbitCamera(state,dq) ; zoomCamera(state,delta) ; panTop(state,dx,dz)
 *  P2 picking.js   screenToRay(x,y,canvas,state) -> {origin,dir} ; rayHitGround(ray,y=0)-> [x,y,z]|null
 *                  pickObstacle(state,x,y,canvas) -> obstacle|null ; pickMarker(state,x,y,canvas)-> sel|null
 *                  screenToCell(state,x,y,canvas) -> {r,c}|null
 *  P2 input.js     initInput(canvas)          (installs all mouse/keyboard listeners)
 *                  updateInput(state,dt)      (held keys, called every frame by main.js) ; setMode(state,mode)
 *
 *  P1 webgl.js     initGL(canvas) -> gl ; resizeCanvas(canvas,gl)
 *  P1 primitives.js createMesh(gl, Float32Array interleaved[pos3,normal3,color3]) -> Mesh
 *                  getCube() getQuad() getDisc(segs) getAxes() getCone() getStar()   (cached unit meshes)
 *  P1 loader.js    loadPLY(arrayBuffer)->Float32Array ; loadOBJ(text)->Float32Array ; loadAllModels(gl)->Promise
 *  P1 renderer.js  initRenderer(canvas) ; renderFrame(state)
 *                  (renderer uploads buildMazeVertices(state) whenever state.mazeVersion changes)
 *
 *  P3 mazeMesh.js  buildMazeVertices(state) -> Float32Array   (pure CPU, interleaved pos3|normal3|colour3, GL_TRIANGLES)
 *  P3 hud.js       drawHUD(state)             (Canvas-2D overlay text; reuses A1 renderTextOverlay idea)
 *  P3 maze.js      validatePath(state) -> {valid,path} ; neighbours(state,r,c) ; cellBlocked(state,r,c)
 *  P3 editor.js    setMessage(state,text,seconds) ; paintCell(state,r,c,value) ; addObstacle(state,typeKey) ; deleteSelected(state)
 *                  placeStart(state,r,c) ; placeEnd(state,r,c) ; clearMaze(state) ; select(state,sel)
 *  P3 player.js    resetPlayer(state) ; updatePlayer(state,dt) ; setSpeed(state,delta) ; brake(state)
 *                  turnPlayer(state,yawDelta) ; turnBack(state) ; applyLookDrag(state,dq)
 *  P3 storage.js   saveMaze(name) ; loadMaze(name) ; listMazes() ; deleteMaze(name)
 *  P3 ui.js        initUI(state)  ; updateUI(state)
 *  P3 main.js      boot -> await loadAllModels() -> init* -> requestAnimationFrame(loop)
 * ========================================================================== */

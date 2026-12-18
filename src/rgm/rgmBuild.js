/*
 * rgm/rgmBuild.js  [A3.2 Task 3 - Person 3]
 * Builds the scene-graph subtree of the open space. All numbers live in the room frame (x east, z south, y up, metres).
 *
 *  World
 *   +- OpenSpace1 (room centre)
 *       +- RGM_Root
 *           +- RampAssembly > RampPlank > RampSurface, RailL, RailR ; RampLegHi, RampLegLo ; Marble_T > Marble_Spin, BallCamMount
 *           +- BigBall_T > BigBall_Spin, BallCamMount
 *           +- DominoChain > Domino_k_Hinge > Domino_k_Mesh   (k = 1..8, hinge = front-bottom edge)
 *           +- LedgeAssembly > Pedestal ; SmallBall_T > SmallBall_Spin, BallCamMount
 *           +- SeesawAssembly > SeesawPost > SeesawPivot > SeesawPlank, Bucket > BucketBase, BucketLip*, ; PusherRod
 *           +- GearAssembly > GearA_Pivot > GearA_Mesh, GearA_Tooth*, GearA_Lever > GearA_LeverBar
 *           |                 GearC_Pivot > GearC_Mesh, teeth ; GearB_Pivot > GearB_Mesh, teeth, GearB_Axle, GateArm > GateBlade
 *           +- ExitAssembly > ExitChute > ChuteSurface, ChuteRailL, ChuteRailR ; FinalBall_T > FinalBall_Spin, BallCamMount
 *           |                 ExitPlate ; ExitDoor_Hinge > ExitDoor_Mesh
 */
var RGM = {   // geometry constants (the step files read them)
  rampA: [-6.2, 2.25, -5.5], rampB: [-2.7, 0.05, -5.5], marbleR: 0.25, bigR: 0.55, smallR: 0.22, finalR: 0.30,
  domT: 0.2, domH: 1.2, domW: 0.8, domPsi: [0, 0, 30, 60, 90, 90, 90, 90], domStart: [-0.4, -5.5], domD: 1.0,
  pedTop: 0.8, pedZ: 0.0, seesawX: 2.966, pivotY: 0.30, pivotZ: 1.35, arm: 0.95, tilt: 12 * Math.PI / 180, bucketAt: 0.55,
  gA: [-0.25, 0.4], rA: 0.38, rC: 0.28, rB: 0.30, leverLen: 0.7, zB: 2.18, rodTipX: 0.45,
  chuteTilt: 20 * Math.PI / 180, exitX: -7.0, exitZ: 2.0, plateX: -5.2
};
RGM.gC = [RGM.gA[0] + 0.68 * Math.cos(130 * Math.PI / 180), RGM.gA[1] + 0.68 * Math.sin(130 * Math.PI / 180)];
RGM.gB = [RGM.gC[0] + 0.60 * Math.cos(150 * Math.PI / 180), RGM.gC[1] + 0.60 * Math.sin(150 * Math.PI / 180)];
(function () {   // chute geometry: straight due-west line, moved down to the centre of maze row 8 (local z = 4.0)
  RGM.exitLineZ = 4.0;
  RGM.blade = [RGM.gB[0], RGM.gB[1], RGM.exitLineZ];           // gear blade follows the slide down
  RGM.chuteDir = [-1, 0, 0];                                   // no sideways slant: the slide runs straight west
  RGM.chuteTop = -1.3; RGM.chuteBot = RGM.gB[1] / Math.tan(RGM.chuteTilt);   // horizontal distances (from the blade) : negative = uphill
})();

function chutePoint(s) {   // point on the chute surface, s = horizontal distance downhill from the blade
  var b = RGM.blade, u = RGM.chuteDir;
  return [b[0] + u[0] * s, b[1] - Math.tan(RGM.chuteTilt) * s, b[2] + u[2] * s];
}

function buildOpenSpaceNodes(state, world, os) {
  var C = RGM, L = state.rgm;
  var os1 = world.add(new SceneNode(os.id, { pos: os.origin }));
  var root = os1.add(new SceneNode("RGM_Root"));
  var sol = [];   // player-collision solids in WORLD x/z
  function solid(x0, x1, z0, z1) { sol.push({ x0: x0 + os.origin[0], x1: x1 + os.origin[0], z0: z0 + os.origin[2], z1: z1 + os.origin[2] }); }

  /* ---- ramp + marble (S1) ---- */
  var ra = group(root, "RampAssembly", [0, 0, 0]);
  var A = C.rampA, B = C.rampB, th = Math.atan2(A[1] - B[1], B[0] - A[0]), Lr = Math.hypot(B[0] - A[0], A[1] - B[1]);
  var nrm = [Math.sin(th), Math.cos(th)], mid = [(A[0] + B[0]) / 2 - nrm[0] * 0.05, (A[1] + B[1]) / 2 - nrm[1] * 0.05];
  var plank = group(ra, "RampPlank", [mid[0], mid[1], A[2]], qz(-th));
  part(plank, "RampSurface", "cube", [0, 0, 0], [Lr, 0.1, 0.9], [0.85, 0.65, 0.4], RGM_MAT.wood, RGM_TEX.wood);
  part(plank, "RailL", "cube", [0, 0.1, -0.42], [Lr, 0.1, 0.06], [0.7, 0.5, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  part(plank, "RailR", "cube", [0, 0.1, 0.42], [Lr, 0.1, 0.06], [0.7, 0.5, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  part(ra, "RampLegHi", "cube", [A[0] + 0.15, (A[1] - 0.1) / 2, A[2]], [0.18, A[1] - 0.1, 0.8], [0.6, 0.45, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  part(ra, "RampLegMid", "cube", [(A[0] + B[0]) / 2, (A[1] + B[1]) / 4, A[2]], [0.18, (A[1] + B[1]) / 2 - 0.1, 0.8], [0.6, 0.45, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  var marble = group(ra, "Marble_T", [0, 0, 0]);
  var mSpin = part(marble, "Marble_Spin", "sphere", [0, 0, 0], [2 * C.marbleR, 2 * C.marbleR, 2 * C.marbleR], [1, 1, 1], RGM_MAT.metal, null);
  marble.add(new SceneNode("BallCamMount", { pos: [0, 0.6, 0] }));
  marble.userData = { r: C.marbleR, spin: mSpin, mass: 1, vel: [1, 0, 0] };
  solid(-6.5, -2.4, -6.0, -5.0);

  /* ---- big ball (S1/S2) ---- */
  var big = group(root, "BigBall_T", [-1.4, C.bigR, -5.5]);
  var bSpin = part(big, "BigBall_Spin", "sphere", [0, 0, 0], [2 * C.bigR, 2 * C.bigR, 2 * C.bigR], [0.95, 0.35, 0.3], RGM_MAT.plastic, RGM_TEX.checkS);
  big.add(new SceneNode("BallCamMount", { pos: [0, 0.8, 0] }));
  big.userData = { r: C.bigR, spin: bSpin, mass: 3, vel: [1, 0, 0] };

  /* ---- domino chain (S2/S3) ---- */
  var chain = group(root, "DominoChain", [0, 0, 0]), p = C.domStart.slice(), dom = [];
  for (var k = 1; k <= 8; k++) {
    var psi = C.domPsi[k - 1] * Math.PI / 180, fx = Math.cos(psi), fz = Math.sin(psi);
    // hinge = front-bottom edge of the domino; local +x = fall direction (yaw so that +x points along (fx,fz))
    var hinge = group(chain, "Domino_" + k + "_Hinge", [p[0] + fx * C.domT / 2, 0, p[1] + fz * C.domT / 2], qy(-psi));
    var mesh = part(hinge, "Domino_" + k + "_Mesh", "cube", [-C.domT / 2, C.domH / 2, 0], [C.domT, C.domH, C.domW],
                    [0.85, 0.65, 0.4], RGM_MAT.wood, RGM_TEX.wood);
    hinge.userData = { phi: 0, omega: 0, state: "idle", psi: psi, mesh: mesh, k: k };
    dom.push(hinge);
    p = [p[0] + fx * C.domD, p[1] + fz * C.domD];
  }
  L.domPos = p;   // last domino centre moved on by one spacing = where the small ball sits
  /* ---- ledge + small ball (S3/S4) ---- */
  var last = dom[7].userData, lpsi = last.psi, lc = [dom[7].localPos[0] - Math.cos(lpsi) * C.domT / 2 + Math.cos(lpsi) * 0.9, dom[7].localPos[2] - Math.sin(lpsi) * C.domT / 2 + Math.sin(lpsi) * 0.9];
  var ledge = group(root, "LedgeAssembly", [0, 0, 0]);
  part(ledge, "Pedestal", "cube", [lc[0], C.pedTop / 2, lc[1] + 0.12], [0.5, C.pedTop, 0.6], [0.8, 0.6, 0.4], RGM_MAT.wood, RGM_TEX.wood);
  var small = group(ledge, "SmallBall_T", [lc[0], C.pedTop + C.smallR, lc[1]]);
  var sSpin = part(small, "SmallBall_Spin", "sphere", [0, 0, 0], [2 * C.smallR, 2 * C.smallR, 2 * C.smallR], [1.0, 0.9, 0.15], RGM_MAT.plastic, null);
  small.add(new SceneNode("BallCamMount", { pos: [0, 0.5, 0] }));
  small.userData = { r: C.smallR, spin: sSpin, mass: 0.4, vel: [0, 0, 0], start: [lc[0], C.pedTop + C.smallR, lc[1]] };
  solid(lc[0] - 0.3, lc[0] + 0.3, lc[1] - 0.2, lc[1] + 0.5);
  L.ledgeEdgeZ = lc[1] + 0.12 + 0.3;   // front edge of the pedestal along +z

  /* ---- seesaw (S4/S5) ---- */
  var sa = group(root, "SeesawAssembly", [0, 0, 0]);
  var post = group(sa, "SeesawPost", [C.seesawX, 0, C.pivotZ]);
  part(post, "SeesawPostMesh", "cube", [0, C.pivotY / 2 - 0.02, 0], [0.3, C.pivotY - 0.04, 0.2], [0.55, 0.4, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  var pivot = group(post, "SeesawPivot", [0, C.pivotY, 0], qx(C.tilt));
  part(pivot, "SeesawPlank", "cube", [0, 0, 0], [0.7, 0.08, 2 * C.arm + 0.2], [0.9, 0.7, 0.45], RGM_MAT.wood, RGM_TEX.wood);
  var bucket = group(pivot, "Bucket", [0, 0.04, -C.arm + 0.1 + 0.0]);
  bucket.localPos = [0, 0.04, -(C.arm - 0.05)];
  part(bucket, "BucketBase", "cube", [0, 0.03, 0], [0.62, 0.06, 0.62], [0.9, 0.3, 0.25], RGM_MAT.plastic, null);
  part(bucket, "BucketLipN", "cube", [0, 0.14, -0.3], [0.62, 0.2, 0.05], [0.9, 0.3, 0.25], RGM_MAT.plastic, null);
  part(bucket, "BucketLipS", "cube", [0, 0.14, 0.3], [0.62, 0.2, 0.05], [0.9, 0.3, 0.25], RGM_MAT.plastic, null);
  part(bucket, "BucketLipE", "cube", [0.3, 0.14, 0], [0.05, 0.2, 0.62], [0.9, 0.3, 0.25], RGM_MAT.plastic, null);
  part(bucket, "BucketLipW", "cube", [-0.3, 0.14, 0], [0.05, 0.2, 0.62], [0.9, 0.3, 0.25], RGM_MAT.plastic, null);
  var rodLen = C.seesawX - C.rodTipX;
  part(pivot, "PusherRod", "cyl", [-rodLen / 2, 0.06, C.arm - 0.1], [0.08, rodLen, 0.08], [0.7, 0.7, 0.75], RGM_MAT.metal, null, qz(Math.PI / 2));
  pivot.userData = { beta: C.tilt, omega: 0, state: "idle", rodLen: rodLen };
  solid(C.seesawX - 0.3, C.seesawX + 0.3, C.pivotZ - 0.3, C.pivotZ + 0.3);

  /* ---- gears (S5/S6) ---- */
  var ga = group(root, "GearAssembly", [0, 0, 0]);
  function gear(name, c, r, color, teeth) {
    var g = group(ga, name + "_Pivot", [c[0], c[1], C.zB]);
    part(g, name + "_Mesh", "cyl", [0, 0, 0], [2 * r, 0.14, 2 * r], color, RGM_MAT.metal, RGM_TEX.woodCyl, qx(Math.PI / 2));
    for (var i = 0; i < teeth; i++) {
      var a = i / teeth * 2 * Math.PI;
      part(g, name + "_Tooth" + i, "cube", [Math.cos(a) * (r + 0.02), Math.sin(a) * (r + 0.02), 0], [0.1, 0.1, 0.14], color, RGM_MAT.metal, null, qz(a));
    }
    g.userData = { angle: 0, r: r };
    // support post (fixed to the floor, a child of the assembly so it does not turn)
    part(ga, name + "_Post", "cube", [c[0], c[1] / 2, C.zB - 0.12], [0.07, c[1], 0.06], [0.4, 0.4, 0.45], RGM_MAT.metal, null);
    return g;
  }
  var gA = gear("GearA", C.gA, C.rA, [0.85, 0.7, 0.2], 12), gC = gear("GearC", C.gC, C.rC, [0.7, 0.75, 0.8], 9), gB = gear("GearB", C.gB, C.rB, [0.85, 0.7, 0.2], 9);
  var lever = group(gA, "GearA_Lever", [0, 0, 0.0]);
  part(lever, "GearA_LeverBar", "cube", [C.leverLen / 2, 0, 0], [C.leverLen, 0.06, 0.08], [0.9, 0.35, 0.3], RGM_MAT.plastic, null);
  var bz = C.blade[2] - C.zB;
  part(gB, "GearB_Axle", "cyl", [0, 0, bz / 2], [0.06, bz, 0.06], [0.7, 0.7, 0.75], RGM_MAT.metal, null, qx(Math.PI / 2));
  var gate = group(gB, "GateArm", [0, 0, bz]);
  part(gate, "GateBlade", "cube", [0, 0.28, 0], [0.08, 0.56, 0.9], [0.9, 0.3, 0.25], RGM_MAT.plastic, null);
  gearConstraint(gC, gA, -C.rA / C.rC, [0, 0, 1]);
  gearConstraint(gB, gC, -C.rC / C.rB, [0, 0, 1]);
  solid(C.gB[0] - 0.5, C.gA[0] + 0.5, C.zB - 0.25, C.zB + 0.15);

  /* ---- exit chute, final ball, plate, door (S6/S7) ---- */
  var ea = group(root, "ExitAssembly", [0, 0, 0]);
  var s0 = C.chuteTop, s1 = C.chuteBot, sm = (s0 + s1) / 2, Lc = (s1 - s0) / Math.cos(C.chuteTilt), pm = chutePoint(sm);
  // chute local +x = downhill direction: yaw so that +x points along the horizontal chute direction, then pitch down by the tilt
  var chute = group(ea, "ExitChute", [pm[0], pm[1] - 0.05 / Math.cos(C.chuteTilt), pm[2]], quat.multiply(qy(Math.atan2(-C.chuteDir[2], C.chuteDir[0])), qz(-C.chuteTilt)));
  part(chute, "ChuteSurface", "cube", [0, 0, 0], [Lc, 0.1, 0.9], [0.85, 0.65, 0.4], RGM_MAT.wood, RGM_TEX.wood);
  part(chute, "ChuteRailL", "cube", [0, 0.1, -0.42], [Lc, 0.12, 0.06], [0.7, 0.5, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  part(chute, "ChuteRailR", "cube", [0, 0.1, 0.42], [Lc, 0.12, 0.06], [0.7, 0.5, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  var supH = pm[1] - 0.1;   // wooden leg from the floor to the underside of the slide at its midpoint
  part(ea, "ChuteSupport", "cube", [pm[0], supH / 2, pm[2]], [0.3, supH, 0.8], [0.6, 0.45, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  // wooden block supporting the top (uphill) end of the slide, where the extra plank was
  var tp = chutePoint(C.chuteTop), topH = tp[1] - 0.1;
  part(ea, "ChuteTopSupport", "cube", [tp[0], topH / 2, tp[2]], [0.3, topH, 0.8], [0.6, 0.45, 0.3], RGM_MAT.wood, RGM_TEX.wood);
  var fin = group(ea, "FinalBall_T", [0, 0, 0]);
  var fSpin = part(fin, "FinalBall_Spin", "sphere", [0, 0, 0], [2 * C.finalR, 2 * C.finalR, 2 * C.finalR], [0.6, 0.3, 0.85], RGM_MAT.plastic, null);
  fin.add(new SceneNode("BallCamMount", { pos: [0, 0.6, 0] }));
  var fs = -0.50, fp = chutePoint(fs);
  fin.localPos = [fp[0], fp[1] + C.finalR / Math.cos(C.chuteTilt), fp[2]];
  fin.userData = { r: C.finalR, spin: fSpin, mass: 1, vel: [0, 0, 0], s: fs };
  var xs = [C.blade[0], chutePoint(C.chuteBot)[0]], zs = [chutePoint(C.chuteBot)[2], C.blade[2]];
  solid(Math.min(xs[0], xs[1]) - 0.2, Math.max(xs[0], xs[1]) + 1.4, Math.min(zs[0], zs[1]) - 0.5, Math.max(zs[0], zs[1]) + 0.9);
  part(ea, "ExitPlate", "cube", [C.plateX, 0.02, C.exitLineZ], [0.7, 0.04, 1.6], [0.3, 0.85, 0.4], RGM_MAT.plastic, null);
  var dh = group(ea, "ExitDoor_Hinge", [C.exitX + 0.08, 0, C.exitLineZ - 1.0]);   // hinge on the north side, the door swings outward into the corridor
  part(dh, "ExitDoor_Mesh", "cube", [0, 1.1, 1.0], [0.12, 2.2, 2.0], [0.55, 0.3, 0.2], RGM_MAT.wood, RGM_TEX.wood);
  dh.userData = { angle: 0, state: "closed" };
  sol.push({ x0: os.origin[0] + C.exitX - 0.1, x1: os.origin[0] + C.exitX + 0.3, z0: os.origin[2] + C.exitLineZ - 1.05, z1: os.origin[2] + C.exitLineZ + 1.05, door: true });

  /* ---- light holders (written by the lights module, nodes belong to the graph) ---- */
  var lh = group(os1, "LightRig", [0, 0, 0]);
  group(lh, "PointLightNode", [0, 3.4, -1.0]);
  group(lh, "FixedSpotNode", [4.5, 4.2, 5.2]);
  group(lh, "TrackSpotNode", [-3.0, 4.6, 3.0]);
  os.solids = sol;
}

function rebuildRGM(state) {
  var L = state.rgm;
  L.steps = []; L.activeNode = null; L.camBall = null; L.log = [];
  L.armed = false; L.running = false; L.paused = false; L.done = false; L.stepIndex = -1;
  state.openSpaces.forEach(function (o) { o.solids = []; });
  state.openSpaces.forEach(function (o) { o.doorOpen = false; });
  if (!state.openSpaces.length) { state.graph = null; return; }
  buildSceneGraph(state);
  initRGMController(state);
}

/*
 * anim/steps/s3_dominoes.js  [A3.2 - Person 2]   STEP 3: eight dominoes fall in a chain with a 90 degree turn.
 * animate : each falling domino is an inverted rod pivoting on its front-bottom edge: phi'' = (3g/2h) sin(phi), light damping,
 *           it stops at 82 degrees. Only the HINGE angle is animated, the mesh child follows (D3).
 * detect  : top front edge of Domino_k (3 sample points, world space) inside the OBB of Domino_k+1 (local-space point test);
 *           for k = 8: sphere-OBB Domino_8 vs SmallBall.
 * react   : Domino_k+1 starts with 60 % of the angular velocity; Domino_8 launches the small ball.   -> S4
 */
function makeS3(c) {
  var D = [], H = [];
  for (var k = 1; k <= 8; k++) { H.push(c.nodes["Domino_" + k + "_Hinge"]); D.push(c.nodes["Domino_" + k + "_Mesh"]); }
  var small = c.nodes.SmallBall_T, PHI_MAX = 82 * Math.PI / 180, hit = [];
  return makeStep("S3", "domino chain", {
    animate: function (c, dt) {
      for (var k = 0; k < 8; k++) {
        var u = H[k].userData; if (u.state !== "falling") continue;
        u.omega += (3 * RGM_G / (2 * RGM.domH)) * Math.sin(u.phi) * dt; u.omega *= (1 - 0.25 * dt); u.phi += u.omega * dt;
        if (u.phi >= PHI_MAX) { u.phi = PHI_MAX; u.omega = 0; u.state = "down"; }
        H[k].localQuat = quat.multiply(qy(-u.psi), qz(-u.phi));
      }
      H.forEach(function (h) { if (h.userData.state === "falling") setActive(c.state, h.userData.mesh); });
      for (var k = 0; k < 7; k++) {            // pairwise detect / react inside the chain
        if (hit[k] || H[k].userData.state === "idle" || H[k + 1].userData.state !== "idle") continue;
        var pts = [-0.3, 0, 0.3].map(function (z) { return mat4.transformPoint(D[k].world, [0.5, 0.5, z / RGM.domW]); });
        if (pts.some(function (p) { return pointInOBB(D[k + 1], p, 0.01); })) {
          hit[k] = true; H[k + 1].userData.state = "falling"; H[k + 1].userData.phi = 0.03; H[k + 1].userData.omega = 0.6 * H[k].userData.omega;
          rgmLog(c.state, "domino " + (k + 1) + " hits domino " + (k + 2));
        }
      }
    },
    detect: function (c) { return H[7].userData.state !== "idle" && sphereOBB(D[7], small.worldPos(), RGM.smallR).hit; },
    react: function (c) {
      var u = H[7].userData, v = Math.max(1.3, Math.min(2.6, 0.5 * u.omega * 0.85));
      small.userData.vel = [Math.cos(u.psi), 0, Math.sin(u.psi)]; small.userData.speed = v; small.userData.mode = "roll";
      startStep(c, 3);
    }
  });
}

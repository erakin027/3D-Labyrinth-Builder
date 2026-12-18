/*
 * camlight/cameras3.js  [A3.2 Task 3 - Person 1]
 * The three A3.2 cameras (keys 4 5 6):
 *   MODE_RGM_SPECTATOR  perspective, eye = player standing at the entrance (a bit raised), looks at the machine
 *   MODE_RGM_BALL       perspective, eye = BallCamMount of the active ball (child of the ball's translation node, so it ignores the ball's spin, D2),
 *                       looks along the ball's direction of motion
 *   MODE_RGM_TOP        orthographic, straight down on the room
 * Position and aim are smoothed so the ball camera does not jitter.
 */
var _bc = { eye: null, look: null };
function getViewProjRGM(state, aspect) {
  var os = state.openSpaces[0], O = os ? os.origin : [0, 0, 0], L = state.rgm;
  if (state.mode === MODE_RGM_TOP) {
    var hh = 8.6, hw = hh * aspect; if (hw < 8.6) { hw = 8.6; hh = hw / aspect; }
    return { view: mat4.lookAt([O[0], 40, O[2]], [O[0], 0, O[2]], [0, 0, -1]), proj: mat4.ortho(-hw, hw, -hh, hh, 1, 80), eye: [O[0], 40, O[2]] };
  }
  if (state.mode === MODE_RGM_BALL && L.camBall) {
    var b = L.camBall, bp = b.worldPos(), mount = b.find("BallCamMount"), dir = b.userData.vel || [1, 0, 0];
    var dl = Math.hypot(dir[0], dir[2]) || 1, d = [dir[0] / dl, 0, dir[2] / dl];
    b.userData.camDir = b.userData.camDir ? vec3.normalize(vec3.lerp(b.userData.camDir, d, 0.08)) : d;
    var cd = b.userData.camDir, r = b.userData.r;
    var eye = [bp[0] - cd[0] * (1.2 + r * 2), bp[1] + 0.5 + r, bp[2] - cd[2] * (1.2 + r * 2)];
    if (mount) { mount.localPos = [eye[0] - bp[0], eye[1] - bp[1], eye[2] - bp[2]]; }
    var look = [bp[0] + cd[0] * 2.0, bp[1] + 0.05, bp[2] + cd[2] * 2.0];
    _bc.eye = _bc.eye ? vec3.lerp(_bc.eye, eye, 0.35) : eye; _bc.look = _bc.look ? vec3.lerp(_bc.look, look, 0.35) : look;
    eye = _bc.eye; look = _bc.look;
    return { view: mat4.lookAt(eye, look, [0, 1, 0]), proj: mat4.perspective(75 * Math.PI / 180, aspect, 0.05, 200), eye: eye };
  }
  var e = [O[0] + 4.0, 1.7, O[2] + 6.6], tgt = [O[0] - 0.5, 0.6, O[2] - 1.2];   // the entrance door (the player stands there)
  return { view: mat4.lookAt(e, tgt, [0, 1, 0]), proj: mat4.perspective(66 * Math.PI / 180, aspect, 0.05, 200), eye: e };
}

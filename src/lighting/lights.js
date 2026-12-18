/*
 * lighting/lights.js  [A3.1 Task 2 - Person 2]
 * Light data model + the two A3.1 scenarios. All lights are STATIONARY. Light = {id, name, type, pos, dir, color,
 * cosInner, cosOuter, atten, on}; type 0 = point, 1 = spot, 2 = directional. The same struct is reused for A3.2.
 */
function makePoint(id, name, pos, color, atten) { return { id: id, name: name, type: 0, pos: pos, dir: [0, -1, 0], color: color, cosInner: 1, cosOuter: 1, atten: atten === undefined ? 0.02 : atten, on: true }; }
function makeSpot(id, name, pos, target, color, innerDeg, outerDeg, atten) {
  return { id: id, name: name, type: 1, pos: pos, dir: vec3.normalize(vec3.sub(target, pos)), color: color,
           cosInner: Math.cos(innerDeg * Math.PI / 180), cosOuter: Math.cos(outerDeg * Math.PI / 180), atten: atten === undefined ? 0.02 : atten, on: true };
}
function makeDir(id, name, dir, color) { return { id: id, name: name, type: 2, pos: [0, 10, 0], dir: vec3.normalize(dir), color: color, cosInner: 1, cosOuter: 1, atten: 0, on: true }; }

// Centre of the two demo obstacles (or the maze centre) -- the lights are laid out around it.
function _demoCenter(state) {
  var ids = (state.a31 && state.a31.demoIds) || [], pts = [];
  state.obstacles.forEach(function (o) { if (ids.indexOf(o.id) >= 0) pts.push(o.position); });
  if (!pts.length) return [state.grid.cols * CELL / 2, 0, state.grid.rows * CELL / 2];
  var c = [0, 0, 0]; pts.forEach(function (p) { c[0] += p[0] / pts.length; c[2] += p[2] / pts.length; });
  return c;
}

// (a) one white light -- reproduces the single-light look of Figure 1; (b) three coloured lights incl. a spotlight.
function setLightSet(state, name) {
  var c = _demoCenter(state);
  if (name === "single") {
    state.lights = [makePoint(0, "White point", [c[0] - 1.2, 3.2, c[2] + 2.0], [1.0, 1.0, 1.0], 0.012)];
  } else {
    state.lights = [
      makePoint(0, "Warm point", [c[0] - 3.6, 2.6, c[2] + 1.8], [1.0, 0.55, 0.25], 0.03),
      makePoint(1, "Cool point", [c[0] + 3.6, 2.6, c[2] + 1.8], [0.25, 0.5, 1.0], 0.03),
      makeSpot(2, "Green spot", [c[0], 4.4, c[2] - 0.5], [c[0], 0.6, c[2]], [0.35, 1.0, 0.45], 14, 24, 0.01)
    ];
  }
  state.lightSet = name;
}
function toggleLight(state, i) { if (state.lights[i]) state.lights[i].on = !state.lights[i].on; }

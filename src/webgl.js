/*
 * webgl.js  [Set 1]
 * WebGL context creation, shader compile/link helpers (reused from A1),
 * and canvas resizing. 3D needs a depth buffer, requested here.
 */

var gl = null;   // global context, set by initGL()

// Compile one shader; throws with the GLSL log on failure (same as A1).
function compileShader(gl, shaderSource, shaderType) {
  var shader = gl.createShader(shaderType);
  gl.shaderSource(shader, shaderSource);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw "could not compile shader:" + gl.getShaderInfoLog(shader);
  }
  return shader;
}

// Link a vertex + fragment shader into a program; throws on failure (same as A1).
function createProgram(gl, vertexShader, fragmentShader) {
  var program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw "program failed to link:" + gl.getProgramInfoLog(program);
  }
  return program;
}

// Match the canvas pixel size to its CSS size (and the HUD overlay, if present).
function resizeCanvas(canvas, gl) {
  var w = canvas.clientWidth || canvas.width;
  var h = canvas.clientHeight || canvas.height;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    var hud = document.getElementById("hud");
    if (hud) { hud.width = w; hud.height = h; }
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
}

// Create the WebGL context with a depth buffer and enable depth testing.
function initGL(canvas) {
  gl = canvas.getContext("webgl", { antialias: true, depth: true, alpha: false });
  if (!gl) {
    alert("WebGL not supported");
    throw "WebGL is not supported";
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  resizeCanvas(canvas, gl);
  window.addEventListener("resize", function () { resizeCanvas(canvas, gl); });
  return gl;
}

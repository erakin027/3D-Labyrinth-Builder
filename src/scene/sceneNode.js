/*
 * scene/sceneNode.js  [A3.2 Task 1 - Person 3]
 * SceneNode: one node of the scene graph. Every node stores a LOCAL transform (position, quaternion, scale) relative
 * to its parent; the WORLD matrix is the parent's world matrix times the local matrix and is recomputed by
 * updateWorld() (called for the whole tree once per frame, after constraints). Moving a parent therefore moves the
 * whole subtree: this is how dependencies such as "the domino mesh falls with its hinge" or "the ball camera follows
 * the marble" are expressed. Scaled mesh nodes are always leaves, so child frames are never skewed.
 *
 *   node.add(child) / remove(child) / find(name) / traverse(fn, depth)
 *   node.attach(newParent)  re-parents while keeping the WORLD pose (used when the small ball lands in the bucket)
 *   node.worldPos() / worldQuat() / world (mat4)
 *   node.constraints[]  functions fn(node, dt) run before the world matrices are rebuilt (gear, look-at, follow ...)
 *   node.collider = {type:'sphere', r} | {type:'obb'}   (the OBB is the node's own scaled unit cube)
 */
function SceneNode(name, opts) {
  opts = opts || {};
  this.name = name;
  this.parent = null;
  this.children = [];
  this.mesh = opts.mesh || null;           // mesh from primitives.js (unit sized), drawn with the node's world matrix
  this.material = opts.material || null;   // {Ka,Kd,Ks,shininess}
  this.tex = opts.tex || null;             // {mode,uvMode,cells} or null
  this.tint = opts.tint || [1, 1, 1];
  this.visible = true;
  this.localPos = opts.pos ? opts.pos.slice() : [0, 0, 0];
  this.localQuat = opts.quat ? opts.quat.slice() : [0, 0, 0, 1];
  this.localScale = opts.scale ? opts.scale.slice() : [1, 1, 1];
  this.constraints = [];
  this.collider = opts.collider || null;
  this.userData = {};
  this.world = mat4.identity();
  this._wq = [0, 0, 0, 1];
}

SceneNode.prototype.add = function (child) {
  if (child.parent) child.parent.remove(child);
  child.parent = this; this.children.push(child); return child;
};
SceneNode.prototype.remove = function (child) {
  var i = this.children.indexOf(child);
  if (i >= 0) { this.children.splice(i, 1); child.parent = null; }
};
SceneNode.prototype.depth = function () { var d = 0, n = this; while (n.parent) { d++; n = n.parent; } return d; };
SceneNode.prototype.find = function (name) {
  if (this.name === name) return this;
  for (var i = 0; i < this.children.length; i++) { var r = this.children[i].find(name); if (r) return r; }
  return null;
};
SceneNode.prototype.traverse = function (fn, depth) {
  depth = depth || 0; fn(this, depth);
  for (var i = 0; i < this.children.length; i++) this.children[i].traverse(fn, depth + 1);
};
SceneNode.prototype.localMatrix = function () {
  return mat4.multiply(mat4.translation(this.localPos[0], this.localPos[1], this.localPos[2]),
         mat4.multiply(mat4.fromQuat(this.localQuat), mat4.scaling(this.localScale[0], this.localScale[1], this.localScale[2])));
};
// Recompute world matrix + world quaternion of this node and its whole subtree.
SceneNode.prototype.updateWorld = function (parent) {
  var L = this.localMatrix();
  if (parent) { this.world = mat4.multiply(parent.world, L); this._wq = quat.normalize(quat.multiply(parent._wq, this.localQuat)); }
  else { this.world = L; this._wq = this.localQuat.slice(); }
  for (var i = 0; i < this.children.length; i++) this.children[i].updateWorld(this);
};
SceneNode.prototype.worldPos = function () { return [this.world[12], this.world[13], this.world[14]]; };
SceneNode.prototype.worldQuat = function () { return this._wq; };
// Re-parent but keep the world pose (parents carry no scale, so a position + quaternion are enough).
SceneNode.prototype.attach = function (newParent) {
  var wp = this.worldPos(), wq = this._wq;
  newParent.add(this);
  var inv = mat4.invert(newParent.world), lp = mat4.transformPoint(inv, wp);
  this.localPos = [lp[0], lp[1], lp[2]];
  this.localQuat = quat.normalize(quat.multiply(quat.conjugate(newParent._wq), wq));
};

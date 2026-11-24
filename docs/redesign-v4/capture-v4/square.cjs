const assert = require('node:assert/strict');
function square(objects, u = 1) {
  const points = ['coverTL', 'coverTR', 'coverBR', 'coverBL'].map(key => objects[key]);
  if (points.some(p => !p)) return { pass: false, why: 'PLANNED coverTL/TR/BR/BL anchors absent' };
  const edges = points.map((p, i) => Math.hypot(p.x - points[(i + 1) % 4].x, p.y - points[(i + 1) % 4].y));
  const angles = points.map((p, i) => {
    const a = points[(i + 3) % 4], b = points[(i + 1) % 4];
    return Math.acos(Math.max(-1, Math.min(1, ((a.x - p.x) * (b.x - p.x) + (a.y - p.y) * (b.y - p.y)) / (edges[(i + 3) % 4] * edges[i])))) * 180 / Math.PI;
  });
  const error = Math.max(Math.abs(edges[0] / edges[2] - 1), Math.abs(edges[1] / edges[3] - 1));
  return { points, edges, angles, oppositeEdgeError: error, pass: error <= .02 && angles.every(a => Math.abs(a - 90) <= 1.5) && Math.min(...edges) / Math.max(...edges) >= .98 && Math.min(...edges) / u >= 400 };
}
assert(square({ coverTL: { x: 0, y: 0 }, coverTR: { x: 440, y: 0 }, coverBR: { x: 440, y: 440 }, coverBL: { x: 0, y: 440 } }).pass);
assert(!square({}).pass);
assert(!square({ coverTL: { x: 0, y: 0 }, coverTR: { x: 440, y: 0 }, coverBR: { x: 420, y: 300 }, coverBL: { x: 0, y: 440 } }).pass);
module.exports = square;

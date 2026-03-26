// ============================================================
// UTILITY FUNCTIONS & A* PATHFINDING
// ============================================================
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(x1, y1, x2, y2) { return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2); }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
function randInt(lo, hi) { return Math.floor(rand(lo, hi + 1)); }
function angleDiff(a, b) { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; return d < -Math.PI ? d + Math.PI * 2 : d; }

function isRoadTile(r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
  const t = mapGrid[r][c].type;
  return t === T_ROAD || t === T_HWY || t === T_ALLEY;
}

// ---- A* Priority Queue (min-heap) ----
class MinHeap {
  constructor() { this.data = []; }
  push(item) { this.data.push(item); this._up(this.data.length - 1); }
  pop() {
    const top = this.data[0]; const last = this.data.pop();
    if (this.data.length > 0) { this.data[0] = last; this._down(0); }
    return top;
  }
  get size() { return this.data.length; }
  _up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.data[i].f >= this.data[p].f) break;
      [this.data[i], this.data[p]] = [this.data[p], this.data[i]]; i = p;
    }
  }
  _down(i) {
    const n = this.data.length;
    while (true) {
      let s = i, l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this.data[l].f < this.data[s].f) s = l;
      if (r < n && this.data[r].f < this.data[s].f) s = r;
      if (s === i) break;
      [this.data[i], this.data[s]] = [this.data[s], this.data[i]]; i = s;
    }
  }
}

// ---- A* Algorithm ----
// Graph: graphNodes[], each node = { x, y, edges:[{to, cost}] }
let graphNodes = [];

function findNearestNode(wx, wy) {
  let best = -1, bestD = Infinity;
  for (let i = 0; i < graphNodes.length; i++) {
    const d = dist(wx, wy, graphNodes[i].x, graphNodes[i].y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function aStar(startIdx, endIdx) {
  if (startIdx < 0 || endIdx < 0 || startIdx === endIdx) return [];
  const n = graphNodes.length;
  const gCost = new Float32Array(n).fill(Infinity);
  const parent = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  gCost[startIdx] = 0;

  const heap = new MinHeap();
  heap.push({ idx: startIdx, f: dist(graphNodes[startIdx].x, graphNodes[startIdx].y, graphNodes[endIdx].x, graphNodes[endIdx].y) });

  while (heap.size > 0) {
    const { idx } = heap.pop();
    if (idx === endIdx) break;
    if (closed[idx]) continue;
    closed[idx] = 1;

    for (const edge of graphNodes[idx].edges) {
      if (closed[edge.to]) continue;
      const ng = gCost[idx] + edge.cost;
      if (ng < gCost[edge.to]) {
        gCost[edge.to] = ng;
        parent[edge.to] = idx;
        const h = dist(graphNodes[edge.to].x, graphNodes[edge.to].y, graphNodes[endIdx].x, graphNodes[endIdx].y);
        heap.push({ idx: edge.to, f: ng + h });
      }
    }
  }

  // Reconstruct path
  const path = [];
  let cur = endIdx;
  while (cur !== -1 && cur !== startIdx) { path.unshift(cur); cur = parent[cur]; }
  if (cur === startIdx) path.unshift(startIdx);
  else return []; // no path found
  return path;
}

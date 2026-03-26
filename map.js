// ============================================================
// MAP GENERATION & GRAPH BUILDING
// ============================================================
let mapGrid = []; // [row][col] = { type, color }
let buildingColors = [];

const BLDG_PALETTES = [
  '#3d2b1f','#4a3728','#5c4033','#2c3e50','#34495e','#37474f',
  '#455a64','#4e342e','#5d4037','#424242','#4a4a5a','#3a3a4a',
  '#2d2d3d','#4b3621','#3e2723','#263238','#1a237e','#311b92'
];

function generateMap() {
  // Reset
  mapGrid = [];
  graphNodes = [];
  buildingColors = [];

  // Init all as building
  for (let r = 0; r < ROWS; r++) {
    mapGrid[r] = [];
    for (let c = 0; c < COLS; c++) {
      mapGrid[r][c] = { type: T_BLDG, color: null };
    }
  }

  // Define road positions
  const hwyH = [0, 1, 39, 40, 41, 79, 80, 81, 118, 119]; // horizontal highway rows
  const hwyV = [0, 1, 39, 40, 41, 79, 80, 81, 118, 119]; // vertical highway cols
  const mainH = [10, 11, 20, 21, 30, 31, 50, 51, 60, 61, 70, 71, 90, 91, 100, 101, 110, 111];
  const mainV = [10, 11, 20, 21, 30, 31, 50, 51, 60, 61, 70, 71, 90, 91, 100, 101, 110, 111];

  // Paint highways
  for (const r of hwyH) if (r < ROWS) for (let c = 0; c < COLS; c++) mapGrid[r][c].type = T_HWY;
  for (const c of hwyV) if (c < COLS) for (let r = 0; r < ROWS; r++) mapGrid[r][c].type = T_HWY;

  // Paint main roads
  for (const r of mainH) if (r < ROWS) for (let c = 0; c < COLS; c++) if (mapGrid[r][c].type === T_BLDG) mapGrid[r][c].type = T_ROAD;
  for (const c of mainV) if (c < COLS) for (let r = 0; r < ROWS; r++) if (mapGrid[r][c].type === T_BLDG) mapGrid[r][c].type = T_ROAD;

  // Add random alleys through some building blocks
  for (let i = 0; i < 60; i++) {
    const isH = Math.random() > 0.5;
    const startR = randInt(2, ROWS - 3);
    const startC = randInt(2, COLS - 3);
    const len = randInt(3, 8);
    for (let j = 0; j < len; j++) {
      const r = isH ? startR : clamp(startR + j, 0, ROWS - 1);
      const c = isH ? clamp(startC + j, 0, COLS - 1) : startC;
      if (mapGrid[r][c].type === T_BLDG) mapGrid[r][c].type = T_ALLEY;
    }
  }

  // Add parks (grass patches)
  const parkSpots = [[15, 15], [55, 25], [25, 85], [95, 55], [65, 95], [45, 65], [85, 15], [105, 45]];
  for (const [pr, pc] of parkSpots) {
    const sz = randInt(3, 6);
    for (let dr = -sz; dr <= sz; dr++)
      for (let dc = -sz; dc <= sz; dc++) {
        const r = pr + dr, c = pc + dc;
        if (r > 1 && r < ROWS - 2 && c > 1 && c < COLS - 2 && mapGrid[r][c].type === T_BLDG)
          mapGrid[r][c].type = T_GRASS;
      }
  }

  // Color buildings by zone
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (mapGrid[r][c].type === T_BLDG) {
        const zone = Math.floor(r / 30) * 4 + Math.floor(c / 30);
        const palIdx = (zone * 3 + ((r * 7 + c * 13) % 5)) % BLDG_PALETTES.length;
        const base = BLDG_PALETTES[palIdx];
        mapGrid[r][c].color = base;
      }

  buildGraph();
}

// Build A* graph from road intersections
function buildGraph() {
  graphNodes = [];
  const nodeMap = {}; // "r,c" -> index

  // Collect all unique road row/col positions for intersections
  const roadRows = new Set(), roadCols = new Set();
  const roadRowsList = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 119];
  const roadColsList = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 119];

  // Create nodes at intersections
  for (const r of roadRowsList) {
    for (const c of roadColsList) {
      if (r >= ROWS || c >= COLS) continue;
      const key = `${r},${c}`;
      const idx = graphNodes.length;
      graphNodes.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, edges: [] });
      nodeMap[key] = idx;
    }
  }

  // Add nodes at alley connections to the main grid
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (mapGrid[r][c].type === T_ALLEY) {
        // Check if adjacent to a road intersection
        for (const rr of roadRowsList) {
          if (Math.abs(r - rr) <= 1) {
            for (const cc of roadColsList) {
              if (Math.abs(c - cc) <= 1) {
                const key = `${r},${c}`;
                if (!nodeMap[key]) {
                  nodeMap[key] = graphNodes.length;
                  graphNodes.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, edges: [] });
                }
              }
            }
          }
        }
      }
    }

  // Connect nodes: for each pair of nodes in the same row or column, check if there's a continuous road between them
  const sortedKeys = Object.keys(nodeMap);
  const nodeList = sortedKeys.map(k => ({ key: k, r: parseInt(k.split(',')[0]), c: parseInt(k.split(',')[1]), idx: nodeMap[k] }));

  // Connect horizontal neighbors (same row)
  const byRow = {};
  for (const n of nodeList) { if (!byRow[n.r]) byRow[n.r] = []; byRow[n.r].push(n); }
  for (const r in byRow) {
    const row = byRow[r].sort((a, b) => a.c - b.c);
    for (let i = 0; i < row.length - 1; i++) {
      const a = row[i], b = row[i + 1];
      // Check if road exists between them
      let connected = true;
      for (let cc = a.c; cc <= b.c; cc++) {
        if (!isRoadTile(a.r, cc)) { connected = false; break; }
      }
      if (connected) {
        const cost = dist(graphNodes[a.idx].x, graphNodes[a.idx].y, graphNodes[b.idx].x, graphNodes[b.idx].y);
        graphNodes[a.idx].edges.push({ to: b.idx, cost });
        graphNodes[b.idx].edges.push({ to: a.idx, cost });
      }
    }
  }

  // Connect vertical neighbors (same col)
  const byCol = {};
  for (const n of nodeList) { if (!byCol[n.c]) byCol[n.c] = []; byCol[n.c].push(n); }
  for (const c in byCol) {
    const col = byCol[c].sort((a, b) => a.r - b.r);
    for (let i = 0; i < col.length - 1; i++) {
      const a = col[i], b = col[i + 1];
      let connected = true;
      for (let rr = a.r; rr <= b.r; rr++) {
        if (!isRoadTile(rr, a.c)) { connected = false; break; }
      }
      if (connected) {
        const cost = dist(graphNodes[a.idx].x, graphNodes[a.idx].y, graphNodes[b.idx].x, graphNodes[b.idx].y);
        graphNodes[a.idx].edges.push({ to: b.idx, cost });
        graphNodes[b.idx].edges.push({ to: a.idx, cost });
      }
    }
  }
}

// Pre-render minimap to offscreen canvas
let minimapCanvas = null;
function createMinimap() {
  minimapCanvas = document.createElement('canvas');
  minimapCanvas.width = COLS;
  minimapCanvas.height = ROWS;
  const mc = minimapCanvas.getContext('2d');
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = mapGrid[r][c].type;
      mc.fillStyle = t === T_ROAD ? '#555' : t === T_HWY ? '#666' : t === T_ALLEY ? '#444' : t === T_GRASS ? '#2a4a20' : '#1a1a22';
      mc.fillRect(c, r, 1, 1);
    }
  }
}

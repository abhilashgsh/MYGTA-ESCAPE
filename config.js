// ============================================================
// CONFIGURATION & CONSTANTS
// ============================================================
const TILE = 32;
const COLS = 120, ROWS = 120;
const WORLD_W = COLS * TILE, WORLD_H = ROWS * TILE;

// Tile types
const T_ROAD = 0, T_BLDG = 1, T_GRASS = 2, T_HWY = 3, T_ALLEY = 4;

// Vehicle presets: [maxSpeed, accel, handling, friction, durability, width, height, color, name]
const VEHICLES = {
  sports: { maxSpd: 7, acc: 0.14, hand: 0.055, fric: 0.975, dur: 120, w: 14, h: 28, col: '#ff2255', name: 'SPORTS CAR' },
  bike:   { maxSpd: 6.2, acc: 0.18, hand: 0.075, fric: 0.97, dur: 70, w: 8, h: 22, col: '#ffaa00', name: 'MOTORCYCLE' },
  truck:  { maxSpd: 4.5, acc: 0.07, hand: 0.035, fric: 0.98, dur: 250, w: 20, h: 38, col: '#4488ff', name: 'HEAVY TRUCK' }
};

// Police types
const POLICE_TYPES = {
  car:  { maxSpd: 5.5, acc: 0.1, hand: 0.045, fric: 0.975, w: 14, h: 28, col: '#e8e8f0' },
  bike: { maxSpd: 6.5, acc: 0.15, hand: 0.07, fric: 0.97, w: 8, h: 22, col: '#3355aa' },
  suv:  { maxSpd: 4.8, acc: 0.08, hand: 0.035, fric: 0.98, w: 18, h: 34, col: '#556677' }
};

// Wanted level configs: [maxPolice, spawnInterval(frames), types, prediction]
const WANTED_CFG = [
  { max: 1, interval: 600, types: ['car'], predict: false },
  { max: 2, interval: 500, types: ['car'], predict: false },
  { max: 4, interval: 400, types: ['car', 'bike'], predict: false },
  { max: 6, interval: 300, types: ['car', 'bike', 'suv'], predict: true },
  { max: 9, interval: 200, types: ['car', 'bike', 'suv'], predict: true }
];

// Difficulty multipliers
const DIFFICULTY = [
  { name: 'EASY', spdMul: 0.75, reactMul: 1.5, wantedMul: 0.6 },
  { name: 'MEDIUM', spdMul: 1.0, reactMul: 1.0, wantedMul: 1.0 },
  { name: 'HARD', spdMul: 1.15, reactMul: 0.6, wantedMul: 1.5 }
];

// Colors
const ROAD_COL = '#2a2a2e';
const HWY_COL = '#333338';
const ALLEY_COL = '#222226';
const GRASS_COL = '#1a3318';
const MARK_COL = '#555';
const MARK_HWY = '#aa8800';

let currentDifficulty = 1;
function setDifficulty(d) {
  currentDifficulty = d;
  document.querySelectorAll('.diff-btn').forEach((b, i) => b.classList.toggle('active', i === d));
}

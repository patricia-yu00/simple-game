// ─── Constants ───────────────────────────────────────────────────────────────
const TILE_SIZE = 48;
const MAP_COLS = 20;
const MAP_ROWS = 15;

// Tile type IDs
const GRASS      = 0;
const TALL_GRASS = 1;
const TREE       = 2;
const PATH       = 3;

// Tile colors (used to draw tiles as colored rectangles)
const TILE_COLORS = {
  [GRASS]:      0x4a8c3f,
  [TALL_GRASS]: 0x2db84b,
  [TREE]:       0x1a5c1a,
  [PATH]:       0xc9a96e,
};

// ─── Map Data ────────────────────────────────────────────────────────────────
// 20 columns × 15 rows. 2 = tree (blocks), 1 = tall grass, 3 = path, 0 = grass
const MAP = [
  [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
  [2,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,2],
  [2,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,2],
  [2,0,0,2,2,0,0,0,0,3,3,3,0,0,0,0,0,0,0,2],
  [2,0,0,2,2,0,0,0,0,3,3,3,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,3,3,3,0,0,0,2,2,0,0,2],
  [2,0,1,1,0,0,0,0,0,3,3,3,0,0,0,2,2,0,0,2],
  [2,0,1,1,0,0,0,0,0,3,3,3,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,3,3,3,0,0,0,0,1,1,0,2],
  [2,0,0,0,2,2,0,0,0,3,3,3,0,0,0,0,1,1,0,2],
  [2,0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,1,1,1,0,0,0,0,2,2,0,0,0,2],
  [2,0,0,0,0,0,0,1,1,1,0,0,0,0,2,2,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
];

// ─── Player State ─────────────────────────────────────────────────────────────
let player;            // Phaser Rectangle game object
let playerTileX = 10; // starting column (on the path)
let playerTileY = 7;  // starting row
let isMoving = false;  // true while tween is in progress
let facing = 'down';   // 'up' | 'down' | 'left' | 'right'

// ─── Phaser Config ───────────────────────────────────────────────────────────
// Requires Phaser loaded globally via CDN <script> in index.html before this file.
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#000000',
  pixelArt: true,
  scene: { preload, create, update },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

const game = new Phaser.Game(config);

function preload() {}
function create() {}
function update() {}

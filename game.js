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
let isMoving = false;  // true while tween is in progress — used by tryMove() in Task 6
let facing = 'down';   // 'up' | 'down' | 'left' | 'right' — used by tryMove() in Task 6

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
function create() {
  // Draw each tile as a colored rectangle using Phaser Graphics
  const gfx = this.add.graphics();

  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      const tileType = MAP[row][col];
      const color = TILE_COLORS[tileType];
      if (color === undefined) throw new Error(`Unknown tile type ${tileType} at [${row}][${col}]`);
      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;
      gfx.fillStyle(color, 1);
      gfx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    }
  }

  // Draw subtle grid lines so tiles are visually distinct
  gfx.lineStyle(1, 0x000000, 0.15);
  for (let row = 0; row <= MAP_ROWS; row++) {
    gfx.lineBetween(0, row * TILE_SIZE, MAP_COLS * TILE_SIZE, row * TILE_SIZE);
  }
  for (let col = 0; col <= MAP_COLS; col++) {
    gfx.lineBetween(col * TILE_SIZE, 0, col * TILE_SIZE, MAP_ROWS * TILE_SIZE);
  }

  // Player: a colored rectangle (swap for sprite sheet later)
  const px = playerTileX * TILE_SIZE + TILE_SIZE / 2;
  const py = playerTileY * TILE_SIZE + TILE_SIZE / 2;
  player = this.add.rectangle(px, py, TILE_SIZE * 0.6, TILE_SIZE * 0.75, 0xe63946);
  player.setDepth(1);

  // Camera
  const worldW = MAP_COLS * TILE_SIZE; // 960
  const worldH = MAP_ROWS * TILE_SIZE; // 720
  this.cameras.main.setBounds(0, 0, worldW, worldH);
  this.cameras.main.startFollow(player, true, 1, 1);
  this.cameras.main.setZoom(1);
}
function update(time, delta) {}

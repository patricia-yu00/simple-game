// ─── Constants ───────────────────────────────────────────────────────────────
const TILE_SIZE = 48;
const MAP_COLS = 20;
const MAP_ROWS = 15;

// Tile type IDs
const GRASS      = 0;
const TALL_GRASS = 1;
const TREE       = 2;
const PATH       = 3;
const BOARD = 4;  // notice board — adjacent interact opens modal
const NOOK  = 5;  // hidden walkable tile where feather sits

// Tile colors (used to draw tiles as colored rectangles)
const TILE_COLORS = {
  [GRASS]:      0x4a8c3f,
  [TALL_GRASS]: 0x2db84b,
  [TREE]:       0x1a5c1a,
  [PATH]:       0xc9a96e,
  [BOARD]:      0xa0785a,  // warm brown post
  [NOOK]:       0x4a8c3f,  // same as grass — looks ordinary
};

// ─── World State ─────────────────────────────────────────────────────────────
const state = {
  featherFound:    false,  // true once player collects the feather
  featherReturned: false,  // true once NPC dialogue has been triggered with feather
};

// Extensibility hook — future events (new NPCs, seasons, etc.) register here
const EVENTS = [];

// ─── NPC ──────────────────────────────────────────────────────────────────────
const NPC_WAYPOINTS = [
  { col: 5, row: 5 },
  { col: 8, row: 5 },
  { col: 8, row: 9 },
  { col: 5, row: 9 },
];
let npcWaypointIndex = 0;
let npcTileX = NPC_WAYPOINTS[0].col;
let npcTileY = NPC_WAYPOINTS[0].row;
let npcMoveTimer = 0;
const NPC_MOVE_INTERVAL = 600; // ms between NPC steps

// ─── Map Data ────────────────────────────────────────────────────────────────
// 20 columns × 15 rows. 0=grass, 1=tall grass, 2=tree (blocks), 3=path, 4=board, 5=nook
const MAP = [
  [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
  [2,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,2],
  [2,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,2],
  [2,0,0,2,2,0,0,0,0,3,3,3,0,0,0,0,0,5,0,2],
  [2,0,0,2,2,0,0,0,0,3,3,3,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,3,3,3,0,0,0,2,2,0,0,2],
  [2,0,1,1,0,0,0,0,0,3,3,3,0,0,0,2,2,0,0,2],
  [2,4,1,1,0,0,0,0,0,3,3,3,0,0,0,0,0,0,0,2],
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
let boardOpen = false;  // true while the notice board modal is showing
let dialogueOpen = false;  // true while NPC speech bubble is showing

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
      if (tileType === TREE) {
        gfx.fillStyle(0x0d3d0d, 1);
        gfx.fillRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16);
      }
      if (tileType === TALL_GRASS) {
        // small darker blades hint
        gfx.fillStyle(0x1fa83a, 0.6);
        gfx.fillRect(x + 6,  y + 16, 6, 20);
        gfx.fillRect(x + 18, y + 10, 6, 26);
        gfx.fillRect(x + 30, y + 14, 6, 22);
      }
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

  // Small exclamation above board tile so player notices it
  const bx = 1 * TILE_SIZE + TILE_SIZE / 2;
  const by = 7 * TILE_SIZE - 8;
  this.add.text(bx, by, '!', {
    fontFamily: 'monospace',
    fontSize: '16px',
    color: '#f5e642',
  }).setOrigin(0.5, 1).setDepth(2);

  // Player: a colored rectangle (swap for sprite sheet later)
  const px = playerTileX * TILE_SIZE + TILE_SIZE / 2;
  const py = playerTileY * TILE_SIZE + TILE_SIZE / 2;
  player = this.add.rectangle(px, py, TILE_SIZE * 0.6, TILE_SIZE * 0.75, 0xe63946);
  player.setDepth(1);

  // ── Glowing feather (placeholder rectangle, swap for sprite later) ────────────
  const featherX = 17 * TILE_SIZE + TILE_SIZE / 2;  // col 17, row 3
  const featherY = 3  * TILE_SIZE + TILE_SIZE / 2;
  this._feather = this.add.rectangle(featherX, featherY, 14, 20, 0xf5e642);
  this._feather.setDepth(1);

  // Pulse tween: alpha oscillates to give a glowing effect
  this.tweens.add({
    targets: this._feather,
    alpha: { from: 0.4, to: 1 },
    duration: 800,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  // ── Wandering NPC (placeholder rectangle, swap for sprite later) ─────────────
  const npcStartX = npcTileX * TILE_SIZE + TILE_SIZE / 2;
  const npcStartY = npcTileY * TILE_SIZE + TILE_SIZE / 2;
  this._npc = this.add.rectangle(npcStartX, npcStartY, TILE_SIZE * 0.6, TILE_SIZE * 0.75, 0x5ba4cf);
  this._npc.setDepth(1);

  // Camera
  const worldW = MAP_COLS * TILE_SIZE; // 960
  const worldH = MAP_ROWS * TILE_SIZE; // 720
  this.cameras.main.setBounds(0, 0, worldW, worldH);
  this.cameras.main.startFollow(player, true, 1, 1);
  this.cameras.main.setZoom(1);

  // ── Notice board modal (hidden until triggered) ──────────────────────────────
  this._boardModal = this.add.container(0, 0).setDepth(10).setVisible(false);

  // Dark semi-transparent backdrop
  const backdrop = this.add.rectangle(400, 300, 340, 140, 0x1a0e00, 0.88);
  backdrop.setStrokeStyle(3, 0xc9a96e);

  // Two lines of text — content swapped at open time
  this._boardText = this.add.text(400, 285, '', {
    fontFamily: 'monospace',
    fontSize: '13px',
    color: '#f5e6c8',
    wordWrap: { width: 300 },
    align: 'center',
  });
  this._boardText.setOrigin(0.5, 0.5);

  const hint = this.add.text(400, 340, '[ SPACE to close ]', {
    fontFamily: 'monospace',
    fontSize: '10px',
    color: '#a08060',
  });
  hint.setOrigin(0.5, 0.5);

  this._boardModal.add([backdrop, this._boardText, hint]);

  // Fix modal to camera so it doesn't scroll with the world
  this._boardModal.setScrollFactor(0);

  // ── NPC speech bubble (hidden until triggered) ────────────────────────────────
  this._bubble = this.add.container(0, 0).setDepth(10).setVisible(false);

  const bubbleBg = this.add.rectangle(0, 0, 220, 60, 0xfdf6e3, 1);
  bubbleBg.setStrokeStyle(2, 0x8b6f47);
  this._bubbleText = this.add.text(0, 0, '', {
    fontFamily: 'monospace',
    fontSize: '11px',
    color: '#3d2b1f',
    wordWrap: { width: 200 },
    align: 'center',
  });
  this._bubbleText.setOrigin(0.5, 0.5);
  this._bubble.add([bubbleBg, this._bubbleText]);

  // Input
  this.cursors = this.input.keyboard.createCursorKeys();
  this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  this._moveTimer = 0;
  this._moveDelay = 170;  // ms before held key repeats
  this._moveRepeat = 100; // ms between repeats while held
  this._heldFrames = 0;
}

// ─── Movement ────────────────────────────────────────────────────────────────
function tryMove(scene, dx, dy, dir) {
  const nextCol = playerTileX + dx;
  const nextRow = playerTileY + dy;

  // Boundary check
  if (nextCol < 0 || nextCol >= MAP_COLS || nextRow < 0 || nextRow >= MAP_ROWS) return;

  const tileType = MAP[nextRow][nextCol];

  // Collision: trees block movement
  if (tileType === TREE) return;

  // Commit move
  facing = dir;
  // Visual direction hint via tint (placeholder until real sprite is added)
  const tints = { up: 0xff6b6b, down: 0xe63946, left: 0xc0392b, right: 0xff8a80 };
  player.setFillStyle(tints[dir]);
  playerTileX = nextCol;
  playerTileY = nextRow;
  isMoving = true;

  const targetX = playerTileX * TILE_SIZE + TILE_SIZE / 2;
  const targetY = playerTileY * TILE_SIZE + TILE_SIZE / 2;

  scene.tweens.add({
    targets: player,
    x: targetX,
    y: targetY,
    duration: 150,
    ease: 'Linear',
    onComplete: () => {
      isMoving = false;
      // Tall grass encounter check
      if (tileType === TALL_GRASS) {
        console.log('encounter check');
      }
    },
  });
}

function openBoard(scene) {
  boardOpen = true;
  const msg = state.featherReturned
    ? '"Hope the meadow treats you well."\n\n— A friend'
    : '"Left something for you by the old tree —\nsorry I couldn\'t stay.\n\n— A friend"';
  scene._boardText.setText(msg);
  scene._boardModal.setVisible(true);
}

function closeBoard(scene) {
  boardOpen = false;
  scene._boardModal.setVisible(false);
}

function openDialogue(scene) {
  dialogueOpen = true;
  const line = state.featherFound && !state.featherReturned
    ? '"Oh! You found it.\nI left that there years ago."'
    : state.featherReturned
      ? '"It\'s a good day for a walk, isn\'t it?"'
      : '"Beautiful day, isn\'t it?"';

  if (state.featherFound && !state.featherReturned) {
    state.featherReturned = true;
  }

  scene._bubbleText.setText(line);
  // Position bubble above NPC using live visual position (not tile coords)
  scene._bubble.setPosition(scene._npc.x, scene._npc.y - 50);
  scene._bubble.setVisible(true);
}

function closeDialogue(scene) {
  dialogueOpen = false;
  scene._bubble.setVisible(false);
}

function update(time, delta) {
  // Modal / dialogue: Space dismisses whichever is open
  if (dialogueOpen) {
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) closeDialogue(this);
    return;
  }
  if (boardOpen) {
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) closeBoard(this);
    return;  // swallow all other input while modal is open
  }

  if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
    // NPC dialogue takes priority over board if player is adjacent to NPC
    const nearNpc = Math.abs(playerTileX - npcTileX) <= 1 &&
                    Math.abs(playerTileY - npcTileY) <= 1;
    if (nearNpc) {
      openDialogue(this);
      return;
    }
    // Otherwise check for adjacent BOARD tile
    const dirs = [{dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0}];
    for (const {dx, dy} of dirs) {
      const nx = playerTileX + dx, ny = playerTileY + dy;
      if (nx >= 0 && nx < MAP_COLS && ny >= 0 && ny < MAP_ROWS && MAP[ny][nx] === BOARD) {
        openBoard(this);
        return;
      }
    }
  }

  // Feather pickup: collect when player steps onto NOOK tile
  if (!state.featherFound && MAP[playerTileY][playerTileX] === NOOK) {
    state.featherFound = true;
    this._feather.setVisible(false);
    this.tweens.killTweensOf(this._feather);
    this.cameras.main.flash(200, 255, 230, 150, false);
    console.log('feather collected');
  }

  if (isMoving) return; // wait for tween to finish

  const c = this.cursors;
  const anyDown = c.up.isDown || c.down.isDown || c.left.isDown || c.right.isDown;

  if (!anyDown) {
    this._heldFrames = 0;
    this._moveTimer = 0;
    return;
  }

  this._moveTimer += delta;

  const threshold = this._heldFrames === 0
    ? this._moveDelay    // first press: small initial delay
    : this._moveRepeat;  // held: faster repeat

  if (this._moveTimer < threshold) return;
  this._moveTimer = 0;
  this._heldFrames++;

  if      (c.up.isDown)    tryMove(this, 0, -1, 'up');
  else if (c.down.isDown)  tryMove(this, 0,  1, 'down');
  else if (c.left.isDown)  tryMove(this, -1, 0, 'left');
  else if (c.right.isDown) tryMove(this,  1, 0, 'right');

  // ── NPC movement ─────────────────────────────────────────────────────────────
  const playerNearNpc = Math.abs(playerTileX - npcTileX) <= 1 &&
                        Math.abs(playerTileY - npcTileY) <= 1;
  if (!playerNearNpc) {
    this._npc.setFillStyle(0x5ba4cf);
    npcMoveTimer += delta;
    if (npcMoveTimer >= NPC_MOVE_INTERVAL) {
      npcMoveTimer = 0;
      npcWaypointIndex = (npcWaypointIndex + 1) % NPC_WAYPOINTS.length;
      const wp = NPC_WAYPOINTS[npcWaypointIndex];
      npcTileX = wp.col;
      npcTileY = wp.row;
      this.tweens.killTweensOf(this._npc);
      if (dialogueOpen) closeDialogue(this);
      this.tweens.add({
        targets: this._npc,
        x: npcTileX * TILE_SIZE + TILE_SIZE / 2,
        y: npcTileY * TILE_SIZE + TILE_SIZE / 2,
        duration: 400,
        ease: 'Linear',
      });
    }
  } else {
    npcMoveTimer = 0;
    this._npc.setFillStyle(0x7bbfdf);
  }
  // NOTE for dialogue: use this._npc.x / this._npc.y for speech bubble position
  // (npcTileX/npcTileY update immediately on waypoint advance, before tween completes)
}

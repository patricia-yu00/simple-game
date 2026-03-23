# Meadow Letter Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add notice board, hidden feather pickup, wandering NPC, and proximity dialogue to the existing Pokémon-style map to create a warm, open-ended vignette.

**Architecture:** All new logic lives in the single `game.js` file alongside existing code. A plain `state` object drives all systems — board text, feather visibility, and NPC dialogue all read from it. No external libraries; placeholder colored rectangles throughout (real art assets swapped in later).

**Tech Stack:** Phaser 3.60.0 (CDN), vanilla JS, single `game.js` + `index.html`

**Verification:** No test framework — each task has a manual browser verification step. Open `index.html` directly in Chrome.

---

### Task 1: World state + new tile constants + map updates

**Files:**
- Modify: `game.js` (constants block, top of file)
- Modify: `game.js` (MAP array)

**Step 1: Add new tile IDs and colors**

Find the tile constants block (around line 7) and add after `PATH = 3`:

```js
const BOARD = 4;  // notice board — adjacent interact opens modal
const NOOK  = 5;  // hidden walkable tile where feather sits
```

Find `TILE_COLORS` and add two entries:

```js
const TILE_COLORS = {
  [GRASS]:      0x4a8c3f,
  [TALL_GRASS]: 0x2db84b,
  [TREE]:       0x1a5c1a,
  [PATH]:       0xc9a96e,
  [BOARD]:      0xa0785a,  // warm brown post
  [NOOK]:       0x4a8c3f,  // same as grass — looks ordinary
};
```

**Step 2: Add world state object**

After the tile constants block, add:

```js
// ─── World State ─────────────────────────────────────────────────────────────
const state = {
  featherFound:    false,  // true once player collects the feather
  featherReturned: false,  // true once NPC dialogue has been triggered with feather
};

// Extensibility hook — future events (new NPCs, seasons, etc.) register here
const EVENTS = [];
```

**Step 3: Update MAP to place BOARD and NOOK**

In the MAP array, make two tile substitutions:

- Row 7, col 1: change `0` → `4` (BOARD, near player spawn)
- Row 3, col 17: change `0` → `5` (NOOK, tucked top-right near tree cluster)

Row 7 becomes:
```js
[2,4,1,1,0,0,0,0,0,3,3,3,0,0,0,0,0,0,0,2],
```

Row 3 becomes:
```js
[2,0,0,2,2,0,0,0,0,3,3,3,0,0,0,0,0,5,0,2],
```

**Step 4: Verify syntax**

```bash
node --check game.js
```
Expected: no output (clean parse).

**Step 5: Verify in browser**

Open `index.html`. You should see:
- A warm brown tile at approximately column 1, row 7 (left side of map, near spawn)
- The NOOK tile looks identical to grass (same color) — that's correct

**Step 6: Commit**

```bash
git add game.js
git commit -m "feat: world state, BOARD/NOOK tile types, map placements"
```

---

### Task 2: Notice board modal

**Files:**
- Modify: `game.js` (create function, update function)

**Context:** When the player is adjacent to the BOARD tile and presses Space, a modal text box appears over the game. Pressing Space again dismisses it. The text shown depends on `state.featherReturned`.

**Step 1: Add modal state variable**

After the `facing` variable declaration (around line 45), add:

```js
let boardOpen = false;  // true while the notice board modal is showing
```

**Step 2: Add Space key input in create()**

After `this.cursors = this.input.keyboard.createCursorKeys();` (around line 115), add:

```js
this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
```

**Step 3: Create the modal graphics in create()**

After the camera setup block, add:

```js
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
```

**Step 4: Add openBoard() helper function**

After the `tryMove` function, add:

```js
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
```

**Step 5: Add board interaction check in update()**

At the very top of the `update()` function, before the `isMoving` guard, add:

```js
  // Notice board: Space closes modal if open
  if (boardOpen) {
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) closeBoard(this);
    return;  // swallow all other input while modal is open
  }

  // Notice board: Space opens modal if player is adjacent to BOARD tile
  if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
    const dirs = [{dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0}];
    for (const {dx, dy} of dirs) {
      const nx = playerTileX + dx, ny = playerTileY + dy;
      if (nx >= 0 && nx < MAP_COLS && ny >= 0 && ny < MAP_ROWS && MAP[ny][nx] === BOARD) {
        openBoard(this);
        return;
      }
    }
  }
```

**Step 6: Verify syntax**

```bash
node --check game.js
```

**Step 7: Verify in browser**

- Walk the player to be adjacent to the brown BOARD tile (col 1, row 7)
- Press Space → warm text box appears, centred on screen, does not scroll with camera
- Press Space again → dismisses
- Text should read the "Left something for you…" note

**Step 8: Commit**

```bash
git add game.js
git commit -m "feat: notice board tile interaction and modal overlay"
```

---

### Task 3: Hidden nook + glowing feather

**Files:**
- Modify: `game.js` (create function, update function)

**Context:** A small glowing rectangle sits on the NOOK tile. When the player steps onto the tile, the feather auto-collects (disappears, sets `state.featherFound`). The NOOK tile itself is walkable (not a TREE) — ensure collision logic doesn't block it.

**Step 1: Confirm NOOK is walkable in tryMove()**

In `tryMove()`, the collision line reads:
```js
if (tileType === TREE) return;
```
NOOK is not TREE, so it is already walkable. No change needed. ✓

**Step 2: Create feather object in create()**

After the player rectangle setup, add:

```js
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
```

**Step 3: Add feather pickup check in update()**

After the Space-key board-interaction block (but before the `isMoving` guard), add:

```js
  // Feather pickup: collect when player steps onto NOOK tile
  if (!state.featherFound && MAP[playerTileY][playerTileX] === NOOK) {
    state.featherFound = true;
    this._feather.setVisible(false);
    this.tweens.killTweensOf(this._feather);
    console.log('feather collected');
  }
```

**Step 4: Verify syntax**

```bash
node --check game.js
```

**Step 5: Verify in browser**

- A small yellow glowing rectangle pulses near top-right of map (col 17, row 3)
- Walk to it — on stepping onto the NOOK tile it disappears
- Console logs `feather collected`
- Tile itself is walkable (player doesn't get blocked)

**Step 6: Commit**

```bash
git add game.js
git commit -m "feat: hidden nook and glowing feather with pulse tween and auto-pickup"
```

---

### Task 4: Wandering NPC

**Files:**
- Modify: `game.js` (create function, update function)

**Context:** A colored rectangle walks a 4-point waypoint loop. It advances one tile every ~600ms on a simple timer. It pauses when the player is adjacent (within 1 tile, any direction including diagonals).

**Step 1: Define NPC waypoints and state**

After the world state block, add:

```js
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
```

**Step 2: Create NPC rectangle in create()**

After the feather setup, add:

```js
// ── Wandering NPC (placeholder rectangle, swap for sprite later) ─────────────
const npcStartX = npcTileX * TILE_SIZE + TILE_SIZE / 2;
const npcStartY = npcTileY * TILE_SIZE + TILE_SIZE / 2;
this._npc = this.add.rectangle(npcStartX, npcStartY, TILE_SIZE * 0.6, TILE_SIZE * 0.75, 0x5ba4cf);
this._npc.setDepth(1);
```

**Step 3: Add NPC movement logic to update()**

At the end of the `update()` function, after all player-input logic, add:

```js
  // ── NPC movement ─────────────────────────────────────────────────────────────
  const playerNearNpc = Math.abs(playerTileX - npcTileX) <= 1 &&
                        Math.abs(playerTileY - npcTileY) <= 1;
  if (!playerNearNpc) {
    npcMoveTimer += delta;
    if (npcMoveTimer >= NPC_MOVE_INTERVAL) {
      npcMoveTimer = 0;
      // Advance to next waypoint
      npcWaypointIndex = (npcWaypointIndex + 1) % NPC_WAYPOINTS.length;
      const wp = NPC_WAYPOINTS[npcWaypointIndex];
      npcTileX = wp.col;
      npcTileY = wp.row;
      this.tweens.add({
        targets: this._npc,
        x: npcTileX * TILE_SIZE + TILE_SIZE / 2,
        y: npcTileY * TILE_SIZE + TILE_SIZE / 2,
        duration: 400,
        ease: 'Linear',
      });
    }
  } else {
    npcMoveTimer = 0; // reset timer while player is near so NPC doesn't lurch on departure
  }
```

**Step 4: Verify syntax**

```bash
node --check game.js
```

**Step 5: Verify in browser**

- A blue rectangle walks a square loop around the middle-left area of the map
- Walk the player adjacent to it → NPC stops moving
- Walk away → NPC resumes its route

**Step 6: Commit**

```bash
git add game.js
git commit -m "feat: wandering NPC with waypoint loop and proximity pause"
```

---

### Task 5: Proximity dialogue + state wiring

**Files:**
- Modify: `game.js` (create function, update function, openBoard/closeBoard)

**Context:** When the player is adjacent to the NPC (within 1 tile) and presses Space, a speech bubble appears above the NPC. Two states: if feather is found, the NPC says the key line and sets `state.featherReturned`; otherwise a generic warm line. Pressing Space again dismisses it. Board modal is skipped in this Space press (NPC dialogue takes priority if NPC is adjacent).

**Step 1: Add dialogue state variable**

After `boardOpen`, add:

```js
let dialogueOpen = false;  // true while NPC speech bubble is showing
```

**Step 2: Create speech bubble UI in create()**

After the board modal setup, add:

```js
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
```

**Step 3: Add openDialogue() and closeDialogue() helpers**

After `closeBoard()`, add:

```js
function openDialogue(scene) {
  dialogueOpen = true;
  const line = state.featherFound && !state.featherReturned
    ? '"Oh! You found it.\nI left that there years ago."'
    : state.featherReturned
      ? '"It\'s a good day for a walk, isn\'t it?"'
      : '"Beautiful day, isn\'t it?"';

  if (state.featherFound && !state.featherReturned) {
    state.featherReturned = true;
    // Board note updates silently — player will notice next time they check
  }

  scene._bubbleText.setText(line);
  // Position bubble above NPC in world space
  const bx = npcTileX * TILE_SIZE + TILE_SIZE / 2;
  const by = npcTileY * TILE_SIZE - 40;
  scene._bubble.setPosition(bx, by);
  scene._bubble.setVisible(true);
}

function closeDialogue(scene) {
  dialogueOpen = false;
  scene._bubble.setVisible(false);
}
```

**Step 4: Wire Space key to dialogue in update()**

Update the Space-key block at the top of `update()`. The full block should now read (replace what was there in Task 2):

```js
  // Modal / dialogue: Space dismisses whichever is open
  if (dialogueOpen) {
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) closeDialogue(this);
    return;
  }
  if (boardOpen) {
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) closeBoard(this);
    return;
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
```

**Step 5: Keep bubble anchored to NPC in world space**

In the NPC movement section of `update()`, after the tween call, add:

```js
      // Keep bubble position synced if somehow open during move (edge case)
      if (dialogueOpen) closeDialogue(this);
```

**Step 6: Verify syntax**

```bash
node --check game.js
```

**Step 7: Verify in browser — full interaction flow**

Walk through the complete story beat:

1. **Stand next to BOARD, press Space** → reads *"Left something for you…"* note. Press Space to close.
2. **Walk to NOOK (col 17, row 3)** → feather disappears, `feather collected` in console.
3. **Walk to NPC, press Space** → bubble reads *"Oh! You found it. I left that there years ago."*. Press Space to close.
4. **Return to BOARD, press Space** → now reads *"Hope the meadow treats you well."* note.
5. **Talk to NPC again** → reads the generic *"It's a good day for a walk, isn't it?"* line.
6. Map stays open, NPC keeps wandering. No end state.

**Step 8: Commit**

```bash
git add game.js
git commit -m "feat: NPC proximity dialogue, state wiring, board note update"
```

---

### Task 6: Polish pass

**Files:**
- Modify: `game.js`

**Context:** Small visual and feel improvements. No new systems — just making the existing pieces feel more cohesive.

**Step 1: Draw a subtle marker above BOARD tile**

In `create()`, after the tile-drawing loop, add:

```js
// Small exclamation above board tile so player notices it
const bx = 1 * TILE_SIZE + TILE_SIZE / 2;
const by = 7 * TILE_SIZE - 8;
this.add.text(bx, by, '!', {
  fontFamily: 'monospace',
  fontSize: '16px',
  color: '#f5e642',
}).setOrigin(0.5, 1).setDepth(2);
```

**Step 2: Feather collected feedback — brief flash**

In the feather pickup block in `update()`, after `this.tweens.killTweensOf(this._feather)`, add a brief screen flash:

```js
    this.cameras.main.flash(200, 255, 230, 150, false);
```

**Step 3: NPC faces player when adjacent (simple visual)**

In the NPC proximity pause block (`if (!playerNearNpc)`'s else branch), add:

```js
  } else {
    npcMoveTimer = 0;
    // Tint NPC slightly warmer when facing player
    this._npc.setFillStyle(0x7bbfdf);
  }
```

And reset it when moving:

```js
  if (!playerNearNpc) {
    this._npc.setFillStyle(0x5ba4cf);  // add this as the first line inside the if block
```

**Step 4: Verify syntax**

```bash
node --check game.js
```

**Step 5: Verify in browser**

- Yellow `!` floats above the board tile
- Stepping on feather causes a soft warm flash
- NPC lightens slightly when player is near

**Step 6: Commit**

```bash
git add game.js
git commit -m "feat: polish — board marker, feather flash, NPC proximity tint"
```

---

## Done

Full story beat playable. All systems extensible:
- Add new story content: push to `EVENTS[]`
- Add new NPC: duplicate NPC block with different waypoints + colour
- Add seasons: swap `TILE_COLORS` values on a timer
- Swap art: replace `this.add.rectangle(...)` with `this.add.sprite(...)` at matching coordinates

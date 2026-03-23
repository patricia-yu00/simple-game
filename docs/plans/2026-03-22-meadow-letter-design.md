# Design: The Meadow Letter
**Date:** 2026-03-22
**Status:** Approved

---

## Overview

A warm, open-ended vignette in the style of *A Short Hike*. The player discovers a note on a notice board, finds a hidden feather, and returns it to a wandering stranger. The world stays alive after — no ending, just an open map to keep exploring. Future layers (new characters, seasons, events) slot in on top.

All visuals are placeholder colored rectangles. Art assets will be swapped in later.

---

## Story Beat

1. Player spawns near the **notice board**
2. Board shows note: *"Left something for you by the old tree — sorry I couldn't stay. – A friend."*
3. Player explores → finds a **glowing feather** in a hidden nook near the tree cluster
4. Feather is collected (disappears, flag set)
5. Player walks up to the **wandering stranger** → dialogue: *"Oh! You found it. I left that there years ago."*
6. Notice board quietly updates to a new note: *"Hope the meadow treats you well."*
7. Stranger keeps wandering. Map stays open. No end state.

---

## Systems

### 1. World State
A single plain JS object tracking progress. Drives all other systems.

```js
const state = {
  featherFound: false,
  featherReturned: false,
};
```

### 2. Notice Board
- Special tile type (`BOARD = 4`) on the map grid
- When player walks adjacent and presses Space/Enter → opens a modal overlay
- Modal shows different text based on `state.featherReturned`
- Styled as a pixel-art framed text box (no external assets needed)

### 3. Hidden Nook + Feather
- A tile near the tree cluster that *looks* like a tree border but is walkable (`NOOK = 5`)
- A glowing feather object sits there: small rectangle with a pulse tween (alpha oscillation)
- On player overlap → feather disappears, `state.featherFound = true`
- If feather already collected, nook is just an empty walkable tile

### 4. Wandering NPC
- Colored rectangle following a fixed waypoint loop (4–6 tiles)
- Moves on a timer (not tween-based) so it doesn't conflict with player movement
- Stops when player is on an adjacent tile
- On player pressing Space/Enter when adjacent → triggers proximity dialogue

### 5. Proximity Dialogue
- Speech bubble above NPC (a simple rectangle + text)
- Two states:
  - Feather **not** found: *"Beautiful day, isn't it?"* (generic warm line)
  - Feather **found**: *"Oh! You found it. I left that there years ago."* → sets `state.featherReturned = true`, updates board
- Bubble dismisses on any key press

### 6. Extensibility Hook
- `EVENTS[]` array in game data — future characters, seasonal overlays, or new board notes register here
- Each event is a plain object: `{ trigger, action }` — e.g. trigger on day 2, spawn new NPC

---

## Map Changes

Two new tile types added to the existing 20×15 grid:

| ID | Name | Color | Walkable | Notes |
|----|------|-------|----------|-------|
| 4 | BOARD | tan/brown post | adjacent interact | Opens modal |
| 5 | NOOK | same as GRASS | yes | Hidden walkable tile near tree cluster |

Placement:
- **BOARD**: row 7, col 1 (near player spawn at 10,7 — visible early)
- **NOOK**: row 3, col 16 (tucked behind tree cluster top-right)
- **NPC waypoints**: loop around rows 5–9, cols 5–8

---

## Out of Scope (for now)

- Real sprite sheets / art assets (placeholder rects only)
- Sound / music
- Save state (game resets on refresh)
- More than one NPC
- Seasons / weather (extensibility hook laid in, not activated)

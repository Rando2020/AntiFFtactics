# CAIRNBOUND

A **2.5D Nordic-Alpine HD-2D Tactical Roguelike Deckbuilder** inspired by *Final Fantasy Tactics*, *Slay the Spire*, *Reverse: 1999*, and *Into the Breach*—built in zero-dependency vanilla HTML5 Canvas, WebGL2/Web Audio, CSS, and JavaScript (offline PWA-enabled).

## Core Features
- **Isometric 2.5D Diorama Combat**: Smooth 90° FFT-style turntable camera (`Q`/`E`), 2-finger pinch & mouse-wheel zoom/pan, dynamic hearth-light & shadow mechanics, and *Into the Breach* knockback/collision physics (barrels, shattering glacier obelisks, cliff-falls).
- **Card Fusion Deckbuilder**: Adjacent matching cards automatically fuse (`Base → -era → -orn`) for upgraded AoE, damage, and Ancient Nordic Spell Incantations on Crits & Tier III casts.
- **12 Playable Jobs & 4 Heroes**: **Gunnar** (*Shield Brother*), **Signe** (*Highland Stride*), **Mikkel** (*Kindled Craft*), and **Hilda** (*Hearth Ember*) with Tier I–III rule-breaking passives, interactive 4-quadrant Job Venn map, and the **Cairn Caller** summoner job calling live Spirit Familiars.
- **Nordic HD-2D Art & VFX**:
  - 2× Retina pixel-art hero, enemy, and boss sprites with reactive 1px silhouette outlines & white impact hit-flashes.
  - 10 isometric terrain block tiles & 19 living diorama props (wind-swaying pines, hearth braziers, frozen waterfalls, glowing rune monoliths, snow-dusted cairn stones).
  - WebGL2/Canvas HDR shockwaves, RGB chromatic crit split, isometric ground Nordic rune sigils, 3D floor-bouncing impact debris, persistent elemental tile decals, and Northern Lights aurora.
- **Adaptive Procedural Nordic Audio**: Pure Web Audio synthesizer with 3-beat spell foley and dynamic `hub` / `battle` / `boss` / `underpeak` soundscape.
- **Roguelike Progression**: Seeded Daily Climb with Mutators, 24 build-defining Relics, Mystery Events, 6 Surface Biomes + 2 subterranean **Underpeak** stages, Ashwood Training Yard tutorial, and cross-device Save Export/Import.

## Play Locally
Serve the repository root with any static HTTP server (zero build step required):

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open http://127.0.0.1:8765/ in your browser (supports desktop and phone portrait/landscape).

## Verification & CI
Run the Studio CI integrity suite:

```bash
node scripts/ci-verify.js
```

## Project Structure
- `index.html`, `style.css`, `game.js` — Core tactical engine, UI, input, combat, and camera
- `sprites.js`, `diorama-assets.js`, `assets/` — 2× HD pixel-art units, portraits, isometric tiles, and diorama props
- `vfx3d.js` — WebGL2 post-FX, volumetric Gaussian-splat-lite spells, aurora, weather, and dynamic lights
- `audio.js` — Procedural Nordic soundtrack and 3-beat Web Audio SFX engine
- `maps.js`, `meta.js` — 12 Jobs, 24 Relics, 6 Surface + 2 Underpeak biomes, Daily Climb, and progression
- `DESIGN_IP_BIBLE.md`, `STORY_BIBLE.md`, `DIALOGUE_PACK.md`, `SKILL_DESIGN_SPEC.md` — Original Nordic IP & lore bibles
- `scripts/slice-tileset.py`, `scripts/import-sprite.py`, `scripts/ci-verify.js` — Asset pipeline and Studio CI

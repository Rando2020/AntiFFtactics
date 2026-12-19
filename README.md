# CAIRNBOUND

A **2.5D Nordic-Alpine HD-2D Tactical Roguelike Deckbuilder** inspired by *Final Fantasy Tactics*, *Slay the Spire*, *Reverse: 1999*, and *Into the Breach*—built in zero-dependency vanilla HTML5 Canvas, WebGL2/Web Audio, CSS, and JavaScript (offline PWA-enabled).

## Core Features
- **Isometric 2.5D Diorama Combat**: Smooth 90° FFT-style turntable camera (`Q`/`E`), 2-finger pinch & mouse-wheel zoom/pan, *Into the Breach* `↶ Undo Move` (`Z`), `⚡ 1× / 2×` Combat Speed toggle, dynamic hearth-light & shadow mechanics, and knockback/collision physics (barrels, shattering glacier obelisks, cliff-falls).
- **Intentional Drag-to-Fuse & 40 Evolution Recipes**: Grab and drag cards together with live `#fusion-preview-pill` evolution previews (`Base + Branch → Evolved Mythic Card`), active-hero `✦ Combos` fusion peek, and Branch Signature Burn Twists.
- **24 Playable Jobs (12 Core + 12 Advanced Branches) & 4 Heroes**: **Gunnar** (*Shield Brother*), **Signe** (*Highland Stride*), **Mikkel** (*Kindled Craft*), and **Hilda** (*Hearth Ember*) with Visual Job Skill Trees, Secondary Cross-Job deck blending, Tier I–III Oathstone passives, and the **Cairn Caller** spirit summoner.
- **Tactical Counterplay, 3-Turn Crystallization & 5-Tier Rimeglass Crystals**: Enemy Counter-Traits (*Bramble Thorns*, *Rune Ward*, *Cinder Veil*, *Grave Parry*, *Ridge Sniper*, *Raider Buckler*), smarter flanking/high-ground/crystal-shattering AI, Frostbite Scars on revive, and 5-tier glowing Rimeglass Crystal loot beams granting 1-slot Carried Oath cards.
- **Living Interactive Longhouse Hub & Illuminated Parchment UI**: Full-bleed Nordic Longhouse hub with flickering hearth, aurora archway snow, 5 diegetic hotspots, 4 live clickable hero standees, aged-vellum parchment modals, 24 watercolor Relics, Battle Spoils + 6-Slot Shared Party Bag (0 EN, 1/turn), and 4-stat Illuminated Run Recap.
- **Boss Phase 2 Awakening & 3-Depth Underpeak Finale**: Dramatic ≤50% HP Boss Phase 2 cut-in banners, weather/hazard shifts, and telegraphed `★★★` AoE spells across 6 Surface Biomes + 3 subterranean **Underpeak** depths culminating in the **Solstice Sovereign**.
- **Adaptive Procedural Nordic Audio**: Pure Web Audio synthesizer with 3-beat spell foley, 5-tier crystal chimes, hearth crackle, and dynamic `hub` / `battle` / `boss` / `underpeak` soundscape.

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

# Unity URP HD-2D Migration & 3D VFX Blueprint

If you decide to take **Aether Tactics** from this HTML5 prototype to a standalone Steam/console release, **Unity (Universal Render Pipeline)** is the ideal engine—far lighter and better suited for pixel-sprite + 3D lighting/VFX than Unreal Engine.

## 1. Core Architecture Mapping (Web Prototype → Unity)

| Web Prototype (`scratch/aether-tactics`) | Unity URP Equivalent |
|---|---|
| `maps.js` (`TERRAIN_INFO`, `STAGES`) | `GridMapData` `ScriptableObject` + 3D Modular Tile Prefabs (`1×1×H` beveled blocks with pixel textures) |
| `sprites.js` (16×22 pixel sprites + 4-way rotation) | Sprite Renderer billboards (`Point (no filter)`, `Pixels Per Unit = 16`) with a **Custom Billboard Script** snapping facing relative to the Cinemachine 4-angle camera |
| `vfx3d.js` (3D-projected spells + arena dim + hit-stop) | **Unity VFX Graph / Particle System** + URP **Volume** (Bloom, Vignette dim during cast) + `Time.timeScale` hit-stop coroutine |
| `maps.js` (`JOBS`, `CARDS`, `EQUIPMENT`) | `JobDefinitionSO`, `CardDefinitionSO` (with `UpgradedVariant`), and `EquipmentSO` ScriptableObjects |
| `game.js` (CT Turn Engine, BFS, Enemy Intentions) | Pure C# `BattleSimulation` assembly (zero MonoBehaviour dependencies for deterministic unit testing & AI lookahead) |
| `index.html` / `style.css` (HUD, Card Hand, War Room) | **UI Toolkit (UXML + USS)** for Slay-the-Spire card fan animations, tooltips, and FFT status sheets |

## 2. Achieving the "HD-2D" Look in Unity URP
1. **Pixel-Perfect Camera + 3D Perspective:** Use an angled `35°–42°` perspective camera (`FOV ~28°`) so elevated blocks have real parallax while keeping sprite pixel art sharp via `Point` filtering and sprite-sheet mipmaps disabled.
2. **Real-Time 3D Skill Effects:**
   - **Fira / Flare:** VFX Graph ribbon flame pillar + URP Point Light pulsing warm orange onto nearby stone tiles and sprites (`Normal Map` optional on tiles).
   - **Thundara:** Procedural LineRenderer / Shader Graph jagged cylinder from `Y = +12` to target `Y`, paired with a 1-frame white Bloom spike and 4-frame hit-stop.
   - **Blizzara:** Instanced low-poly translucent ice shards (`Fresnel` shader) erupting from the tile + frost decal projector.
   - **Sky Jump (Dragoon):** Tween unit Y-arc off-camera, spawn ground wind ring, slam down with camera impulse (`CinemachineImpulseSource`).
3. **Depth of Field & Shadows:** Enable soft directional shadows (`Cast Shadows` on sprite quads using URP `2D/Sprite-Lit` or custom `AlphaClip` cutout shadow shader) so characters and pillars cast real shadows across lower tiles.

## 3. Recommended Port Order
1. Port `BattleSimulation` (`CT`, `BFS`, `CardDeck`, `Block`, `EnemyIntent`) into pure C# first and write NUnit tests.
2. Build the 3D `TileMapBuilder` from JSON/ScriptableObject grids (`10×10` height + terrain + props).
3. Wire 4-angle `Q/E` Cinemachine camera + Sprite Billboards.
4. Build the Card Hand UI + Hover Trajectory Arc (`LineRenderer`) + VFX Graph prefabs.

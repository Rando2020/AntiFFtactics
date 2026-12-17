# CAIRNBOUND — Skill, Combat Mechanics & 3D VFX Design Specification

> **Owner**: `@skill-artist` (Skill & Combat Visual Designer)  
> **Canonical IP Source**: `DESIGN_IP_BIBLE.md` (**CAIRNBOUND** — Mount Varde, Rimeglass, alpine weather, cold iron, and The Still Solstice)  
> **Target Codebase Files (Future Implementation)**: `maps.js` (`CARDS`, `JOBS`, `ENEMY_PASSIVES`, `STAGES`), `vfx3d.js` (`VFX3DEngine`), `game.js` (tile states, shove/pull, Parry Break, telegraphs)  
> **Compliance**: Zero code files edited. Zero Final Fantasy names. Zero Anti-AI Banlist words. **Zero hyphens** in any Job, Skill, Passive, Biome, Boss, Combo, or Tile Reaction name.

---

## 1. Combat & Visual Design Philosophy

In **CAIRNBOUND**, combat is **alpine survival and ridge warfare on a vertical stone grid**. Every strike feels heavy with altitude: cold iron biting through frost, peat fire roaring against winter wind, blue **Rimeglass** cracking under boots, and foes shoved off icy crags.

### Core Upgrade Rule: True Rank Transformation (`★ → ★★ → ★★★`)
Merging cards mid-hand is the tactical spine of **CAIRNBOUND**. Rather than merely bumping damage multipliers, every Rank escalation follows the **3-Stage Alpine Weather & Saga Grammar** (*Spark/Gust/Strike → Storm/Fang/Cleave → Wrath/Break/Avalanche*) and delivers **both** a mechanical mutation and a distinct `vfx3d.js` visual transformation:

1. **Rank I (`★` — Spark / Gust / Strike)**: Crisp, focused field technique (tight range/radius, clean 1-hit VFX, 2–3 frames hit-stop). Sets up a tile state, debuff, or elevation angle.
2. **Rank II (`★★` — Storm / Fang / Cleave)**: Adds a decisive tactical twist—directional **Shove/Pull**, **Parry Break**, **Tile State** creation, **Terrain Chaining**, or **Guard Crush**. VFX gains chromatic rim splits, multi-stage trajectories, and persistent tile decals (4–5 frames hit-stop, `dimAlpha: 0.42`).
3. **Rank III (`★★★` — Wrath / Break / Avalanche)**: Peak alpine fury that **detonates** existing tile states, breaks shieldwalls, or triggers cliff-drop cascades. VFX unleashes multi-layer 3D projections, full-screen rim vignette pulses (`drawVignettePulse`), and heavy hit-stop (6–8 frames, `dimAlpha: 0.56`).

---

## 2. Tactical Systems & Engine Contract

To deepen positioning and elevation play without bloating card text, `CARDS` in `maps.js` adopts five compact, composable keywords:

| Keyword (`maps.js` field) | Mechanical Rule | Tactical Purpose |
| :--- | :--- | :--- |
| **`push: N` / `pull: N`** | Moves target `N` tiles away from / toward caster along the cardinal attack vector. | **Wall Slam**: Hitting a solid prop, unit, or cliff face (`ΔH ≥ +2`) deals `+25% ATK` bonus DMG + `defDown` (1t). **Crag Drop**: Falling `ΔH ≥ 2` deals `+12` true fall DMG per tier dropped. **Moat Dunk**: Pushing onto `W` (Water) halts at the rim or dunks for **Soaked** + `-20 CT`. |
| **`breakParry: true`** | Strips all `Parry` stacks from the target *before* damage calculation; cannot be parried. | Direct counterplay against **Nightrunner** (`parryOnly`), **Oathblade**, and Crown Vigil duelists. |
| **`guardCrush: 1.5`** | Deals `1.5×` damage against `Block`; if target's `Block` breaks to `0`, deals `12` shockwave DMG to adjacent foes. | Punishes turtle formations and **Huskarl** / **Frostbound** shieldwalls. |
| **`tileState: 'id'`** | Paints affected walkable tiles with a 2-turn alpine hazard (`ember`, `rime`, `ash`, `wet`). | Turns the 10×10 mountain grid into a reactive elemental battlefield. |
| **`chainTerrain: 'W'\|'C'`** | If any target tile is or borders `W` (Water), `C` (Rimeglass), or `wet`, arcs lightning to up to 3 connected `W`/`C`/`wet` tiles for `75%` DMG. | Rewards reading alpine map layouts (*Rimeglass Steps*, *Meltwater Sluice*, *Solstice Crown*). |

### Five Grounded Alpine Tile Reactions
| Reaction Name | Trigger | Immediate Effect | Visual Feedback (`vfx3d.js`) |
| :--- | :--- | :--- | :--- |
| **Thermal Thaw** | Fire (`fire`) hits `rime` or `wet` tile | Tile erupts in **Scalding Steam**: strips `defUp`, applies `defDown` (2t), `+30%` splash DMG in Cross (+). | Expanding white steam ring + warm orange and cyan shockwave split. |
| **Rimeglass Arc** | Lightning (`bolt`) hits `W` (Water), `C` (Rimeglass), or `wet` | Chains lightning across up to 3 connected conductive tiles (`75% MAG` + `-15 CT`). | 3D Bezier cyan-white arc leaping tile to tile with spark bursts. |
| **Ice Skid** | Any `push` or `pull` crosses a `rime` tile | Target slides `+1` extra tile in the push direction until hitting a wall, unit, or cliff edge. | Pale glacier frost streaks trailing beneath the sliding sprite. |
| **Ember Crack** | Heavy `push`/`pull` or `bash` hits a unit on `ember` | Kicks up hot peat coals: `+15` true DMG + strips `1 Parry` stack; consumes `ember`. | Upward spray of glowing orange embers + scorched stone decal. |
| **Ash Blind** | Unit stands on or ends turn in `ash` | `-1` Ranged max range; takes `+15%` Flank/Backstab DMG; **Frostbound** (`undead`) take `14` searing DMG at turn start. | Drifting pale hearth ash motes rising around the unit's boots. |

---

## 3. Complete 11-Job Skill Roster Redesign (38 Cards)

Every existing `CARDS` key in `maps.js` is preserved for clean engineering migration. All Final Fantasy names (`Fira`, `Blizzaga`, `Curaga`, `Jump`, `Iaido`, `Asura`, `Lancet`, `Chakra`, `Ultima`, `Meteor`, etc.) are replaced with canonical, hyphen-free **CAIRNBOUND** names.

---

### 3.1 Wayfarer (`squire` — *Trailcraft* | Steel + Wind)
*Hardy pass guide with fur-trimmed cloak, round buckler, and mountain sling.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `strike` | `1 EN` / `1` | **Axe Chop** — `100% ATK`. | **Twin Cleave** — `150% ATK` (2 hits) + `push: 1`. | **Pass Cleaver** — Cross (+) `210% ATK`, `breakParry: true`, `defDown`. | Crisp iron arc → Twin heavy arcs + snow dust shove cone → Broad gold-steel cross slash + shockwave. |
| `guard` | `1 EN` / `0` | **Buckler Up** — `+14 Block`. | **Firm Footing** — `+24 Block`, `defUp`, immune to `push` (1t). | **Cairn Wall** — Range 2 Cross (+) ally `+32 Block`, `defUp`, anti-shove. | Cold steel ring → Interlocked round-shield dome → Stacked stone cairn ring + glowing frost-iron ward. |
| `quickstep` | `0 EN` / `0` | **Trail Step** — `+2 Move`, Draw 1. | **Crag Vault** — `+3 Move`, `+1 Jump`, `+8 Block`, Draw 1. | **Ridge Runner** — `+4 Move`, `+2 Jump`, `+14 Block`, `+1 EN`, Draw 2. | Snow puff foot burst → Upward wind ribbon trail → High-speed alpine gale streak + brass horn glint. |
| `throwStone` | `0 EN` / `1–4` | **Sling Stone** — `75% ATK` chip shot. | **Shale Flurry** — `115% ATK` (2 hits), `atkDown`, `breakParry: true`. | **Boulder Sling** — Cross (+) `160% ATK`, `push: 1`, `slow`. | Crisp pebble arc → Twin slate-spark impacts → Heavy crag stone slam with flying rubble splinters. |
| `focusCard` | `1 EN` / `0` | **Steadfast** — `atkUp` (3t), Draw 1. | **War Shout** — `atkUp`, `+10 Block`, Draw 1. | **Skald Rally** — `atkUp`, `+16 Block`, `+1 EN`, Draw 2, clears `slow`. | Rising warm hearth grit → Brass horn shockwave → Tall amber rally column + rim flash. |

---

### 3.2 Huskarl (`knight` — *Shieldwall* | Steel)
*Riveted iron plate stalwart of the mountain passes: shoves foes off crags and shatters guards.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `bladeSlash` | `1 EN` / `1` | **Broadblade** — `135% ATK`. | **Cross Hew** — `190% ATK` (2 hits), `+8 Block`, `guardCrush: 1.5`. | **Oath Sunder** — Cross (+) `245% ATK`, `guardCrush: 1.5`, `defDown`. | Heavy steel arc → Twin sparks and steel arcs → Downward sunlit blade beam + cracked stone decal. |
| `shieldBash` | `1 EN` / `1` | **Shield Shove** — `95% ATK`, `+10 Block`, `push: 1`, `slow`. | **Ram Charge** — `145% ATK`, `+18 Block`, `push: 2`, `breakParry: true`. | **Wall Slam** — Cross (+) `195% ATK`, `+26 Block`, `push: 2`, `atkDown`. | Directional `shoveWave` chevron → Heavy double chevron + Parry shatter splinters → Iron kite slam + radial shockwave. |
| `armorBreak` | `1 EN` / `1` | **Helm Crack** — `115% ATK`, `defDown`. | **Mail Splitter** — `165% ATK`, `ignoreDef: 0.35`, `guardCrush: 1.5`, `defDown`. | **Iron Breaker** — Cross (+) `225% ATK`, `ignoreDef: 0.5`, `defDown`, triggers **Ember Crack**. | Metallic spark pop → High-contrast wedge flare → Shattering iron starburst + ground fissure. |
| `powerBreak` | `1 EN` / `1` | **Hilt Lock** — `110% ATK`, `atkDown`. | **Shaft Snap** — `160% ATK`, `atkDown`, `breakParry: true`, `+10 Block`. | **Disarm Sweep** — Cross (+) `220% ATK`, `atkDown`, `breakParry: true`, `+16 Block`. | Horizontal steel spark → Clashing iron X flare → Wide sweeping gold-steel ring + metallic sparks. |

---

### 3.3 Hearthkeeper (`whitemage` — *Hearth Lore* | Lore + Wind)
*White-hooded alpine tender bearing a birch ember staff to ward off frost and wake fallen climbers.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `cure` | `1 EN` / `0–4` | **Warmth** — Cross (+) heal `145% MAG`; clears `rime` under allies. | **Hearth Ward** — 3×3 heal `200% MAG`, `+8 Block`, cleanses `slow`. | **Spring Thaw** — 3×3 heal `270% MAG`, `+16 Block`, `cureStatus: true`, `+10 CT`. | Rising warm hearth steam → Swirling amber-green thaw ribbons → Wide sunlit thaw canopy + clean white starburst. |
| `protect` | `1 EN` / `0–4` | **Brace** — Cross (+) `+14 Block` & `defUp`. | **Shieldwall** — 3×3 `+22 Block`, `defUp`, halves next `push`. | **Iron Stand** — 3×3 `+32 Block`, `defUp`, grants `+1 Parry` to frontline allies. | Translucent ice-blue shell → Hex-braced iron dome → Tall gold-rimmed shieldwall rings + vignette glow. |
| `holyLight` | `2 EN` / `1–4` | **Sunbeam** — `150% MAG` (`1.5×` vs Frostbound), leaves `ash` (2t). | **Solstice Ray** — Cross (+) `205% MAG` (`1.6×` vs Frostbound), `breakParry: true`, `ash`. | **Noon Crown** — 3×3 `265% MAG` (`1.75×` vs Frostbound), blinding pillar + `ash` + `atkDown`. | Piercing golden shaft → Focused winter-sun lens beam → Blinding vertical solstice column + pale ash decal. |
| `raise` | `2 EN` / `0–4` | **Kindle Breath** — Heal `135% MAG` + `12 Block` (or Revive KO at 45% HP). | **Vigil Call** — Cross (+) Heal `185% MAG`, `+18 Block`, Revive KO (65% HP). | **Dawn Rise** — 3×3 Heal `250% MAG`, `+26 Block`, `cureStatus`, Revive KO (90% HP) + `+20 CT`. | Warm amber spark → Rising golden horn rings → Blazing winter dawn column lifting fallen sprites upright. |

---

### 3.4 Stormcaller (`blackmage` — *Sky Lore* | Lore)
*Felt-hatted mountain caster channeling peat fire, calving glacier ice, and summit ridge lightning.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `blizzard` | `1 EN` / `1–4` | **Frostbite** — Cross (+) `105% MAG`, `slow`, paints `rime` (2t). | **Hailstorm** — 3×3 `150% MAG`, `slow`, `rime` (2t); roots foes adjacent to `W`. | **Glacier Break** — 3×3 `210% MAG`, `defDown`, `rime`; shatters existing `rime` for `+35%` DMG! | Sharp frost needles → Driving sleet + 3D Rimeglass prisms → Towering glacier wall rupture + cyan rim vignette. |
| `fire` | `2 EN` / `1–4` | **Ember** — Cross (+) `135% MAG`, paints `ember` (2t); triggers **Thermal Thaw**. | **Hearthfire** — Cross (+) `175% MAG`, `atkDown`, `ember` (2t), `push: 1` outward from center. | **Pyre Storm** — 3×3 `235% MAG`, `atkDown`, `breakParry: true`, detonates all `ember` tiles in AoE! | Swirling blown coals → Roaring horizontal flame jet → Massive wind-whipped pyre pillar + scorched stone cracks. |
| `bolt` | `1 EN` / `1–4` | **Skybolt** — `145% MAG`, `chainTerrain: 'W'\|'C'` (1 hop). | **Ridge Arc** — `195% MAG`, `slow`, `chainTerrain: 'W'\|'C'` (3 hops), `breakParry: true`. | **Thunderhead** — Cross (+) `255% MAG`, `slow`, `-20 CT`, chains across all connected `W`/`C`/`wet`! | Snapping cyan static whip → Multi-tile 3D Bezier lightning arcs → Twin summit sky bolts + white-hot starburst. |
| `drainBolt` | `1 EN` / `1–4` | **Spark Tap** — `120% MAG`, `+1 EN` on hit. | **Storm Surge** — `200% MAG`, `+1 EN` on hit, steals `10 Block` as Storm Charge. | **Skybreak** — 3×3 `275% MAG`, `+1 EN`, `guardCrush: 1.5`, spends all Charges for `+20%` each. | Cyan-violet static thread → Crackling cloud-burst flare → Full-screen sky-tearing shockwave + radial neon ticks. |
| `manaSurge` | `0 EN` / `0` | **Draw Wind** — `+1 EN`, Draw 1. | **Gather Gale** — `+2 EN`, Draw 2. | **Eye of Storm** — `+3 EN`, Draw 3, `atkUp`, next spell paints `ember` or `rime`. | Swirling cold draft ring → Rising twin wind-lightning helices → Blazing storm core flare around caster. |

---

### 3.5 Crag Stalker (`archer` — *High Hunt* | Hunt)
*Feathered-hood elevation scout who reads ridge gusts, pins ankles, and punishes high ground.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `legAim` | `1 EN` / `2–5` | **Hamstring** — `105% ATK`, `slow`. | **Twin Pin** — `160% ATK` (2 shots), `ignoreDef: 0.25`, `slow`, `-10 CT`. | **Snow Barrage** — Cross (+) `225% ATK` (3 shots), `ignoreDef: 0.35`, `defDown`, `slow`. | Crisp yew arrow streak → Staggered twin cyan-fletched shafts → Fanning 3-arrow cross pinning volley + snow spray. |
| `chargeShot` | `2 EN` / `2–5` | **Longshot** — `160% ATK`, `ignoreDef: 0.35`, `push: 1` (if higher elevation). | **True Arrow** — `215% ATK` (2 hits), `ignoreDef: 0.5`, `guardCrush: 1.5`, `push: 1`. | **Eagle Eye** — Cross (+) `275% ATK`, `ignoreDef: 0.65`, `breakParry: true`, `push: 2`. | Heavy golden tracer shaft → High-velocity wind cone trail → Blinding sunlit lance arrow + shockwave rings. |
| `rainOfArrows` | `1 EN` / `2–5` | **Arrow Volley** — Cross (+) `105% ATK`; ignores cover. | **Gale Volley** — 3×3 `145% ATK` (2 waves), `breakParry: true`. | **Hail of Shafts** — 3×3 `200% ATK` (3 waves), `slow`, leaves `ash` on center tile. | Vertical arrow rain streaks → Diagonal wind-driven volley → Dense 3-wave downpour + snow plume decals. |
| `hunterMark` | `1 EN` / `2–5` | **Raven Mark** — `95% ATK`, `defDown`, Draw 1. | **Prey Sight** — `150% ATK`, `defDown`, strips `1 Parry`, Draw 1. | **Kill Shot** — `215% ATK`, `defDown`, `breakParry: true`, `+1 EN`, Draw 1. | Feather-dark burst on hit → Spinning gold hunt reticle → Blazing crosshairs lock + white flare. |

---

### 3.6 Bearhand (`monk` — *Fell Brawling* | Steel)
*Bare-armed mountain wrestler in wolf-sinew wraps who shatters Rimeglass and heaves foes off ledges.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `auraBlast` | `1 EN` / `1–3` | **Bear Palm** — `130% ATK`, `push: 1`. | **Stone Fist** — Cross (+) `175% ATK`, `push: 1`, `guardCrush: 1.5`. | **Ridge Breaker** — Cross (+) `235% ATK` (3 hits), `push: 2`, `defDown`, triggers **Ember Crack**. | Concussive frost-dust jab → Expanding granite shockwave → Triple staggered impact bursts + flying rock chips. |
| `chakra` | `1 EN` / `0` | **Deep Breath** — Cross (+) heal `140% MAG`, `+8 Block`. | **Iron Lung** — Cross (+) heal `190% MAG`, `+16 Block`, `cureStatus: true`. | **Second Wind** — 3×3 heal `250% MAG`, `+24 Block`, `cureStatus: true`, `+1 EN`. | Warm vapor exhale → Crisp golden pulse ring → Wide rallying shockwave + rising amber helices. |
| `earthSlash` | `2 EN` / `1–3` | **Stomp** — Cross (+) `130% ATK`, `breakParry: true`. | **Fissure** — Cross (+) `180% ATK`, `slow`, `breakParry: true`, shatters `rime` for bonus DMG. | **Landslide** — 3×3 `240% ATK`, `defDown`, `guardCrush: 1.5`, `push: 1` away from center. | Ground-hugging stone crack → Jagged rising slate spikes → Full 3×3 cliff collapse + rubble decals. |

---

### 3.7 Ravenspear (`dragoon` — *Sky Plunge* | Steel + Hunt)
*Winged-helm alpine lancer vaulting across chasms to drop from the summit with crushing force.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `jumpStrike` | `2 EN` / `1–3` | **High Leap** — `160% ATK`, `ignoreHeight: true`, leaps over obstacles. | **Raven Dive** — Cross (+) `215% ATK`, `ignoreHeight: true`, `push: 1` outward from landing. | **Peak Strike** — 3×3 `280% ATK`, `ignoreHeight: true`, `breakParry: true`, `guardCrush: 1.5`, `push: 2`! | High steel-arc plunge → Stooping slam + radial snow ring → Meteoric spear impact + deep crater decal + vignette. |
| `lancet` | `1 EN` / `1–2` | **Bloodfang** — `115% ATK`, `drain: 0.6`, `pull: 1` toward caster. | **Wolf Bite** — `165% ATK`, `drain: 0.75`, `pull: 1`, `breakParry: true`. | **Winter Fang** — Cross (+) `220% ATK`, `drain: 0.9`, `pull: 2`, `defDown`. | Glinting frost-iron thrust → Hooked pull streak → Savage crimson-cyan rend + draining helix. |
| `dragonBreath` | `2 EN` / `1–3` | **Pine Torch** — Cross (+) `135% ATK`, paints `ember` (2t). | **Pitch Sweep** — 3×3 `185% ATK`, `atkDown`, paints `ember` (2t); triggers **Thermal Thaw**. | **Pyre Lance** — 3×3 `245% ATK`, `defDown`, `ember` (2t), ignites all `ember` tiles in AoE. | Cone of burning pine resin → Roaring ember sweep → Blazing alpine fire ring + charred stone decals. |

---

### 3.8 Nightrunner (`ninja` — *Ridge Ambush* | Steel + Wind)
*Scarlet-scarf ridge scout carrying no shield—living on Parry counters, flanking, and speed.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `shuriken` | `0 EN` / `1–4` | **Throwing Knife** — `80% ATK` quick toss. | **Twin Fang** — `130% ATK` (2 hits), `defDown`. | **Sleet Knives** — Cross (+) `185% ATK` (3 hits), `defDown`, `+15` bonus DMG if target is Flanked. | Razor-thin silver streak → Twin intersecting sparks → Fanning 3-blade flurry + cyan glints. |
| `shadowStep` | `1 EN` / `0` | **Snow Drift** — `+3 Move`, `+1 Parry`, Draw 1. | **Crag Dash** — `+4 Move`, `+1 Jump`, `+1 Parry`, Draw 2. | **Winter Gale** — `+5 Move`, `+2 Jump`, `+2 Parry`, `+1 EN`, Draw 2. | Swirling snow-smoke zip → Scarlet scarf trail arc → Rapid afterimage dash + crisp frost flash. |
| `ambush` | `1 EN` / `1` | **Backbiter** — `130% ATK` (`+35%` Flank/Back). | **Hamstring Cut** — `185% ATK` (2 hits, `+40%` Flank), steals `10 Block` as `+1 Parry`. | **Throat Slit** — `255% ATK` (`+45%` Flank), `ignoreDef: 0.5`, `breakParry: true`, `+2 EN` on KO! | Fast dark-steel flick → Double curved crimson-silver X → Blinding execution cross cut + heavy hit-stop. |

---

### 3.9 Seer (`timemage` — *Fatesight* | Lore + Wind)
*Mitred alpine oracle wielding a carved bone rod to bend turn cadence and summon mountain weight.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `haste` | `1 EN` / `0–4` | **Quickmarch** — Ally `+28 CT` & `+10 Block`. | **Horn Call** — Cross (+) `+34 CT`, `+16 Block`, `atkUp`. | **Gale Stride** — 3×3 `+45 CT`, `+24 Block`, `atkUp`, Draw 1. | Crisp brass horn ring → Twin interlocking golden sound waves → Wide tailwind chime wave + rim flash. |
| `gravity` | `2 EN` / `1–4` | **Stoneweight** — `135% MAG`, `ignoreDef: 0.5`, `slow`, `-15 CT`. | **Crag Crush** — Cross (+) `185% MAG`, `ignoreDef: 0.5`, `slow`, `-20 CT`, `pull: 1` toward center! | **Mountain Fall** — 3×3 `245% MAG`, `ignoreDef: 0.65`, `defDown`, `breakParry: true`, `-25 CT`, pulls inward! | Falling granite ring → Anchoring downward pressure waves → Colossal mountain shadow descending + crushing crater. |
| `meteor` | `2 EN` / `1–5` | **Rockfall** — `195% MAG`, leaves rubble (`defDown` on hit). | **Scree Storm** — Cross (+) `250% MAG`, `guardCrush: 1.5`, `push: 1` outward. | **Avalanche** — 3×3 `320% MAG`, `defDown`, `breakParry: true`, paints `rime` across 3×3! | Single tumbling boulder drop → Staggered slate slide barrage → Massive whiteout avalanche wave + blazing vignette. |

---

### 3.10 Oathblade (`samurai` — *High Stance* | Steel + Lore)
*Crescent-helmed noble duellist wielding a glacier-tempered sabre that cuts and wards in one draw.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `asura` | `1 EN` / `1–2` | **Cold Cut** — `135% ATK`, `+8 Block`; triggers **Thermal Thaw** on `ember`. | **Gale Edge** — Cross (+) `180% ATK`, `+14 Block`, `breakParry: true`. | **Winter Cleave** — 3×3 `240% ATK`, `+22 Block`, `atkDown`, `guardCrush: 1.5`, paints `rime`. | Frost-bitten sabre arc → Whistling twin wind-steel crescents → Wide snow-splitting forge ring + glacier sparks. |
| `kiyomori` | `1 EN` / `0–2` | **Frost Guard** — Cross (+) `+14 Block`, `defUp`, minor heal (`60% MAG`). | **Oath Ward** — Cross (+) `+22 Block`, `defUp`, `+1 Parry`, heal (`115% MAG`). | **Still Banner** — 3×3 `+30 Block`, `atkUp`, `+1 Parry`, heal (`150% MAG`), immune to `push` (1t). | Shimmering rime dome → Layered frost-steel rings → Tall golden-cyan banner aura + crisp starburst. |
| `iaidoDraw` | `0 EN` / `0` | **Clear Mind** — Draw 1, `+8 Block`. | **Cold Draw** — Draw 2, `+14 Block`, next melee card gains `breakParry: true`. | **Oath Sworn** — Draw 3, `+20 Block`, `+1 EN`, upgrades 1 random card in hand by `+1 Rank`! | Sharp whetstone spark → Calm blue-gold draw ring → Blinding glacier-steel flash. |

---

### 3.11 Meadwright (`chemist` — *Tonic Craft* | Hunt + Wind)
*Goggled mountain brewer tossing heated honey mead, bitter herbal cures, and volatile pitch jars.*

| Code Key | Cost / Rng | Rank I (`★`) | Rank II (`★★`) | Rank III (`★★★`) | VFX Progression (`vfx3d.js`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `potionToss` | `1 EN` / `0–4` | **Mead Toss** — Heal `145% MAG` (single ally). | **Warm Draught** — Cross (+) heal `195% MAG`, `cureStatus: true`, cleanses tile hazards. | **Feast Cask** — 3×3 heal `260% MAG`, `+18 Block`, `cureStatus: true`, leaves `wet` (quenches `ember`). | Lobbed amber vial splash → Twin steaming honey-gold bursts → Smashed oak cask deluge + sparkling mist. |
| `alkahest` | `1 EN` / `1–4` | **Bitter Flask** — Cross (+) `115% MAG`, `defDown`, paints `ash` (2t). | **Pitch Bomb** — 3×3 `160% MAG`, `defDown`, `guardCrush: 1.5`, paints `ember` (2t). | **Brimstone Jar** — 3×3 `220% MAG`, `atkDown`, `defDown`, `breakParry: true`, melts `Block` & `rime`! | Shattering green-amber puff → Pressurized orange-pitch blast → Twin-ring sulfur cloud + sizzling stone decal. |
| `mixTonic` | `0 EN` / `0–3` | **Quick Sip** — Ally `+20 CT`, `+8 Block`. | **Spiced Brew** — Ally `+26 CT`, `+14 Block`, Draw 2. | **Winter Cordial** — Cross (+) `+35 CT`, `+22 Block`, `+1 EN`, Draw 2. | Crisp amber bottle clink → Fizzing pine-gold vapor helix → Radiant cordial splash across Cross (+). |

---

## 4. 3D-Projected VFX Architecture Spec (`vfx3d.js`)

To ground `VFX3DEngine` (`LOGICAL_W = 640`, `LOGICAL_H = 360`, `proj3D(ox, oy, x, y, z)`) in **CAIRNBOUND**'s alpine palette while keeping razor-sharp 4K readability, upgrade `getNeonPalette` and `spawnSpell` with **Alpine Material Palettes** and **8 Signature 3D Primitives**:

### Alpine Material Palettes
| VFX Key | Alpine Material | Primary | Accent A | Accent B | Ground Decal (Persistent) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fire` / `pyreBlast` | Peat Ember & Pyre | `#ff9633` → `#fff08a` (R3) | `#ff3b26` | `#ffe066` | Scorched stone cracks (`rgba(36, 14, 8, 0.55)`) |
| `ice` / `glacierBreak` | Blue Rimeglass | `#8ef0ff` → `#dcfbff` (R3) | `#00d4ff` | `#5299cc` | Glacier frost glaze (`rgba(150, 232, 255, 0.42)`) |
| `bolt` / `ridgeArc` | Summit Lightning | `#7ef2ff` → `#fff599` (R3) | `#00e5ff` | `#ffffff` | Vitrified frost ring (`rgba(110, 220, 255, 0.32)`) |
| `holy` / `sunbeam` | Winter Solstice Sun | `#fff6c4` | `#ffe066` | `#ffffff` | Pale hearth ash ring (`rgba(235, 240, 230, 0.35)`) |
| `dark` / `mountainToll` | Crag Weight & Horn | `#e8b84b` → `#ff6b52` (R3) | `#b873ff` | `#ffd966` | Impact stone crater (`rgba(24, 18, 28, 0.50)`) |
| `slash` / `winterArc` | Glacier-Tempered Steel | `#c8e4ff` → `#ffe45e` (R3) | `#00e5ff` | `#ff5a36` | Frost slash line (R3 only) |
| `shove` / `bash` | Snow Dust & Granite | `#ffb35c` | `#ffe49e` | `#8c7a6b` | Directional skid marks (`rgba(70, 58, 46, 0.40)`) |
| `heal` / `hearthMist` | Hearth Steam & Mead | `#6eff9b` | `#b8ffd0` | `#ffe066` | Warm thaw sheen (`rgba(120, 255, 190, 0.22)`) |

### 8 Upgraded / New `vfx3d.js` Primitives
1. **`drawPyreBlast`** (upgrades `drawFirePillar`):
   - *R1*: Compact rising ember swirl (`maxZ = 34`, 3 strands).
   - *R2*: Directional flame sweep from `casterPt` → `center` before vertical hearth flare.
   - *R3*: White-hot pyre core + 6 helical strands + arcing peat sparks via `proj3D` gravity parabolas + `#ff5226` vignette pulse.
2. **`drawGlacierBreak`** (upgrades `drawIcePrisms`):
   - *R1*: 3 sharp blue Rimeglass needles erupting (`h = 26`).
   - *R2*: 6 interlocking prisms + translucent frost-crust floor hex.
   - *R3*: Prisms surge to `h = 52`, freeze for 6 frames (hit-stop), then calve outward into 12 flying cyan-white slivers.
3. **`drawRidgeArc`** (upgrades `drawSkyBolt`):
   - *R1*: Single jagged static whip from `casterPt` to target.
   - *R2*: **Tile-to-Tile Chaining** — accepts `chainPoints[]` and draws 3D Bezier lightning arcs leaping sequentially across connected `W`/`C`/`wet` tiles (`delay = hop * 4` frames).
   - *R3*: Twin vertical summit bolts + full-chain discharge + blinding white `drawStarFlare`.
4. **`drawMountainToll`** (replaces `drawDarkVortex` for Seer):
   - *R1*: Single golden-violet pressure ring contracting inward.
   - *R2*: Twin counter-oscillating gravity rings (`z = 8, 22`) pulling dust inward.
   - *R3*: Overhead dark crag shadow descending from `z = 120 → 0` over 12 frames, ending in a 7-frame hit-stop + seismic double shockwave.
5. **`drawShoveWave`** (new primitive for `push`/`pull` & `breakParry`):
   - Draws 3 expanding 3D chevrons oriented along `(dx, dy)` between caster and target.
   - When `breakParry` or `guardCrush` triggers, spawns **Shattered Guard Splinters** (8 bright triangular fragments spinning outward with gravity) + crisp white starburst.
6. **`drawWinterArc`** (upgrades `drawSlashArc`):
   - *R1*: Clean cold-steel crescent with white leading edge.
   - *R2*: Twin opposing crescents trailing pale-cyan frost vapor.
   - *R3*: Full 360° incandescent winter-gold ring cleave + flying snow sparks.
7. **`drawTelegraphZone`** (new persistent ground layer rendered *under* units):
   - Renders pulsing dashed isometric tile borders (`#ff4a3d` for Boss/AoE impact, `#ffbe3b` for Shove/Pull lane, `#38d9ff` for Meltwater Flood) with a rotating sunstone tick ring so players read enemy combos at a glance.
8. **`drawTileStateOverlay`** (new terrain decal layer):
   - `ember`: Subtle pulsing orange coals along tile bevels.
   - `rime`: Crisp pale-cyan Rimeglass rim highlights.
   - `ash`: Drifting pale ash dots rising `z = 0 → 14`.
   - `wet`: Shimmering icy meltwater reflection lines.

---

## 5. Enemy Ability Redesign & Telegraphed Combos

### 5.1 Rewritten Enemy Passives (`ENEMY_PASSIVES` in `maps.js`)
Zero banned words, zero hyphens; each passive anchors its alpine faction:

| Code Key | Old Name | Original `CAIRNBOUND` Name | Faction | Mechanical Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `brigandBrawn` | Pack Fury | **Pack Shield** | The Passbreakers | Gains `+5 Block` after any melee attack; `+15% ATK` when adjacent to an ally. |
| `vigilantAim` | Vigilant Perch | **Crag Perch** | Passbreakers / Crown Vigil | Drafts extra *Hamstring* cards; gains `+8 Block` on merge & `+1 Range` at elevation `≥ 3`. |
| `arcaneResonance` | Arcane Echo | **Storm Draft** | Stormcallers / Crown Vigil | Draws `+1` extra card per turn; Rank II/III spells paint `ember` or `rime` automatically. |
| `boneguard` | Undead Boneguard | **Frostbound Oath** | The Frostbound | Immune to `slow`; gains `+6 Block` after attacking; takes `1.5×` DMG from `ash` & *Sunbeam*. |
| `tacticianFury` | Tactician's Fury | **Warlord Fury** | Bosses | Draws `5` cards/turn; below `50% HP` triggers **Phase II** (`+20% ATK`, clears debuffs, unlocks Boss Signature). |

### 5.2 Three Faction Two-Unit Telegraphed Combos
When two allied enemies act within 25 CT of each other, the AI can queue a **Telegraphed Combo** (rendered with `drawTelegraphZone` and a linked dashed line between the pair):

1. **The Passbreakers (Tier I) — *Hook and Volley***
   - *Setup*: Raider telegraphs **Bloodfang** (`pull: 2`) toward the moat or bridge rim.
   - *Payoff*: Crossbowman locks a 3-tile **Longshot** firing lane onto the destination tile.
   - *Counterplay*: Shove the Raider off-axis with *Shield Shove* or *Bear Palm*, or drop *Firm Footing* (anti-shove) on the targeted hero.

2. **The Frostbound (Tier II) — *Glacier Skid***
   - *Setup*: Frost Caster paints a 3×3 **Hailstorm** (`rime` + `slow`) across the Rimeglass steps.
   - *Payoff*: Frozen Huskarl telegraphs a **Shield Shove** to skid the slowed hero down the icy terrace (**Ice Skid** + crag-drop damage).
   - *Counterplay*: Trigger **Thermal Thaw** with *Ember* to melt the `rime` first, or shove the Huskarl across their own ice!

3. **The Crown Vigil (Tiers III–VI) — *Crown Avalanche***
   - *Setup*: Seer drops a 1-turn **Mountain Fall** `3×3` red telegraph on a central bridge or chokepoint.
   - *Payoff*: Ravenspear / Stoker telegraphs a `push: 2` shove aimed at knocking a hero *into* the red zone right before it lands.
   - *Counterplay*: **Friendly Fire Flip** — shove the Lancer or Seer *into* their own red telegraph zone; the falling crag crushes enemies too!

### 5.3 Six Boss Signature Telegraphs & Phase II Escalations

| Stage Key | Boss | Phase I Telegraphed Signature (Every 2nd Turn) | Phase II Escalation (`< 50% HP` Enrage) |
| :--- | :--- | :--- | :--- |
| `orbonne` | **Torsten Redhand** (*The Passbreaker*) | **Bridge Cleave**: 3-tile wide arc telegraph in front of Torsten (`160% ATK`, `push: 2`, `breakParry: true`). | **Break the Span**: Slams the timber bridge, creating a `wet` wave across `y = 2..5` and shoving every unit on a `B` Bridge tile `1` tile toward `W` Water. |
| `zirekile` | **Jarl Halvor** (*The Frostbound Warden*) | **Oath Claim**: Single-target lock (`175% ATK`, `guardCrush: 1.5`, steals target's `Block` as his own). | **Rimeglass Shatter**: Charges all `C` (Rimeglass) tiles on the terrace; 1 turn later they erupt in **Glacier Break** (`140% MAG` + `slow`). |
| `golgorand` | **Commander Sigrid** (*Spear of the Pass*) | **Sky Plunge**: Leaps off-grid (untargetable for 15 CT) and marks a Cross (+) landing zone (`220% ATK`, `push: 1` outward). | **Bridge Crossfire**: Marks alternating bridge lanes (`x = 2` or `x = 7`) each turn with falling **Rockfall** fire, forcing squad splits. |
| `volcanicForge` | **Forgemaster Brand** (*The Iron Giant*) | **Anvil Sweep**: 4-tile line telegraph down the basalt catwalk (`180% ATK`, paints `ember`, `push: 1` perpendicular off the ledge!). | **Hearth Blowout**: Every `ember` tile on the map erupts simultaneously (`130% MAG` + `atkDown`) unless quenched by `rime` or *Feast Cask* first. |
| `sunkenAqueduct` | **Sluice Warden Kora** (*Mistress of the Flood*) | **Open the Lock**: Floods a 2-tile wide channel (`wet` + `push: 1`) to connect heroes to `W` Water tiles. | **Thunderhead Surge**: Fires **Thunderhead** into the central `C` Rimeglass pylon, chaining lightning through *every* connected `W` and `wet` tile on the map. |
| `astralSpire` | **High Seer Audun** (*Keeper of the Still Solstice*) | **Solstice Weight**: Drains `20 CT` from the highest-CT hero and marks a `3×3` **Mountain Fall** telegraph centered on them. | **The Still Crown**: Raises a `45 Block` Rimeglass Ward (must be cracked with `guardCrush` or Rank III merges), shifts every hero's hand 1 slot to scramble merges, and drops a `3×3` **Avalanche** telegraph every 2 turns. |

---

## 6. Engineering Handoff Checklist (`maps.js`, `vfx3d.js`, `game.js`)

1. **`maps.js` (Zero Breaking Changes)**: Keep all 38 existing `CARDS` keys (`strike`, `fire`, `blizzard`, `jumpStrike`, `asura`, etc.), all 11 `JOBS` keys, and all 5 `ENEMY_PASSIVES` keys intact so saves and `scripts/ci-verify.js` pass. Update `ranks[].name`, `ranks[].desc`, and add optional fields (`push`, `pull`, `breakParry`, `guardCrush`, `tileState`, `chainTerrain`).
2. **`game.js` (Incremental Rollout)**:
   - Add `tileStates` map (`"x,y" -> { kind, turns }`) alongside the stage grid and tick durations at round start.
   - Resolve `breakParry` before Parry checks, `guardCrush` during Block subtraction, and `push`/`pull` after hit damage (checking Wall Slam, Crag Drop, and Ice Skid).
   - Render enemy combo/boss `telegraph` tiles via `vfx3d.drawTelegraphZone` before unit sprites.
3. **`vfx3d.js` (Backwards-Compatible API)**: Keep `spawnSpell(vfxType, screenPoints, casterPt, tier)` signature intact; accept an optional 5th `opts = { dir, chainPoints, shatteredParry }` parameter for directional `shoveWave`, `ridgeArc` hops, and Guard/Parry shatter splinters.

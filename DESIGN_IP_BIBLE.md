# CAIRNBOUND — Original IP & Anti-Cliché Bible

> **Owner**: `@ip-director` (Original IP & Anti-Cliché Director)  
> **Downstream Consumers**: `@lore-architect` (`STORY_BIBLE.md`), `@dialogue-writer` (`DIALOGUE_PACK.md`), `@skill-artist` (`SKILL_DESIGN_SPEC.md`)  
> **Direction**: High alpine mountain world with original Nordic inspirations (no literal Thor/Odin/Valhalla, zero Final Fantasy terms, zero AI clichés, and **strictly NO hyphens** in any Job, Spell, Currency, Hero, Passive, or Biome name). Zero code files modified.

---

## 0. Audit & Purge Inventory (`maps.js` & `meta.js`)

Every borrowed Final Fantasy term and banned AI fantasy cliché currently in the codebase is logged below for full removal in future content passes.

### A. Final Fantasy Terms Inventoried
| Category | Terms Found in `maps.js` / `meta.js` | File & Line Reference |
| :--- | :--- | :--- |
| **Currencies & Meta** | `Gil`, `JP` (`Eager Learner` / `gainedJp`) | `maps.js` L687, L923, L1142, L1481; `meta.js` L49 |
| **Locations & World** | `Ivalice`, `Orbonne Courtyard`, `Zirekile Sanctum`, `Golgorand Bastion` | `maps.js` L1128, L1177, L1229, L1454, L1522 |
| **Jobs & Skillsets** | `Squire` (`Fundamentals`), `White Mage` (`White Magic`), `Black Mage` (`Black Magic`), `Monk` (`Martial Arts`), `Dragoon` (`Dragon Arts`), `Ninja`, `Time Mage`, `Samurai` (`Iaido`), `Chemist`, `Arts of War` | `maps.js` L680–812 |
| **Spell Suffixes & Names** | `Cure / Cura / Curaga`, `Protect / Shell`, `Holy / Sanctus`, `Arise`, `Blizzard / Blizzara / Blizzaga`, `Fire / Fira / Firaga`, `Thunder / Thundara / Thundaga`, `Osmose`, `Ultima`, `Haste / Hastega`, `Gravity / Gravira / Graviga`, `Comet / Meteor`, `Jump / Bahamut Fall / Bahamut Breath`, `Lancet`, `Aura Blast`, `Chakra`, `Earth Slash`, `Asura / Kotetsu / Muramasa / Kiyomori / Masamune / Chirijiraden`, `Iaido`, `Alkahest` | `maps.js` L147–660 |
| **Gear & Consumables** | `Mythril Blade`, `Mythril Plate`, `Masamune`, `Hermes Shoes`, `Power Wrist`, `Hi-Potion`, `Ether`, `Remedy`, `Phoenix Pinion` (Phoenix Down), `Bomb Shard`, `crystallization` (KO timer) | `maps.js` L846–873, L1050 |

### B. Strict Anti-AI Banlist & Hard Naming Rules
1. **Zero Banlist Words (or derivatives)** in any new IP, story, dialogue, or skill name:  
   `Aether`, `Astral`, `Rift`, `Resonance`, `Synthesis`, `Vanguard`, `Eclipse`, `Obsidian`, `Void`, `Luminous`, `Ethereal`, `Shard`, `Echo`, `Nexus`, `Veil`, `Whisper`, `Crucible`, `Tapestry`, `Chrono`, `Celestial`, `Sovereign`, `Sanctum`.
2. **Zero Generic AI Fantasy Names**: Purged `Elara`, `Lyra`, `Vance`, `Mordecai`, `Kael`, `Malakor`, `Vesper`/`Vespera`, `Nyx`, `Ignis Warden`, `Archon Solis`, `Lord Drakon`.
3. **Zero Hyphens (`-`)**: No hyphenated Job names, Spell names, Currencies, Heroes, Passives, Biomes, or Bosses. Use punchy single words or natural two-word names.

---

## 1. Original Game Title & 1-Line Hook

- **Title**: **CAIRNBOUND**
- **1-Line Hook**: *Ascend six alpine peaks locked in an unbroken winter solstice, merging tactical cards mid-hand, shoving foes off icy crags, and uncovering why Mount Varde refuses to let the thaw begin.*

### World & Material Pillar (Guidance for All Writers & Artists)
**CAIRNBOUND** is set on **Mount Varde**, a towering six-tiered alpine massif rising above frozen fjords. The world is tactile and elemental: wool cloaks stiff with frost, peat smoke, pine resin, cold iron, and stacked trail cairns. Its signature glowing cyan terrain (`Crystal` tiles) is **Rimeglass**—ancient glacial ice compressed under the peaks until it shines cold blue, conducts ridge lightning, and holds the memory of fallen climbs.

**The Endless Cycle Mystery (*The Still Solstice*)**: Years ago, the great Sun Beacon at the **Solstice Crown** went dark, trapping Mount Varde in a single repeating winter dawn. Every time climbers fall or reach the summit without breaking the stasis, the mountain resets to the same cold morning. Only stacked **Oathstones** and the scars of hard-won skill carry over from one climb to the next—and the summit's wardens have terrifying reasons of their own for keeping the thaw at bay.

---

## 2. Three Original Currencies

| Replaces | Original Name | Symbol | Physical Form & Tactical Role |
| :--- | :--- | :--- | :--- |
| `Gil` | **Hacksilver** | `Ag` | Cut bars and coiled rings of trade silver weighed out by mountain outfitters during a climb for flasks, deck trims, and card upgrades. |
| `JP` | **Renown** | `RN` | Deeds witnessed on the trail and sung around campfires. Earned per hero in battle to unlock Job Passives and cross-discipline skills. |
| `Aether Shards` | **Oathstones** | `◈` | Carved blue Rimeglass cairn stones that refuse to reset when the Still Solstice turns. Persists across runs to harden Hero Passives and unlock pre-climb boons. |

---

## 3. Eleven Original Jobs & Venn Roles

The 4 Venn Quadrants (`melee`, `ranged`, `magic`, `utility`) are canonically named **Steel**, **Hunt**, **Lore**, and **Wind**.

| Code Key (`maps.js`) | Old Name | Original Job Name | Skillset Name | Venn Quadrants & Tactical Role | Alpine Silhouette & Identity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `squire` | Squire | **Wayfarer** | *Trailcraft* | `Steel + Wind` — Balanced Skirmisher | Fur-trimmed cloak, round buckler, mountain sling; hardy pass guide. |
| `knight` | Azure Knight | **Huskarl** | *Shieldwall* | `Steel` — Tank / Armor Breaker | Riveted iron plate, plumed war helm, heavy broadblade and kite shield. |
| `whitemage` | White Mage | **Hearthkeeper** | *Hearth Lore* | `Lore + Wind` — Healer / Reviver | White wool hood, birch staff tipped with a living ember; wards off the frost. |
| `blackmage` | Black Mage | **Stormcaller** | *Sky Lore* | `Lore` — Elemental Nuker | Tall bent felt hat, ashwood rod channeling alpine hail, fire, and ridge lightning. |
| `archer` | Ranger | **Crag Stalker** | *High Hunt* | `Hunt` — Sniper / Elevation Scout | Feathered rain hood, tall yew recurve bow; hunts from upper crags. |
| `monk` | Monk | **Bearhand** | *Fell Brawling* | `Steel` — Brawler / Self Sustain | Bare-armed mountain wrestler in wolf-sinew wraps who shatters ice and stone. |
| `dragoon` | Dragoon | **Ravenspear** | *Sky Plunge* | `Steel + Hunt` — Aerial Plunge Lancer | Winged iron helm and long ash lance; vaults across alpine chasms to strike from above. |
| `ninja` | Ninja | **Nightrunner** | *Ridge Ambush* | `Steel + Wind` — Parry Assassin | Masked scout in a billowing scarlet scarf; carries no shield, only twin curved blades to parry and flank. |
| `timemage` | Time Mage | **Seer** | *Fatesight* | `Lore + Wind` — Turn Order & Weight | Mitred alpine oracle with a carved bone rod; speeds allies' cadence and drops crushing mountain weight. |
| `samurai` | Samurai | **Oathblade** | *High Stance* | `Steel + Lore` — Hybrid Blade / Ward | Crescent-helmed noble duellist wielding a glacier-tempered sabre that cleaves and wards in one draw. |
| `chemist` | Chemist | **Meadwright** | *Tonic Craft* | `Hunt + Wind` — Field Alchemist / Support | Goggled mountain brewer tossing heated mead flasks, bitter cures, and pitch bombs. |

*(JP Passive renames: `Leyline Echo` → **Storm Charge**, `Temporal Flow` → **Foresight**, `Iaido Focus` → **Cold Edge**, `Eager Learner` → **Quick Study**.)*

---

## 4. Original Spell Rank I → II → III Naming Grammar

**Zero hyphens, zero `-ra` / `-ga` suffixes, zero Roman numerals (`Holy II`).**

Every mergeable card follows a **3-Stage Alpine Weather & Saga Escalation**:
1. **Rank I (`★` — *Spark / Gust / Strike*)**: A crisp, focused field technique (1–2 words).
2. **Rank II (`★★` — *Storm / Fang / Cleave*)**: Escalates into fierce mountain weather, twin force, or wider reach.
3. **Rank III (`★★★` — *Wrath / Break / Avalanche*)**: Peak mythological alpine fury—a landslide, glacier break, or solstice storm.

### Canonical Reference Table (for `@skill-artist`)
| Family | Old FF Ranks (`I → II → III`) | Original `CAIRNBOUND` Ranks (`★ → ★★ → ★★★`) | Alpine Imagery |
| :--- | :--- | :--- | :--- |
| **Fire** | Fire → Fira → Firaga | **Ember** → **Hearthfire** → **Pyre Storm** | Blown coal → roaring hall fire → wind-whipped mountain pyre. |
| **Ice** | Blizzard → Blizzara → Blizzaga | **Frostbite** → **Hailstorm** → **Glacier Break** | Biting chill → driving sleet → calving wall of blue ice. |
| **Lightning** | Thunder → Thundara → Thundaga | **Skybolt** → **Ridge Arc** → **Thunderhead** | Single snap → leaping crag bolt → full summit storm discharge. |
| **Healing** | Cure → Cura → Curaga | **Warmth** → **Hearth Ward** → **Spring Thaw** | Steadying heat → sheltering firelight → life rushing back through ice. |
| **Warding** | Protect → Shell Ward → Sanctuary | **Brace** → **Shieldwall** → **Iron Stand** | Set footing → locked shields → unyielding mountain wall. |
| **Revive** | Angelic Grace → Seraph Ward → Arise | **Kindle Breath** → **Vigil Call** → **Dawn Rise** | Warm breath → rallying horn → dragging a fallen climber back to dawn. |
| **Anti-Undead** | Holy → Holy II → Sanctus | **Sunbeam** → **Solstice Ray** → **Noon Crown** | Piercing shaft → searing winter sun → blinding summit blaze. |
| **CT / Haste** | Haste → Hastega → Temporal Surge | **Quickmarch** → **Horn Call** → **Gale Stride** | Brisk step → brass warhorn surge → tailwind carrying the whole squad. |
| **Weight / Grav** | Gravity → Gravira → Graviga | **Stoneweight** → **Crag Crush** → **Mountain Fall** | Heavy limbs → buckling rock pressure → the whole peak pressing down. |
| **Heavy AoE** | Comet → Starfall → Meteor | **Rockfall** → **Scree Storm** → **Avalanche** | Loose boulder → roaring slate slide → unstoppable whiteout bury. |
| **Energy Tap** | Osmose Spark → Flare Star → Ultima | **Spark Tap** → **Storm Surge** → **Skybreak** | Draw static → crackling surge → tearing open the winter clouds. |
| **Aerial Lance** | Sky Jump → Dragon Dive → Bahamut Fall | **High Leap** → **Raven Dive** → **Peak Strike** | Ridge vault → stooping plunge → earth-cracking summit impact. |
| **Lance Drain** | Lancet → Soul Piercer → Wyrm Siphon | **Bloodfang** → **Wolf Bite** → **Winter Fang** | Piercing thrust → savage rend → relentless predator drain. |
| **Sabre Cut** | Asura → Kotetsu → Muramasa | **Cold Cut** → **Gale Edge** → **Winter Cleave** | Frost-bitten slash → whistling steel arc → wide snow-splitting sweep. |
| **Sabre Ward** | Kiyomori → Masamune → Chirijiraden | **Frost Guard** → **Oath Ward** → **Still Banner** | Deflecting stance → sworn shield aura → unbreakable rallied front. |
| **Brawler Fist** | Aura Blast → Chi Wave → Asura Palm | **Bear Palm** → **Stone Fist** → **Ridge Breaker** | Heavy shove → concussive blow → triple masonry-cracking strike. |
| **Brawler Heal** | Chakra → Inner Lotus → Nirvana | **Deep Breath** → **Iron Lung** → **Second Wind** | Cold air drawn deep → steady pulse → fierce alpine recovery. |
| **Quake** | Earth Slash → Tremor → Cataclysm | **Stomp** → **Fissure** → **Landslide** | Cracked slate → splitting ledge → collapsing cliff face. |
| **Archery** | Pin Shot / Piercing Aim / Arrow Volley | **Hamstring / Longshot / Arrow Volley** → **Twin Pin / True Arrow / Gale Volley** → **Snow Barrage / Eagle Eye / Hail of Shafts** | High-perch pinning, wind-read snipes, and blinding arrow storms. |
| **Flasks** | Potion Toss / Acid Flask / Mix Tonic | **Mead Toss / Bitter Flask / Quick Sip** → **Warm Draught / Pitch Bomb / Spiced Brew** → **Feast Cask / Brimstone Jar / Winter Cordial** | Heated flasks, volatile pitch, and alpine cordials. |

---

## 5. Six Alpine Biomes & Bosses

Mapped 1:1 to the 6 `STAGES` in `maps.js`, climbing Mount Varde from the valley bridges to the frozen summit:

| Stage Key | Old Biome & Boss | Original Biome Name | Elevation & Environment | Original Boss / Lead | Boss Title & Silhouette |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `orbonne` | Orbonne Courtyard / Varek | **Tier I: Lowbridge Crossing** | Snow-dusted moat, twin timber spans, ruined valley toll yard. | **Torsten Redhand** | *The Passbreaker* — Broad-shouldered deserter swinging a notched battleaxe. |
| `zirekile` | Zirekile Sanctum / Sir Gareth | **Tier II: Rimeglass Steps** | Terraced glacier stone bristling with blue Rimeglass spires and frozen cairns. | **Jarl Halvor** | *The Frostbound Warden* — Towering horned-helm oathkeeper backed by frozen warriors. |
| `golgorand` | Golgorand Bastion / Lord Drakon | **Tier III: Twinspan Hold** | High red-stone artillery bridges spanning a sheer gorge under blood-red alpine dusk. | **Commander Sigrid** | *Spear of the Pass* — Winged-helm lancer commanding the bridge garrison. |
| `volcanicForge` | Volcanic Forge / Ignis Warden | **Tier IV: Hearthcrag Foundry** | Narrow dark basalt catwalks over geothermal vents; built for cliff shoves and thermal shatters. | **Forgemaster Brand** | *The Iron Giant* — Heavy horned-plate smith wielding a white-hot maul. |
| `sunkenAqueduct` | Sunken Aqueduct / Tidecaller | **Tier V: Meltwater Sluice** | Flooded mountain locks, icy stone channels, and conducting Rimeglass pylons. | **Sluice Warden Kora** | *Mistress of the Flood* — Storm-cloaked canal keeper who electrifies the meltwater. |
| `astralSpire` | Astral Spire Apex / Archon Solis | **Tier VI: Solstice Crown** | Wind-scoured Rimeglass summit surrounding Mount Varde's extinguished Sun Beacon. | **High Seer Audun** | *Keeper of the Still Solstice* — Silver-haired oracle bending turn cadence and mountain weight. |

### Enemy Faction Seeds (for `@lore-architect` to expand)
1. **The Passbreakers** (replaces Duskfang Brigands) — Starving valley deserters and raiders holding the lower bridges.
2. **The Frostbound** (replaces Undead / Dusk retinue) — Ancient warriors preserved in blue glacier ice who keep their broken oaths across every reset.
3. **The Crown Vigil** (replaces Crimson Order / Astral cult) — High Seer Audun's alpine order of lancers, forgemasters, and sluice wardens guarding the Still Solstice.

---

## 6. Four Playable Heroes & Innate Passives

Mapped 1:1 to `HERO_PASSIVES` in `meta.js`, preserving exact mechanical identity and UI color coding:

| Hero ID | Old Name & Passive | Original Hero Name | Starting Job | Original Passive Name | Tagline | Mechanical Identity (Unchanged) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `p_vance` | Vance — *Vanguard's Oath* | **Gunnar** | Huskarl | **Shield Brother** | *"Stand close; let the wind break on us."* | No Backstab; end-turn adjacent Block; Tier 3 Intercept & Counter. |
| `p_lyra` | Lyra — *Momentum* | **Signe** | Crag Stalker | **Highland Stride** | *"Take the ridge before you draw."* | Move 2+ tiles → next card +DMG/Heal, Free Shift, & Tier 3 Step Refund. |
| `p_mordecai` | Mordecai — *Synthesis* | **Mikkel** | Stormcaller | **Kindled Craft** | *"Two sparks make a bonfire."* | Merging cards grants +CT, Draw, and Tier 3 ★★★ +1 Energy. |
| `p_elara` | Elara — *Resonance* | **Hilda** | Hearthkeeper | **Hearth Ember** | *"No fuel burns in vain."* | Burning cards heals lowest ally, boosts CT, and Tier 3 upgrades a card Rank. |

---

## 7. Secondary Content Rename Map (Events, Items, Relics, Mutators)

All hyphen-free and banlist-clean for `@lore-architect`, `@dialogue-writer`, and `@skill-artist`:

- **4 Mystery Events (`MYSTERY_EVENTS`)**:
  - `riftMirror` → **The Ice Mirror** (a polished sheet of glacier Rimeglass that duplicates a hero's technique)
  - `cursedReliquary` → **The Iron Cairn** (a frost-sealed burial cairn offering a potent relic for a blood toll)
  - `forgemaster` → **The Wandering Smith** (an old mountain smith tending a peat brazier on a sheltered ledge)
  - `crystalSpring` → **The Hot Spring** (a steaming geothermal basin hidden beneath an overhang of snow)
- **5 Bag Consumables (`ITEM_CATALOG`)**:
  - `potion` → **Honey Mead**
  - `ether` → **Pine Tonic**
  - `remedy` → **Bitter Root**
  - `phoenix` → **Hearth Coal** (revives a fallen ally before the frost claims them—no "crystallization")
  - `bombShard` → **Pitch Pot**
- **4 Daily Mutators (`DAILY_MUTATORS`)**:
  - `highGale` → **Ridge Gale**
  - `arcaneStorm` → **Sky Static**
  - `bloodMoon` → **Blood Solstice**
  - `ironVanguard` → **Iron Wall**
- **Banlist-Cleaned Relics (`RUN_RELICS`)**:
  - `chronoDial` → **Sunstone Dial**
  - `aetherBattery` → **Rimeglass Core**
  - `aetherPrism` → **Glacier Lens**
  - `oathBanner` → **Huskarl Banner**
  - `shadowCloak` → **Wolfskin Cloak**
  - `guardianAegis` → **Iron Buckle**
  - `bloodstoneRing` → **Raven Ring**
  - `emberCenser` → **Peat Brazier**

# CAIRNBOUND — Dialogue & Event Script Pack

> **Owner**: `@dialogue-writer` (Story Writer 2 — Dialogue & Event Scriptwriter)  
> **Canonical Upstream**: `DESIGN_IP_BIBLE.md` (`@ip-director`) & `STORY_BIBLE.md` (`@lore-architect`)  
> **Style Rules**: Sharp, human, alpine Nordic game text. Zero purple prose. Zero hyphens in any proper name, job, spell, currency, hero, passive, biome, boss, or event. Zero Final Fantasy terms. Zero banned clichés. Every section threads the mystery of **the Still Solstice** and why Mount Varde refuses to let the thaw begin.

---

## 1. Pre-Battle Banter Exchanges (6 Biomes)

*2–3 crisp lines per encounter, built for fast tactical battle intros.*

### Tier I: Lowbridge Crossing (`orbonne`) — *Torsten Redhand*
- **Torsten Redhand**: "Same frozen boots. Same rusted chain in the moat. Drop your Hacksilver on the planks or we toss you back down to Skarvik."
- **Gunnar**: "Look at the bridge rail, Torsten. My shield already gouged that timber, and we haven't crossed it yet."
- **Torsten Redhand**: "Keep your ghost talk to yourself. Nobody stays buried while winter holds, and I'm not letting you break my morning."

### Tier II: Rimeglass Steps (`zirekile`) — *Jarl Halvor*
- **Signe**: "Hold on! That Frostbound spearman by the cairn—he's wearing a red fjord scarf. Eirik? Answer me!"
- **Jarl Halvor**: "The dead owe no names until the Sun Beacon burns, girl. Show me steel worthy of the peak, or join our wall."
- **Hilda**: "Five winters in the ice, Halvor, and you still bar the road to the very people trying to finish your climb."

### Tier III: Twinspan Hold (`golgorand`) — *Commander Sigrid*
- **Commander Sigrid**: "Still nursing that shield hand, Gunnar? Five years in the valley and your boots still answer my horn."
- **Gunnar**: "I stood against your lance to save starving families, Sigrid. Step off the south span or I'll do it again."
- **Signe**: "Save the speech for the gorge, Huskarl. She's already bracing for a Raven Dive."

### Tier IV: Hearthcrag Foundry (`volcanicForge`) — *Forgemaster Brand*
- **Forgemaster Brand**: "Back on my catwalks, Mikkel? Step past that grate and I'll sweep you into the vent with the dead ash."
- **Mikkel**: "Your vents are roaring too hot, Brand! Look at my chalk marks on the north pillar—the reset couldn't wipe them!"
- **Forgemaster Brand**: "Then you felt the rock groan when the grates cool. Raise your rod, boy—show me if the valley made you soft."

### Tier V: Meltwater Sluice (`sunkenAqueduct`) — *Sluice Warden Kora*
- **Sluice Warden Kora**: "Hands off the wheels! Press your ear to the oak before you play hero—that's boiling water chewing through the ice cap."
- **Mikkel**: "Flooded stone and live Rimeglass pylons. Watch your footing—one ridge bolt turns this whole chamber lethal."
- **Sluice Warden Kora**: "Better four climbers fried on the bridge than all of Skarvik washed into the sea. Drop the gate!"

### Tier VI: Solstice Crown (`astralSpire`) — *High Seer Audun*
- **High Seer Audun**: "Hilda. You climbed past your own broken shields and snapped bows just to bring me fire again."
- **Hilda**: "I pulled you off the scree twenty years ago so you'd live, Audun—not freeze the fjord to ash. Step away from the Sunstone Dial."
- **High Seer Audun**: "Light the Beacon and the Sleeping Fire wakes before noon reaches the harbor. Draw steel—the dawn is turning."

---

## 2. Boss Phase II Enrage One-Liners

*Triggered when a Boss crosses below 50% HP (`phase2Triggered`). Punchy, single-beat combat barks.*

| Tier | Boss | Phase II Enrage One-Liner |
| :--- | :--- | :--- |
| **Tier I** | **Torsten Redhand** | *"My ribs remember that shield! Nobody breaks this winter—cut them down!"* |
| **Tier II** | **Jarl Halvor** | *"Good! Finally steel that bites! Close the shieldwall and test their oath!"* |
| **Tier III** | **Commander Sigrid** | *"Ha! There's the Huskarl I trained! Clear the span—I'm taking the high air!"* |
| **Tier IV** | **Forgemaster Brand** | *"The rock's shifting beneath us! Open every grate—burn the catwalks bright!"* |
| **Tier V** | **Sluice Warden Kora** | *"You'll drown the whole fjord! Flood the locks—light the Rimeglass!"* |
| **Tier VI** | **High Seer Audun** | *"Still blind to the thaw? Then bear the mountain's weight and wake at Ashwood Camp!"* |

---

## 3. Mystery Events (4 Rewritten Encounters)

*Mapped 1:1 to `MYSTERY_EVENTS` in `maps.js`, preserving exact mechanical choices while keeping all names hyphen-free and banlist-clean.*

### 1. The Ice Mirror (`riftMirror`)
- **Icon**: `🪞`
- **Event Prose**:
  > Wedged inside a sheltered glacier cleft stands a wind-polished slab of blue **Rimeglass**, clear as still fjord water. Hold a blade or battle tally against its frozen face and the ice catches the strike cleanly—letting you peel a second copy straight off the glass before the frost seals shut.
- **Options**:
  - **`dupCard` (Primary)**: *Press Gunnar's strongest technique against the Rimeglass (+1 exact copy to deck)*
    - *Outcome Bark*: "The ice cracks with a sharp chime. Same grip, same edge—twice the steel in hand."
  - **`shards` (Secondary)**: *Pry the twice-quenched stones loose from the cairn base (+30 ◈ Oathstones)*
    - *Outcome Bark*: "Mikkel wedges three cold **Oathstones** free with his iron rod. Whatever resets at dawn won't erase these."

### 2. The Iron Cairn (`cursedReliquary`)
- **Icon**: `⚱`
- **Event Prose**:
  > A Frostbound burial cairn leans beneath a snowbank, banded tight with rusted iron straps and crusted in biting rime. Prying the iron loose barehanded burns skin straight to the bone, yet climbers from older winters never buried junk under locks this heavy.
- **Options**:
  - **`takeRelic` (Primary)**: *Wrench the frozen iron bands open (All heroes −18 HP → Draft a Run Relic + 25 ◈ Oathstones)*
    - *Outcome Bark*: "Biting rime sears every palm before the bands snap—but the heirloom beneath is untouched by the cold."
  - **`leave` (Secondary)**: *Brush the snow off the outer marker stones and read the old route signs (+15 Renown to all heroes)*
    - *Outcome Bark*: "Hilda traces the carved trail warnings into the snow. Cleaner footing, sharper drills, and no blood paid."

### 3. The Wandering Smith (`forgemaster`)
- **Icon**: `⚒`
- **Event Prose**:
  > Behind a windbreak of piled slate, **Old Halstein** has anchored his iron sledge and pumped his peat brazier to a bright orange roar. He doesn't blink at your dry cloaks or fresh scars—just taps his hammer on the anvil and asks if Commander Sigrid's lancers hit any softer today than they did last winter.
- **Options**:
  - **`upgradeTwo` (Primary)**: *Let Halstein reforge your finest drills (Upgrade 2 random cards to `+`)*
    - *Outcome Bark*: "'Good iron remembers a good hammer,' Halstein grunts, plunging two fresh edges into the snowbank."
  - **`trimAndGil` (Secondary)**: *Trade him your bent steel and dead weight (Remove 1 basic Strike/Guard + 75 Hacksilver)*
    - *Outcome Bark*: "He weighs the scrap in one scarred fist and drops a heavy coil of **Hacksilver** into Gunnar's glove."

### 4. The Hot Spring (`crystalSpring`)
- **Icon**: `💧`
- **Event Prose**:
  > Beneath a hollow overhang of packed snow, a clear geothermal pool sends thin white steam curling into the wind. No ice, no rime—just blessed, stinging warmth. Stacked neatly along the mossy rim are four small trail cairns tied with Signe's red wool cord that she swears she never built.
- **Options**:
  - **`fullHeal` (Primary)**: *Soak the frost out and catch your breath (Full Heal squad + 25 Renown each)*
    - *Outcome Bark*: "Ten minutes of real heat and steady lungs. Even the old stiffness in Gunnar's shield hand eases."
  - **`bottle` (Secondary)**: *Fill every spare flask and gather the warm stones from the basin (+2 Honey Meads, +2 Pine Tonics, +20 ◈ Oathstones)*
    - *Outcome Bark*: "Hilda corks four steaming flasks while Mikkel fishes a handful of **Oathstones** off the warm slate."

---

## 4. Outpost Hub Barks (Ashwood Camp)

*Short, grounded single-line barks for the four heroes beneath the sheltered overhang below Lowbridge Crossing.*

### Gunnar (*Huskarl*)
- **First Dawn / Idle**: "Birch tea's hot, cloaks are dry, and Torsten's gate chain is already rattling up the pass. Check your buckles."
- **After a Still Solstice Reset**: "Woke up flexing frost out of my shield hand right where that lance caught me. Fine—we take the high ledge this time."
- **Oathstone Upgrade (Shrine)**: "Funny how a cold stone holds a drill better than my own skull does. Stay on my shield."
- **Ready to Climb**: "Keep tight and don't give them our flanks. Let's go clear Lowbridge Crossing."

### Signe (*Crag Stalker*)
- **First Dawn / Idle**: "Counted my red wool braids again. One's gone, and the trail cairns are still bare. Stop saying it's mountain sickness."
- **After a Still Solstice Reset**: "Same pale dawn, zero Hacksilver in my belt, and bowstring burn on my thumb. Great. Let's move faster."
- **Oathstone Upgrade (Shrine)**: "Lighter footing, cleaner draw. If we're stuck in winter, I'm not spending it standing still."
- **Ready to Climb**: "I'll take the upper crags first. Try not to freeze in place, Huskarl."

### Mikkel (*Stormcaller*)
- **First Dawn / Idle**: "Three filed notches on my Oathstone, still biting my palm. This mountain's just a jammed bellows—we can crack it."
- **After a Still Solstice Reset**: "Fell on the ledges, woke up by the firepit, and my rod's still warm with static. Good proof. Terrible morning."
- **Oathstone Upgrade (Shrine)**: "Hear that click? Once Rimeglass is quenched twice, the Still Solstice can't wipe the craft. Hand me another."
- **Ready to Climb**: "Keep your sleeves clear when I merge two cards. Ridge lightning doesn't ask who's standing in the puddle."

### Hilda (*Hearthkeeper*)
- **First Dawn / Idle**: "Finish the warm cup before we step into the wind. I'm not dragging four stiff fools past Lowbridge Crossing."
- **After a Still Solstice Reset**: "We're breathing, the kettle's singing, and Skarvik is still starving below. Mend your pride and grab your kit."
- **Oathstone Upgrade (Shrine)**: "Every card we burn keeps someone upright in the snow. Waste nothing—not even a cold dawn."
- **Ready to Climb**: "Stay in sight of my staff. And if we reach the Solstice Crown... let me speak to Audun before you strike."

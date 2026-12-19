// Aether Tactics — Headless Studio CI & Balance Regression Suite
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const jsFiles = ['audio.js', 'sprites.js', 'diorama-assets.js', 'vfx3d.js', 'meta.js', 'maps.js', 'game.js'];

// 1. Syntax check every JS module
for (const f of jsFiles) {
  execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'inherit' });
}

// 2. Verify every DOM ID referenced in game.js exists in index.html
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const gameJs = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const domBlock = gameJs.slice(gameJs.indexOf('const dom = {'), gameJs.indexOf('let campaign ='));
const ids = [...domBlock.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);
const missingIds = ids.filter((id) => !html.includes(`id="${id}"`));
if (missingIds.length) {
  throw new Error(`Missing DOM IDs in index.html: ${missingIds.join(', ')}`);
}

// 3. Load meta.js and maps.js in clean VM
const storage = {};
const sandbox = {
  window: {},
  localStorage: {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: (k) => { delete storage[k]; },
  },
  console, Math, Date, JSON, Array, Object, Set, Map, Number, String, Boolean,
};
sandbox.window = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root, 'meta.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(root, 'maps.js'), 'utf8'), sandbox);

const M = sandbox.MetaSystem;
const G = sandbox.GameData;

// 4. Deterministic PRNG & Daily Mutator checks
const r1 = M.createRng('CI-SEED-2026');
const r2 = M.createRng('CI-SEED-2026');
for (let i = 0; i < 10; i++) {
  if (r1() !== r2()) throw new Error('PRNG is not deterministic!');
}
const daily = M.getDailyChallengeInfo();
if (!daily.seed || !daily.mutator?.id) throw new Error('Invalid daily challenge');

// 5. Content & Balance integrity checks
const jobs = Object.values(G.JOBS);
if (jobs.length < 24) throw new Error(`Expected >= 24 jobs, found ${jobs.length}`);
if (!G.JOBS.cairncaller) throw new Error('Missing 12th job: cairncaller');
for (const cid of ['summonFox', 'summonStag', 'summonRaven', 'summonBear']) {
  if (!G.CARDS[cid]) throw new Error(`Missing Cairn Caller invocation card: ${cid}`);
}
for (const j of jobs) {
  if (!j.quadrants?.length || !j.burn?.label || !j.downfall?.name || !j.jpPassive?.id) {
    throw new Error(`Incomplete job spec: ${j.id}`);
  }
  for (const cid of [...(j.skills || []), ...(j.starterDeck || [])]) {
    if (!G.CARDS[cid]) throw new Error(`Job ${j.id} references missing card: ${cid}`);
  }
  const deck = G.makeDeckFromJob(j.id);
  if (deck.length < 6) throw new Error(`Starter deck too small for ${j.id}`);
}
if (!Array.isArray(G.FUSION_RECIPES) || G.FUSION_RECIPES.length < 40) {
  throw new Error(`Expected >= 40 FUSION_RECIPES, found ${G.FUSION_RECIPES?.length || 0}`);
}
for (const r of G.FUSION_RECIPES) {
  if (!G.CARDS[r.pair[0]] || !G.CARDS[r.pair[1]] || !G.CARDS[r.result]) {
    throw new Error(`Invalid fusion recipe: ${JSON.stringify(r)}`);
  }
}

if (G.STAGES.length !== 6) throw new Error(`Expected 6 biome stages, found ${G.STAGES.length}`);
for (const st of G.STAGES) {
  const enemies = st.buildEnemies();
  if (!enemies.length) throw new Error(`Stage ${st.id} has no enemies`);
  if (!st.grid || st.grid.length !== 10) throw new Error(`Stage ${st.id} grid invalid`);
}

if (Object.keys(M.HERO_PASSIVES).length !== 4) throw new Error('Expected 4 Hero Passives');
for (const p of Object.values(M.HERO_PASSIVES)) {
  if (p.tiers.length !== 3) throw new Error(`Hero passive ${p.heroId} must have 3 tiers`);
}

// Each relic has a unique stable cell in the 6-by-4 watercolor atlas.
const artIndices = M.RUN_RELICS.map((r) => r.artIndex);
if (new Set(artIndices).size !== 24 || artIndices.some((i) => !Number.isInteger(i) || i < 0 || i >= 24)) {
  throw new Error('Invalid relic watercolor atlas mappings');
}
const relicAtlasPng = fs.readFileSync(path.join(root, 'assets/icons/relics_watercolor.png'));
if (relicAtlasPng.readUInt32BE(16) !== 1536 || relicAtlasPng.readUInt32BE(20) !== 1024) {
  throw new Error('Relic atlas must be 1536x1024');
}
if (M.RUN_RELICS.length !== 24) throw new Error(`Expected 24 Run Relics, found ${M.RUN_RELICS.length}`);
if (!Array.isArray(G.UNDERPEAK_STAGES) || G.UNDERPEAK_STAGES.length < 3) {
  throw new Error('Expected at least 3 UNDERPEAK_STAGES');
}
for (const ust of G.UNDERPEAK_STAGES) {
  if (!ust.buildEnemies().length || !ust.grid || ust.grid.length !== 10) {
    throw new Error(`Invalid Underpeak stage: ${ust.id}`);
  }
}
if (G.MYSTERY_EVENTS.length !== 4) throw new Error(`Expected 4 Mystery Events, found ${G.MYSTERY_EVENTS.length}`);
if (!G.TUTORIAL_STAGE || G.TUTORIAL_STAGE.buildEnemies().length !== 2) throw new Error('Tutorial stage invalid');

if (typeof G.generateProceduralProps !== 'function') {
  throw new Error('Missing generateProceduralProps export on GameData');
}
const procProps = G.generateProceduralProps(G.STAGES[0], M.createRng('CI-PROC-2026'));
const propKeySet = new Set(procProps.map((p) => `${p.x},${p.y}`));
if (propKeySet.size !== procProps.length || procProps.length < (G.STAGES[0].props || []).length + 4) {
  throw new Error(`Invalid procedural props generated: ${procProps.length}`);
}

console.log('STUDIO_CI_PASS', JSON.stringify({
  jsFilesChecked: jsFiles.length,
  domIdsChecked: ids.length,
  stages: G.STAGES.length,
  underpeakStages: G.UNDERPEAK_STAGES.length,
  jobs: jobs.length,
  fusionRecipes: G.FUSION_RECIPES.length,
  heroPassives: Object.keys(M.HERO_PASSIVES).length,
  relics: M.RUN_RELICS.length,
  mysteryEvents: G.MYSTERY_EVENTS.length,
  daily: `${daily.seed}/${daily.mutator.id}`,
}));
